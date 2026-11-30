import type { GridLayout } from './types.js';

// Exact xterm-256 palette from domsson/fakesteak (ANSI 0, 231, 48, 41, 35, 29, 238).
export const BG_HEX = '#000000';

export const PALETTE_HEX = [
	'#ffffff', // 0: drop head (ANSI 231)
	'#00ff87', // 1: tail 1 (ANSI 48)
	'#00d75f', // 2: tail 2 (ANSI 41)
	'#00af5f', // 3: tail 3 (ANSI 35)
	'#00875f', // 4: tail 4 (ANSI 29)
	'#444444' // 5: tail 5 (ANSI 238)
] as const;

export const PALETTE_RGB_F32 = new Float32Array([
	1.0, 1.0, 1.0,
	0.0, 1.0, 0x87 / 255,
	0.0, 0xd7 / 255, 0x5f / 255,
	0.0, 0xaf / 255, 0x5f / 255,
	0.0, 0x87 / 255, 0x5f / 255,
	0x44 / 255, 0x44 / 255, 0x44 / 255
]);

export const ASCII_MIN = 32;
export const ASCII_MAX = 126;
export const GLYPH_COUNT = ASCII_MAX - ASCII_MIN + 1; // 95 printable chars
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 6; // 16 * 6 = 96 >= 95

export const FONT_STACK =
	"'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace";

export function pickFontSizeCss(viewportW: number, viewportH: number): number {
	const minSide = Math.min(viewportW, viewportH);
	if (minSide < 500) return 14;
	if (viewportW >= 2000) return 18;
	return 16;
}

export function computeGridLayout(
	viewportW: number,
	viewportH: number,
	dprRaw: number,
	measureAdvance?: (fontPx: number) => number
): GridLayout {
	const vw = Math.max(1, Math.floor(viewportW));
	const vh = Math.max(1, Math.floor(viewportH));
	// Cap DPR at 2 so 3x/4x mobile screens keep low GPU fill-rate while staying crisp.
	const dpr = Math.min(Math.max(Number.isFinite(dprRaw) && dprRaw > 0 ? dprRaw : 1, 1), 2);
	const fontSizeCss = pickFontSizeCss(vw, vh);
	const fontPx = Math.round(fontSizeCss * dpr);

	const measuredPxW = measureAdvance ? measureAdvance(fontPx) : fontPx * 0.6;
	const cellPxW = Math.max(6, Math.round(measuredPxW));
	const cellPxH = Math.max(10, Math.round(fontPx * 1.25));

	const canvasW = Math.max(cellPxW * 8, Math.floor(vw * dpr));
	const canvasH = Math.max(cellPxH * 8, Math.floor(vh * dpr));

	const cols = Math.max(8, Math.floor(canvasW / cellPxW));
	const rows = Math.max(8, Math.floor(canvasH / cellPxH));

	const originX = Math.floor((canvasW - cols * cellPxW) / 2);
	const originY = Math.floor((canvasH - rows * cellPxH) / 2);

	return {
		cols,
		rows,
		cellCssW: cellPxW / dpr,
		cellCssH: cellPxH / dpr,
		cellPxW,
		cellPxH,
		canvasW,
		canvasH,
		originX,
		originY,
		dpr,
		fontSizeCss,
		fontPx
	};
}
