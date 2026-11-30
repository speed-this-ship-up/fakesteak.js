import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatrixEngine } from '../src/matrix.js';
import { computeGridLayout } from '../src/palette.js';
import { DEFAULT_RENDERER_ORDER, createBestRenderer } from '../src/renderers/index.js';

describe('Renderer selection & fallback cascade', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		document.body.innerHTML = '';
		delete (navigator as { gpu?: unknown }).gpu;
	});

	it('prioritizes WebGPU -> WebGL2 -> WebGL1 -> Canvas2D -> CSS', () => {
		expect(DEFAULT_RENDERER_ORDER).toEqual(['webgpu', 'webgl2', 'webgl', 'canvas2d', 'css']);
	});

	it('initializes WebGPU hardware pipeline, uploads uniforms/cells, renders 1 fullscreen triangle, and handles device loss', async () => {
		const drawCalls: number[] = [];
		const writes: number[] = [];
		const fakeAtlasCtx = {
			clearRect: vi.fn(),
			fillText: vi.fn(),
			getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => ({
				data: new Uint8ClampedArray(w * h * 4)
			})),
			measureText: vi.fn(() => ({ width: 10 })),
			font: '',
			fillStyle: '',
			textAlign: 'left',
			textBaseline: 'alphabetic'
		};
		const fakeGpuCtx = {
			configure: vi.fn(),
			unconfigure: vi.fn(),
			getCurrentTexture: vi.fn(() => ({ createView: vi.fn(() => ({})) }))
		};

		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => {
			if (kind === 'webgpu') return fakeGpuCtx as unknown as GPUCanvasContext;
			if (kind === '2d') return fakeAtlasCtx as unknown as CanvasRenderingContext2D;
			return null;
		}) as unknown as typeof HTMLCanvasElement.prototype.getContext);

		let resolveLost!: (info: GPUDeviceLostInfo) => void;
		const lostPromise = new Promise<GPUDeviceLostInfo>((res) => {
			resolveLost = res;
		});

		const passEncoder = {
			setPipeline: vi.fn(),
			setBindGroup: vi.fn(),
			draw: vi.fn((count: number) => drawCalls.push(count)),
			end: vi.fn()
		};
		const fakeDevice = {
			lost: lostPromise,
			destroy: vi.fn(),
			createShaderModule: vi.fn(() => ({})),
			createRenderPipeline: vi.fn(() => ({ getBindGroupLayout: vi.fn(() => ({})) })),
			createBuffer: vi.fn(() => ({ destroy: vi.fn() })),
			createSampler: vi.fn(() => ({})),
			createTexture: vi.fn(() => ({ destroy: vi.fn(), createView: vi.fn(() => ({})) })),
			createBindGroup: vi.fn(() => ({})),
			createCommandEncoder: vi.fn(() => ({
				beginRenderPass: vi.fn(() => passEncoder),
				finish: vi.fn(() => ({}))
			})),
			queue: {
				writeTexture: vi.fn(),
				writeBuffer: vi.fn((_buf: unknown, _off: number, _data: unknown, _dataOff?: number, size?: number) => {
					if (size) writes.push(size);
				}),
				submit: vi.fn()
			}
		};

		(globalThis as Record<string, unknown>).GPUBufferUsage = { UNIFORM: 1, STORAGE: 2, COPY_DST: 4 };
		(globalThis as Record<string, unknown>).GPUTextureUsage = { TEXTURE_BINDING: 1, COPY_DST: 2 };

		(navigator as { gpu?: unknown }).gpu = {
			requestAdapter: vi.fn().mockResolvedValue({
				info: { isFallbackAdapter: false, architecture: 'rdna3', description: 'Hardware GPU' },
				requestDevice: vi.fn().mockResolvedValue(fakeDevice)
			}),
			getPreferredCanvasFormat: () => 'bgra8unorm'
		};

		const container = document.createElement('div');
		document.body.appendChild(container);
		const layout = computeGridLayout(1280, 720, 1);
		const onLost = vi.fn();

		const { renderer } = await createBestRenderer({
			container,
			layout,
			reducedMotion: false,
			onContextLost: onLost
		});

		expect(renderer.kind).toBe('webgpu');
		const engine = new MatrixEngine(layout.rows, layout.cols, 99);
		renderer.render(engine.data, engine.cols, engine.rows);
		expect(drawCalls).toEqual([3]);
		expect(writes).toContain(layout.cols * layout.rows * 4);

		resolveLost({ reason: 'destroyed', message: 'simulated' } as GPUDeviceLostInfo);
		await Promise.resolve();
		expect(onLost).toHaveBeenCalledTimes(1);

		renderer.dispose();
		expect(fakeDevice.destroy).toHaveBeenCalledTimes(1);
	});

	it('falls back to CSS compositor cleanly when WebGPU, WebGL, and Canvas 2D are unavailable', async () => {
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

		const container = document.createElement('div');
		document.body.appendChild(container);
		const layout = computeGridLayout(1024, 768, 1);

		const { renderer, canvas } = await createBestRenderer({
			container,
			layout,
			reducedMotion: false
		});

		expect(renderer.kind).toBe('css');
		expect(canvas).toBeNull();
		expect(container.querySelectorAll('.fs-css-col').length).toBeGreaterThanOrEqual(14);
		expect(document.getElementById('fakesteak-css-fallback-styles')).not.toBeNull();

		renderer.dispose();
		expect(container.querySelector('.fs-css-root')).toBeNull();
		expect(document.getElementById('fakesteak-css-fallback-styles')).toBeNull();
	});

	it('skips software WebGPU fallback adapters so hardware WebGL or Canvas2D takes over', async () => {
		(navigator as { gpu?: unknown }).gpu = {
			requestAdapter: vi.fn().mockResolvedValue({
				info: { isFallbackAdapter: true, architecture: 'swiftshader', description: 'SwiftShader' }
			}),
			getPreferredCanvasFormat: () => 'bgra8unorm'
		};
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

		const container = document.createElement('div');
		document.body.appendChild(container);
		const layout = computeGridLayout(390, 844, 2);

		const { renderer } = await createBestRenderer({
			container,
			layout,
			reducedMotion: true
		});

		// Rejected software WebGPU, fell cleanly through to CSS (since getContext was mocked null)
		expect(renderer.kind).toBe('css');
		expect(container.querySelector('.fs-css-static')).not.toBeNull();
		renderer.dispose();
	});
});
