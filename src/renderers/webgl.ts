import { buildAlphaAtlas } from '../atlas.js';
import { STATE_DROP, STATE_NONE, unpackAscii, unpackState, unpackTSize } from '../matrix.js';
import { ATLAS_COLS, ATLAS_ROWS } from '../palette.js';
import type { GridLayout, Renderer, RendererKind } from '../types.js';

const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_atlas;
uniform sampler2D u_cells;
uniform vec2 u_canvasSize;
uniform vec2 u_gridSize;
uniform vec2 u_cellPx;
uniform vec2 u_origin;
uniform vec2 u_atlasGrid;

vec3 pickColor(float idx) {
  if (idx < 0.5) return vec3(1.0, 1.0, 1.0);
  if (idx < 1.5) return vec3(0.0, 1.0, 0.5294118);
  if (idx < 2.5) return vec3(0.0, 0.8431373, 0.3725490);
  if (idx < 3.5) return vec3(0.0, 0.6862745, 0.3725490);
  if (idx < 4.5) return vec3(0.0, 0.5294118, 0.3725490);
  return vec3(0.2666667, 0.2666667, 0.2666667);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, u_canvasSize.y - gl_FragCoord.y);
  vec2 local = pixel - u_origin;
  if (local.x < 0.0 || local.y < 0.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 cellCoord = floor(local / u_cellPx);
  if (cellCoord.x >= u_gridSize.x || cellCoord.y >= u_gridSize.y) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  vec2 cellUv = (cellCoord + 0.5) / u_gridSize;
  vec4 data = floor(texture2D(u_cells, cellUv) * 255.0 + 0.5);

  float ascii = data.r;
  float state = data.g;
  if (state < 0.5 || ascii < 32.5 || ascii > 126.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float g = ascii - 32.0;
  float gx = mod(g, 16.0);
  float gy = floor(g / 16.0);
  vec2 inCell = fract(local / u_cellPx);
  vec2 atlasUv = (vec2(gx, gy) + inCell) / u_atlasGrid;

  float alpha = texture2D(u_atlas, atlasUv).a;
  vec3 color = pickColor(data.b);
  gl_FragColor = vec4(color * alpha, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
	const shader = gl.createShader(type);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		gl.deleteShader(shader);
		return null;
	}
	return shader;
}

function linkProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
	const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
	const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
	if (!vs || !fs) {
		if (vs) gl.deleteShader(vs);
		if (fs) gl.deleteShader(fs);
		return null;
	}
	const program = gl.createProgram();
	if (!program) {
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		return null;
	}
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	gl.deleteShader(vs);
	gl.deleteShader(fs);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program);
		return null;
	}
	return program;
}

export function createWebGlRenderer(
	canvas: HTMLCanvasElement,
	initialLayout: GridLayout,
	kind: Extract<RendererKind, 'webgl2' | 'webgl'>,
	onContextLost?: () => void
): Renderer | null {
	// preserveDrawingBuffer: true lets us render only on 10Hz ticks (6-12x less GPU work than redrawing at 60/120Hz).
	const attrs: WebGLContextAttributes = {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'default',
		preserveDrawingBuffer: true,
		failIfMajorPerformanceCaveat: true
	};

	const gl = canvas.getContext(kind, attrs) as WebGLRenderingContext | null;
	if (!gl) return null;

	const program = linkProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
	if (!program) return null;

	const posLoc = gl.getAttribLocation(program, 'a_pos');
	const uAtlas = gl.getUniformLocation(program, 'u_atlas');
	const uCells = gl.getUniformLocation(program, 'u_cells');
	const uCanvasSize = gl.getUniformLocation(program, 'u_canvasSize');
	const uGridSize = gl.getUniformLocation(program, 'u_gridSize');
	const uCellPx = gl.getUniformLocation(program, 'u_cellPx');
	const uOrigin = gl.getUniformLocation(program, 'u_origin');
	const uAtlasGrid = gl.getUniformLocation(program, 'u_atlasGrid');

	const vbo = gl.createBuffer();
	const atlasTex = gl.createTexture();
	const cellTex = gl.createTexture();
	if (!vbo || !atlasTex || !cellTex) {
		if (vbo) gl.deleteBuffer(vbo);
		if (atlasTex) gl.deleteTexture(atlasTex);
		if (cellTex) gl.deleteTexture(cellTex);
		gl.deleteProgram(program);
		return null;
	}

	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(posLoc);
	gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, atlasTex);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.uniform1i(uAtlas, 0);

	gl.activeTexture(gl.TEXTURE1);
	gl.bindTexture(gl.TEXTURE_2D, cellTex);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.uniform1i(uCells, 1);

	gl.uniform2f(uAtlasGrid, ATLAS_COLS, ATLAS_ROWS);

	let disposed = false;
	let cellBytes = new Uint8Array(0);
	let texCols = 0;
	let texRows = 0;

	const handleLost = (e: Event) => {
		e.preventDefault();
		if (!disposed) onContextLost?.();
	};
	canvas.addEventListener('webglcontextlost', handleLost);

	function applyLayout(layout: GridLayout): boolean {
		canvas.width = layout.canvasW;
		canvas.height = layout.canvasH;
		gl!.viewport(0, 0, layout.canvasW, layout.canvasH);

		const atlas = buildAlphaAtlas(layout);
		if (!atlas) return false;

		gl!.activeTexture(gl!.TEXTURE0);
		gl!.bindTexture(gl!.TEXTURE_2D, atlasTex);
		gl!.texImage2D(
			gl!.TEXTURE_2D,
			0,
			gl!.RGBA,
			atlas.width,
			atlas.height,
			0,
			gl!.RGBA,
			gl!.UNSIGNED_BYTE,
			atlas.pixels
		);

		const neededBytes = layout.cols * layout.rows * 4;
		if (neededBytes > cellBytes.length) {
			cellBytes = new Uint8Array(neededBytes);
		}
		cellBytes.fill(0);

		texCols = layout.cols;
		texRows = layout.rows;

		gl!.activeTexture(gl!.TEXTURE1);
		gl!.bindTexture(gl!.TEXTURE_2D, cellTex);
		gl!.texImage2D(
			gl!.TEXTURE_2D,
			0,
			gl!.RGBA,
			texCols,
			texRows,
			0,
			gl!.RGBA,
			gl!.UNSIGNED_BYTE,
			cellBytes.subarray(0, neededBytes)
		);

		gl!.uniform2f(uCanvasSize, layout.canvasW, layout.canvasH);
		gl!.uniform2f(uGridSize, layout.cols, layout.rows);
		gl!.uniform2f(uCellPx, layout.cellPxW, layout.cellPxH);
		gl!.uniform2f(uOrigin, layout.originX, layout.originY);
		return true;
	}

	if (!applyLayout(initialLayout)) {
		canvas.removeEventListener('webglcontextlost', handleLost);
		gl.deleteBuffer(vbo);
		gl.deleteTexture(atlasTex);
		gl.deleteTexture(cellTex);
		gl.deleteProgram(program);
		return null;
	}

	return {
		kind,
		resize(layout) {
			if (disposed || gl.isContextLost()) return;
			applyLayout(layout);
		},
		render(cells, cols, rows) {
			if (disposed || gl.isContextLost()) return;
			if (cols !== texCols || rows !== texRows) return;

			const count = cols * rows;
			for (let i = 0; i < count; i++) {
				const value = cells[i]!;
				const state = unpackState(value);
				const base = i * 4;
				if (state === STATE_NONE) {
					cellBytes[base] = 32;
					cellBytes[base + 1] = 0;
					cellBytes[base + 2] = 0;
					cellBytes[base + 3] = 255;
				} else {
					cellBytes[base] = unpackAscii(value);
					cellBytes[base + 1] = state;
					cellBytes[base + 2] = state === STATE_DROP ? 0 : Math.min(unpackTSize(value), 5);
					cellBytes[base + 3] = 255;
				}
			}

			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, cellTex);
			gl.texSubImage2D(
				gl.TEXTURE_2D,
				0,
				0,
				0,
				cols,
				rows,
				gl.RGBA,
				gl.UNSIGNED_BYTE,
				cellBytes.subarray(0, count * 4)
			);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			canvas.removeEventListener('webglcontextlost', handleLost);
			gl.deleteBuffer(vbo);
			gl.deleteTexture(atlasTex);
			gl.deleteTexture(cellTex);
			gl.deleteProgram(program);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
