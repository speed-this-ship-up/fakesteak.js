import type { GridLayout, Renderer, RendererKind } from '../types.js';
import { createCanvas2dRenderer } from './canvas2d.js';
import { createCssRenderer } from './css.js';
import { createWebGlRenderer } from './webgl.js';
import { createWebGpuRenderer } from './webgpu.js';

export const DEFAULT_RENDERER_ORDER: readonly RendererKind[] = [
	'webgpu',
	'webgl2',
	'webgl',
	'canvas2d',
	'css'
];

export interface RendererHost {
	container: HTMLElement;
	layout: GridLayout;
	reducedMotion: boolean;
	onContextLost?: () => void;
	order?: readonly RendererKind[];
}

export async function createBestRenderer(host: RendererHost): Promise<{
	renderer: Renderer;
	canvas: HTMLCanvasElement | null;
}> {
	const order = host.order ?? DEFAULT_RENDERER_ORDER;
	const doc = host.container.ownerDocument;

	for (const kind of order) {
		if (kind === 'css') {
			const renderer = createCssRenderer(host.container, host.layout, host.reducedMotion);
			return { renderer, canvas: null };
		}

		const canvas = doc.createElement('canvas');
		canvas.setAttribute('aria-hidden', 'true');
		canvas.style.cssText = 'display:block;width:100%;height:100%;background:#000000;';
		host.container.appendChild(canvas);

		let renderer: Renderer | null = null;
		try {
			if (kind === 'webgpu') {
				renderer = await createWebGpuRenderer(canvas, host.layout, host.onContextLost);
			} else if (kind === 'webgl2' || kind === 'webgl') {
				renderer = createWebGlRenderer(canvas, host.layout, kind, host.onContextLost);
			} else if (kind === 'canvas2d') {
				renderer = createCanvas2dRenderer(canvas, host.layout);
			}
		} catch {
			renderer = null;
		}

		if (renderer) {
			return { renderer, canvas };
		}

		canvas.remove();
	}

	const fallback = createCssRenderer(host.container, host.layout, host.reducedMotion);
	return { renderer: fallback, canvas: null };
}
