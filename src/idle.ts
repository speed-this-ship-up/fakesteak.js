import { createGlyphMeasurer } from './atlas.js';
import { MatrixEngine, TICK_INTERVAL_MS } from './matrix.js';
import { BG_HEX, computeGridLayout } from './palette.js';
import { createBestRenderer } from './renderers/index.js';
import type { GridLayout, Renderer, RendererKind } from './types.js';

const MOUNT_SETTLE_MS = 180;
const WAKE_MOVE_THRESHOLD_PX = 6;
const GHOST_CLICK_WINDOW_MS = 350;

export interface InternalScreensaverOptions {
	order?: readonly RendererKind[];
}

export function startIdleScreensaver(
	timeoutSeconds: number,
	internal?: InternalScreensaverOptions
): () => void {
	if (typeof timeoutSeconds !== 'number' || !Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0) {
		throw new RangeError('fakesteak timeoutSeconds must be a positive finite number');
	}

	if (typeof window === 'undefined' || typeof document === 'undefined') {
		return () => {};
	}

	const timeoutMs = timeoutSeconds * 1000;
	const measureAdvance = createGlyphMeasurer();
	const motionQuery =
		typeof window.matchMedia === 'function'
			? window.matchMedia('(prefers-reduced-motion: reduce)')
			: null;

	let destroyed = false;
	let active = false;
	let activationToken = 0;
	let activatedAt = 0;
	let dismissedByTapAt = -Infinity;

	let lastPointerX: number | null = null;
	let lastPointerY: number | null = null;
	let wakeRefX: number | null = null;
	let wakeRefY: number | null = null;

	let idleTimer: ReturnType<typeof setTimeout> | null = null;
	let tickTimer: ReturnType<typeof setTimeout> | null = null;
	let resizeTimer: ReturnType<typeof setTimeout> | null = null;
	let rafId: number | null = null;

	let overlay: HTMLDivElement | null = null;
	let renderer: Renderer | null = null;
	let engine: MatrixEngine | null = null;
	let currentOrder = internal?.order;

	function clearIdleTimer(): void {
		if (idleTimer !== null) {
			clearTimeout(idleTimer);
			idleTimer = null;
		}
	}

	function stopLoop(): void {
		if (tickTimer !== null) {
			clearTimeout(tickTimer);
			tickTimer = null;
		}
		if (rafId !== null && typeof cancelAnimationFrame === 'function') {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
	}

	function scheduleIdleTimer(): void {
		clearIdleTimer();
		if (destroyed || active) return;
		if (document.visibilityState === 'hidden') return;
		idleTimer = setTimeout(() => {
			idleTimer = null;
			void activate();
		}, timeoutMs);
	}

	function currentLayout(): GridLayout {
		return computeGridLayout(
			window.innerWidth || document.documentElement.clientWidth || 800,
			window.innerHeight || document.documentElement.clientHeight || 600,
			window.devicePixelRatio || 1,
			measureAdvance
		);
	}

	function renderCurrentFrame(): void {
		if (!renderer || !engine || destroyed || !active) return;
		renderer.render(engine.data, engine.cols, engine.rows);
	}

	function scheduleNextTick(): void {
		stopLoop();
		if (destroyed || !active || !renderer || !engine) return;
		if (document.visibilityState === 'hidden') return;
		if (motionQuery?.matches) return;
		if (renderer.kind === 'css') return;

		tickTimer = setTimeout(() => {
			tickTimer = null;
			if (destroyed || !active || !engine || !renderer) return;
			engine.step();
			if (typeof requestAnimationFrame === 'function') {
				rafId = requestAnimationFrame(() => {
					rafId = null;
					renderCurrentFrame();
					scheduleNextTick();
				});
			} else {
				renderCurrentFrame();
				scheduleNextTick();
			}
		}, TICK_INTERVAL_MS);
	}

	async function mountRenderer(token: number, host: HTMLDivElement, layout: GridLayout): Promise<void> {
		const reducedMotion = Boolean(motionQuery?.matches);
		const onContextLost = () => {
			if (token !== activationToken || destroyed || !active || !renderer || !overlay) return;
			const failedKind = renderer.kind;
			renderer.dispose();
			renderer = null;
			overlay.textContent = '';
			const remaining = (currentOrder ?? ['webgpu', 'webgl2', 'webgl', 'canvas2d', 'css']).filter(
				(k) => k !== failedKind
			);
			currentOrder = remaining.length > 0 ? remaining : ['css'];
			void mountRenderer(token, host, currentLayout());
		};

		const { renderer: nextRenderer } = await createBestRenderer({
			container: host,
			layout,
			reducedMotion,
			onContextLost,
			...(currentOrder ? { order: currentOrder } : {})
		});

		if (token !== activationToken || destroyed || !active) {
			nextRenderer.dispose();
			return;
		}

		renderer = nextRenderer;
		host.dataset.renderer = nextRenderer.kind;
		renderCurrentFrame();
		scheduleNextTick();
	}

	async function activate(): Promise<void> {
		if (destroyed || active) return;
		if (document.visibilityState === 'hidden') return;
		if (!document.body) return;

		active = true;
		const token = ++activationToken;
		activatedAt = performance.now();
		wakeRefX = lastPointerX;
		wakeRefY = lastPointerY;

		const host = document.createElement('div');
		host.setAttribute('aria-hidden', 'true');
		host.dataset.fakesteak = 'active';
		host.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${BG_HEX};overflow:hidden;touch-action:none;user-select:none;pointer-events:auto;`;
		document.body.appendChild(host);
		overlay = host;

		const layout = currentLayout();
		engine = new MatrixEngine(layout.rows, layout.cols);

		await mountRenderer(token, host, layout);
	}

	function deactivate(): void {
		if (!active) return;
		active = false;
		activationToken++;
		stopLoop();
		if (resizeTimer !== null) {
			clearTimeout(resizeTimer);
			resizeTimer = null;
		}
		if (renderer) {
			renderer.dispose();
			renderer = null;
		}
		if (overlay) {
			overlay.remove();
			overlay = null;
		}
		engine = null;
		wakeRefX = null;
		wakeRefY = null;
		scheduleIdleTimer();
	}

	function onPointerLikeMove(e: Event): void {
		const pe = e as MouseEvent;
		const hasCoords = typeof pe.clientX === 'number' && typeof pe.clientY === 'number';
		if (hasCoords) {
			lastPointerX = pe.clientX;
			lastPointerY = pe.clientY;
		}

		if (!active) {
			scheduleIdleTimer();
			return;
		}

		if (performance.now() - activatedAt < MOUNT_SETTLE_MS) {
			return;
		}

		if (!hasCoords) {
			deactivate();
			return;
		}

		if (wakeRefX === null || wakeRefY === null) {
			wakeRefX = pe.clientX;
			wakeRefY = pe.clientY;
			return;
		}

		const dist = Math.hypot(pe.clientX - wakeRefX, pe.clientY - wakeRefY);
		if (dist >= WAKE_MOVE_THRESHOLD_PX) {
			deactivate();
		}
	}

	function onImmediateActivity(e: Event): void {
		if (active) {
			if (e.type === 'pointerdown' || e.type === 'touchstart' || e.type === 'mousedown') {
				dismissedByTapAt = performance.now();
			}
			deactivate();
		} else {
			scheduleIdleTimer();
		}
	}

	function onClickCapture(e: Event): void {
		if (performance.now() - dismissedByTapAt < GHOST_CLICK_WINDOW_MS) {
			e.preventDefault();
			e.stopPropagation();
			dismissedByTapAt = -Infinity;
		}
	}

	function onVisibilityChange(): void {
		if (document.visibilityState === 'hidden') {
			clearIdleTimer();
			stopLoop();
		} else if (active) {
			scheduleNextTick();
		} else {
			scheduleIdleTimer();
		}
	}

	function onResize(): void {
		if (!active || !renderer || !engine) {
			scheduleIdleTimer();
			return;
		}
		if (resizeTimer !== null) clearTimeout(resizeTimer);
		resizeTimer = setTimeout(() => {
			resizeTimer = null;
			if (!active || !renderer || !engine || destroyed) return;
			const nextLayout = currentLayout();
			engine.resize(nextLayout.rows, nextLayout.cols);
			renderer.resize(nextLayout);
			renderCurrentFrame();
		}, 80);
	}

	function onReducedMotionChange(): void {
		if (!active) return;
		if (motionQuery?.matches) {
			stopLoop();
		} else {
			scheduleNextTick();
		}
	}

	const passiveOpts: AddEventListenerOptions = { passive: true, capture: true };
	const moveEvents = ['pointermove', 'mousemove'] as const;
	const immediateEvents = ['pointerdown', 'mousedown', 'keydown', 'wheel', 'touchstart', 'touchmove', 'scroll'] as const;

	for (const ev of moveEvents) window.addEventListener(ev, onPointerLikeMove, passiveOpts);
	for (const ev of immediateEvents) window.addEventListener(ev, onImmediateActivity, passiveOpts);
	window.addEventListener('click', onClickCapture, { capture: true });
	window.addEventListener('resize', onResize, { passive: true });
	document.addEventListener('visibilitychange', onVisibilityChange);
	motionQuery?.addEventListener?.('change', onReducedMotionChange);

	scheduleIdleTimer();

	return () => {
		if (destroyed) return;
		destroyed = true;
		clearIdleTimer();
		stopLoop();
		if (resizeTimer !== null) clearTimeout(resizeTimer);
		for (const ev of moveEvents) window.removeEventListener(ev, onPointerLikeMove, passiveOpts);
		for (const ev of immediateEvents) window.removeEventListener(ev, onImmediateActivity, passiveOpts);
		window.removeEventListener('click', onClickCapture, { capture: true });
		window.removeEventListener('resize', onResize);
		document.removeEventListener('visibilitychange', onVisibilityChange);
		motionQuery?.removeEventListener?.('change', onReducedMotionChange);
		deactivate();
	};
}
