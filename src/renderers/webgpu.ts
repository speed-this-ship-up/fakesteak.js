import { buildAlphaAtlas } from '../atlas.js';
import { ATLAS_COLS, ATLAS_ROWS } from '../palette.js';
import type { GridLayout, Renderer } from '../types.js';

const WGSL_SHADER = /* wgsl */ `
struct Uniforms {
  gridSize : vec2<u32>,
  cellPx   : vec2<f32>,
  origin   : vec2<f32>,
  atlasDim : vec2<f32>,
};

@group(0) @binding(0) var<uniform> u : Uniforms;
@group(0) @binding(1) var<storage, read> cells : array<u32>;
@group(0) @binding(2) var atlasSampler : sampler;
@group(0) @binding(3) var atlasTex : texture_2d<f32>;

@vertex
fn vsMain(@builtin(vertex_index) vid : u32) -> @builtin(position) vec4<f32> {
  var pos = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 3.0, -1.0),
    vec2<f32>(-1.0,  3.0)
  );
  return vec4<f32>(pos[vid], 0.0, 1.0);
}

fn paletteColor(idx : u32) -> vec3<f32> {
  switch (idx) {
    case 0u: { return vec3<f32>(1.0, 1.0, 1.0); }
    case 1u: { return vec3<f32>(0.0, 1.0, 0.5294118); }
    case 2u: { return vec3<f32>(0.0, 0.8431373, 0.3725490); }
    case 3u: { return vec3<f32>(0.0, 0.6862745, 0.3725490); }
    case 4u: { return vec3<f32>(0.0, 0.5294118, 0.3725490); }
    default: { return vec3<f32>(0.2666667, 0.2666667, 0.2666667); }
  }
}

@fragment
fn fsMain(@builtin(position) fragCoord : vec4<f32>) -> @location(0) vec4<f32> {
  let local = fragCoord.xy - u.origin;
  if (local.x < 0.0 || local.y < 0.0) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let col = u32(floor(local.x / u.cellPx.x));
  let row = u32(floor(local.y / u.cellPx.y));
  if (col >= u.gridSize.x || row >= u.gridSize.y) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let cell = cells[row * u.gridSize.x + col];
  let state = (cell >> 8u) & 3u;
  if (state == 0u) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let ascii = cell & 255u;
  if (ascii <= 32u || ascii > 126u) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }

  let rawColor = select((cell >> 10u) & 63u, 0u, state == 1u);
  let colorIdx = min(rawColor, 5u);

  let g = ascii - 32u;
  let gx = f32(g % 16u);
  let gy = f32(g / 16u);
  let inCell = fract(local / u.cellPx);
  let uv = (vec2<f32>(gx, gy) + inCell) / u.atlasDim;

  let alpha = textureSampleLevel(atlasTex, atlasSampler, uv, 0.0).a;
  return vec4<f32>(paletteColor(colorIdx) * alpha, 1.0);
}
`;

function isSoftwareAdapter(adapter: GPUAdapter): boolean {
	const info = (adapter as GPUAdapter & {
		isFallbackAdapter?: boolean;
		info?: { isFallbackAdapter?: boolean; architecture?: string; description?: string };
	}).info;
	if (info?.isFallbackAdapter) return true;
	if ((adapter as { isFallbackAdapter?: boolean }).isFallbackAdapter) return true;
	const text = `${info?.architecture ?? ''} ${info?.description ?? ''}`;
	return /swiftshader|llvmpipe|softpipe|basic render/i.test(text);
}

export async function createWebGpuRenderer(
	canvas: HTMLCanvasElement,
	initialLayout: GridLayout,
	onDeviceLost?: () => void
): Promise<Renderer | null> {
	const gpu = navigator.gpu;
	if (!gpu) return null;

	let adapter: GPUAdapter | null = null;
	try {
		adapter = await gpu.requestAdapter({ powerPreference: 'low-power' });
	} catch {
		return null;
	}
	if (!adapter || isSoftwareAdapter(adapter)) return null;

	let device: GPUDevice;
	try {
		device = await adapter.requestDevice();
	} catch {
		return null;
	}

	const ctx = canvas.getContext('webgpu');
	if (!ctx) {
		device.destroy();
		return null;
	}

	const format = gpu.getPreferredCanvasFormat();
	let disposed = false;

	device.lost.then(() => {
		if (!disposed) onDeviceLost?.();
	});

	const shaderModule = device.createShaderModule({ code: WGSL_SHADER });
	const pipeline = device.createRenderPipeline({
		layout: 'auto',
		vertex: { module: shaderModule, entryPoint: 'vsMain' },
		fragment: { module: shaderModule, entryPoint: 'fsMain', targets: [{ format }] },
		primitive: { topology: 'triangle-list' }
	});

	const uniformRaw = new ArrayBuffer(32);
	const uniformU32 = new Uint32Array(uniformRaw);
	const uniformF32 = new Float32Array(uniformRaw);
	const uniformBuffer = device.createBuffer({
		size: 32,
		usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
	});

	const sampler = device.createSampler({ magFilter: 'nearest', minFilter: 'nearest' });

	let cellCapacity = 0;
	let cellWords = new Uint32Array(0);
	let cellBuffer: GPUBuffer | null = null;
	let atlasTexture: GPUTexture | null = null;
	let bindGroup: GPUBindGroup | null = null;

	function rebuildResources(layout: GridLayout): boolean {
		canvas.width = layout.canvasW;
		canvas.height = layout.canvasH;
		ctx!.configure({ device, format, alphaMode: 'opaque' });

		const atlas = buildAlphaAtlas(layout);
		if (!atlas) return false;

		atlasTexture?.destroy();
		atlasTexture = device.createTexture({
			size: [atlas.width, atlas.height, 1],
			format: 'rgba8unorm',
			usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
		});
		device.queue.writeTexture(
			{ texture: atlasTexture },
			atlas.pixels.buffer as ArrayBuffer,
			{ bytesPerRow: atlas.width * 4 },
			{ width: atlas.width, height: atlas.height }
		);

		const needed = Math.max(1, layout.cols * layout.rows);
		if (needed > cellCapacity || !cellBuffer) {
			cellBuffer?.destroy();
			cellCapacity = Math.max(needed, 256);
			cellWords = new Uint32Array(cellCapacity);
			cellBuffer = device.createBuffer({
				size: cellCapacity * 4,
				usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
			});
		}

		uniformU32[0] = layout.cols;
		uniformU32[1] = layout.rows;
		uniformF32[2] = layout.cellPxW;
		uniformF32[3] = layout.cellPxH;
		uniformF32[4] = layout.originX;
		uniformF32[5] = layout.originY;
		uniformF32[6] = ATLAS_COLS;
		uniformF32[7] = ATLAS_ROWS;
		device.queue.writeBuffer(uniformBuffer, 0, uniformRaw);

		bindGroup = device.createBindGroup({
			layout: pipeline.getBindGroupLayout(0),
			entries: [
				{ binding: 0, resource: { buffer: uniformBuffer } },
				{ binding: 1, resource: { buffer: cellBuffer } },
				{ binding: 2, resource: sampler },
				{ binding: 3, resource: atlasTexture.createView() }
			]
		});
		return true;
	}

	function cleanupGpuResources(): void {
		atlasTexture?.destroy();
		atlasTexture = null;
		cellBuffer?.destroy();
		cellBuffer = null;
		uniformBuffer.destroy();
		ctx?.unconfigure();
		device.destroy();
	}

	if (!rebuildResources(initialLayout)) {
		cleanupGpuResources();
		return null;
	}

	return {
		kind: 'webgpu',
		resize(layout) {
			if (disposed) return;
			rebuildResources(layout);
		},
		render(cells, cols, rows) {
			if (disposed || !bindGroup || !cellBuffer) return;
			const count = Math.min(cells.length, cols * rows, cellCapacity);
			for (let i = 0; i < count; i++) {
				cellWords[i] = cells[i]!;
			}
			device.queue.writeBuffer(cellBuffer, 0, cellWords.buffer, 0, count * 4);

			const encoder = device.createCommandEncoder();
			const view = ctx.getCurrentTexture().createView();
			const pass = encoder.beginRenderPass({
				colorAttachments: [
					{
						view,
						loadOp: 'clear',
						storeOp: 'store',
						clearValue: { r: 0, g: 0, b: 0, a: 1 }
					}
				]
			});
			pass.setPipeline(pipeline);
			pass.setBindGroup(0, bindGroup);
			pass.draw(3);
			pass.end();
			device.queue.submit([encoder.finish()]);
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			cleanupGpuResources();
		}
	};
}
