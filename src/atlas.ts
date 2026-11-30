import {
	ASCII_MIN,
	ATLAS_COLS,
	ATLAS_ROWS,
	FONT_STACK,
	GLYPH_COUNT,
	PALETTE_HEX
} from './palette.js';
import type { GridLayout } from './types.js';

export interface GlyphAtlas {
	canvas: HTMLCanvasElement;
	width: number;
	height: number;
	pixels: Uint8Array;
}

export function createGlyphMeasurer(): (fontPx: number) => number {
	let probeCtx: CanvasRenderingContext2D | null = null;
	try {
		const c = document.createElement('canvas');
		probeCtx = c.getContext('2d');
	} catch {
		probeCtx = null;
	}
	return (fontPx: number) => {
		if (!probeCtx) return fontPx * 0.6;
		probeCtx.font = `700 ${fontPx}px ${FONT_STACK}`;
		const w = probeCtx.measureText('W').width;
		return Number.isFinite(w) && w > 0 ? w : fontPx * 0.6;
	};
}

/**
 * Monochrome white glyph atlas (16x6 grid of ASCII 32..126) for GPU fragment shaders.
 */
export function buildAlphaAtlas(layout: GridLayout): GlyphAtlas | null {
	const width = ATLAS_COLS * layout.cellPxW;
	const height = ATLAS_ROWS * layout.cellPxH;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;

	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) return null;

	ctx.clearRect(0, 0, width, height);
	ctx.font = `700 ${layout.fontPx}px ${FONT_STACK}`;
	ctx.fillStyle = '#ffffff';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	const halfW = layout.cellPxW * 0.5;
	const halfH = layout.cellPxH * 0.54;

	for (let g = 1; g < GLYPH_COUNT; g++) {
		const gx = g % ATLAS_COLS;
		const gy = Math.floor(g / ATLAS_COLS);
		const ch = String.fromCharCode(ASCII_MIN + g);
		ctx.fillText(ch, gx * layout.cellPxW + halfW, gy * layout.cellPxH + halfH);
	}

	const img = ctx.getImageData(0, 0, width, height);
	return {
		canvas,
		width,
		height,
		pixels: new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength)
	};
}

/**
 * Pre-colored 6-band sprite sheet (6 palette colors x 16x6 ASCII glyphs)
 * so Canvas 2D blits dirty cells via drawImage() without fillText() in the loop.
 */
export function buildColoredAtlas(layout: GridLayout): HTMLCanvasElement | null {
	const blockH = ATLAS_ROWS * layout.cellPxH;
	const width = ATLAS_COLS * layout.cellPxW;
	const height = blockH * PALETTE_HEX.length;

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;

	const ctx = canvas.getContext('2d');
	if (!ctx) return null;

	ctx.fillStyle = '#000000';
	ctx.fillRect(0, 0, width, height);
	ctx.font = `700 ${layout.fontPx}px ${FONT_STACK}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';

	const halfW = layout.cellPxW * 0.5;
	const halfH = layout.cellPxH * 0.54;

	for (let colorIdx = 0; colorIdx < PALETTE_HEX.length; colorIdx++) {
		ctx.fillStyle = PALETTE_HEX[colorIdx]!;
		const baseY = colorIdx * blockH;
		for (let g = 1; g < GLYPH_COUNT; g++) {
			const gx = g % ATLAS_COLS;
			const gy = Math.floor(g / ATLAS_COLS);
			const ch = String.fromCharCode(ASCII_MIN + g);
			ctx.fillText(ch, gx * layout.cellPxW + halfW, baseY + gy * layout.cellPxH + halfH);
		}
	}

	return canvas;
}
