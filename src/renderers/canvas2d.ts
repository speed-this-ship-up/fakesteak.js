import { buildColoredAtlas } from '../atlas.js';
import { STATE_DROP, STATE_NONE, unpackAscii, unpackState, unpackTSize } from '../matrix.js';
import { ASCII_MIN, ATLAS_COLS, ATLAS_ROWS, BG_HEX } from '../palette.js';
import type { GridLayout, Renderer } from '../types.js';

/**
 * High-speed Canvas 2D fallback: blits only changed cells from a pre-colored sprite sheet.
 */
export function createCanvas2dRenderer(
	canvas: HTMLCanvasElement,
	initialLayout: GridLayout
): Renderer | null {
	const ctx =
		canvas.getContext('2d', { alpha: false, desynchronized: true }) ??
		canvas.getContext('2d', { alpha: false });
	if (!ctx) return null;

	let layout = initialLayout;
	let atlas: HTMLCanvasElement | null = null;
	let prevCells = new Uint16Array(0);
	let fullRedraw = true;

	function applyLayout(next: GridLayout): boolean {
		layout = next;
		canvas.width = next.canvasW;
		canvas.height = next.canvasH;
		atlas = buildColoredAtlas(next);
		if (!atlas) return false;

		const total = next.cols * next.rows;
		if (prevCells.length < total) {
			prevCells = new Uint16Array(total);
		}
		prevCells.fill(0);
		ctx!.fillStyle = BG_HEX;
		ctx!.fillRect(0, 0, next.canvasW, next.canvasH);
		fullRedraw = true;
		return true;
	}

	if (!applyLayout(initialLayout)) return null;

	return {
		kind: 'canvas2d',
		resize(next) {
			applyLayout(next);
		},
		render(cells, cols, rows) {
			if (!atlas) return;
			const count = Math.min(cells.length, cols * rows);
			const cw = layout.cellPxW;
			const ch = layout.cellPxH;
			const ox = layout.originX;
			const oy = layout.originY;
			const blockH = ATLAS_ROWS * ch;

			ctx.fillStyle = BG_HEX;

			for (let i = 0; i < count; i++) {
				const cell = cells[i]!;
				const prev = prevCells[i]!;
				if (!fullRedraw && cell === prev) continue;

				const prevVisible = unpackState(prev) !== STATE_NONE && unpackAscii(prev) > 32;
				const state = unpackState(cell);
				const ascii = unpackAscii(cell);
				const col = i % cols;
				const row = (i / cols) | 0;
				const dx = ox + col * cw;
				const dy = oy + row * ch;

				if (state === STATE_NONE || ascii <= 32 || ascii > 126) {
					if (prevVisible || fullRedraw) {
						ctx.fillRect(dx, dy, cw, ch);
					}
					prevCells[i] = cell;
					continue;
				}

				const colorIdx = state === STATE_DROP ? 0 : Math.min(unpackTSize(cell), 5);
				const g = ascii - ASCII_MIN;
				const sx = (g % ATLAS_COLS) * cw;
				const sy = colorIdx * blockH + ((g / ATLAS_COLS) | 0) * ch;

				ctx.drawImage(atlas, sx, sy, cw, ch, dx, dy, cw, ch);
				prevCells[i] = cell;
			}

			fullRedraw = false;
		},
		dispose() {
			atlas = null;
			prevCells = new Uint16Array(0);
		}
	};
}
