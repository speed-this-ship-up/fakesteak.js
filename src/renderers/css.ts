import { createPrng } from '../matrix.js';
import { BG_HEX, FONT_STACK, PALETTE_HEX } from '../palette.js';
import type { GridLayout, Renderer } from '../types.js';

const STYLE_ID = 'fakesteak-css-fallback-styles';

function ensureStylesheet(doc: Document): HTMLStyleElement {
	let style = doc.getElementById(STYLE_ID) as HTMLStyleElement | null;
	if (!style) {
		style = doc.createElement('style');
		style.id = STYLE_ID;
		style.textContent = `
@keyframes fs-css-fall {
  from { transform: translate3d(0, -105%, 0); }
  to   { transform: translate3d(0, 105vh, 0); }
}
.fs-css-root {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: ${BG_HEX};
  contain: strict;
  font-family: ${FONT_STACK};
  font-weight: 700;
  pointer-events: none;
}
.fs-css-col {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  white-space: pre;
  text-align: center;
  contain: layout style paint;
  will-change: transform;
}
.fs-css-static {
  animation: none !important;
}
`;
		(doc.head ?? doc.documentElement).appendChild(style);
	}
	return style;
}

/**
 * Pure GPU-compositor CSS fallback (when WebGPU, WebGL, and Canvas 2D are unavailable/blocked).
 * Builds static colored column strips once and animates ONLY `transform: translate3d(...)`,
 * causing zero JS ticks, zero DOM mutations, zero layout, and zero repaints per frame.
 */
export function createCssRenderer(
	container: HTMLElement,
	initialLayout: GridLayout,
	reducedMotion: boolean
): Renderer {
	const doc = container.ownerDocument;
	ensureStylesheet(doc);

	const root = doc.createElement('div');
	root.className = 'fs-css-root';
	root.setAttribute('aria-hidden', 'true');
	container.appendChild(root);

	const rng = createPrng(Date.now());

	function populate(layout: GridLayout): void {
		root.textContent = '';
		const maxCols = Math.min(Math.max(14, Math.floor(layout.cols * 0.55)), 48);
		root.style.fontSize = `${layout.fontSizeCss}px`;

		const viewW = layout.canvasW / layout.dpr;
		const stepX = viewW / maxCols;

		for (let i = 0; i < maxCols; i++) {
			const col = doc.createElement('div');
			col.className = reducedMotion ? 'fs-css-col fs-css-static' : 'fs-css-col';
			col.style.left = `${Math.round(i * stepX)}px`;
			col.style.width = `${Math.ceil(stepX)}px`;

			const totalLen = rng.randInt(14, 34);
			// Ordered top-to-bottom: dimmest tail (#444444) down to bright white drop head (#ffffff).
			const segments: Array<{ color: string; count: number }> = [
				{ color: PALETTE_HEX[5], count: Math.max(2, Math.floor(totalLen * 0.22)) },
				{ color: PALETTE_HEX[4], count: Math.max(2, Math.floor(totalLen * 0.22)) },
				{ color: PALETTE_HEX[3], count: Math.max(2, Math.floor(totalLen * 0.22)) },
				{ color: PALETTE_HEX[2], count: Math.max(2, Math.floor(totalLen * 0.18)) },
				{ color: PALETTE_HEX[1], count: Math.max(1, Math.floor(totalLen * 0.12)) },
				{ color: PALETTE_HEX[0], count: 1 }
			];

			for (const seg of segments) {
				const span = doc.createElement('span');
				span.style.color = seg.color;
				let chars = '';
				for (let k = 0; k < seg.count; k++) {
					const code = rng.randAscii();
					chars += code === 32 ? '\u00A0\n' : `${String.fromCharCode(code)}\n`;
				}
				span.textContent = chars.slice(0, -1);
				col.appendChild(span);
			}

			if (reducedMotion) {
				const topPct = rng.randInt(-10, 75);
				col.style.transform = `translate3d(0, ${topPct}vh, 0)`;
			} else {
				const durationSec = (rng.randInt(45, 110) / 10).toFixed(1);
				const delaySec = -(rng.randInt(0, 100) / 10).toFixed(1);
				col.style.animation = `fs-css-fall ${durationSec}s linear ${delaySec}s infinite`;
			}

			root.appendChild(col);
		}
	}

	populate(initialLayout);

	return {
		kind: 'css',
		resize(layout) {
			populate(layout);
		},
		render() {
			// Compositor-only animation requires no per-tick JS updates.
		},
		dispose() {
			root.remove();
			doc.getElementById(STYLE_ID)?.remove();
		}
	};
}
