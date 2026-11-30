import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import initFakesteak from '../src/index.js';
import { startIdleScreensaver } from '../src/idle.js';

describe('Idle activation & wake lifecycle', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		document.body.innerHTML = '';
		Object.defineProperty(document, 'visibilityState', {
			configurable: true,
			get: () => 'visible'
		});
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
		document.body.innerHTML = '';
	});

	it('accepts strictly one required timeoutSeconds parameter and validates it', () => {
		expect(initFakesteak.length).toBe(1);
		expect(() => initFakesteak(0)).toThrow(RangeError);
		expect(() => initFakesteak(-3)).toThrow(RangeError);
		expect(() => initFakesteak(Number.NaN)).toThrow(RangeError);
		expect(() => initFakesteak(Number.POSITIVE_INFINITY)).toThrow(RangeError);
	});

	it('stays completely idle with zero DOM overhead until timeoutSeconds elapses', async () => {
		const stop = startIdleScreensaver(5, { order: ['css'] });

		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		await vi.advanceTimersByTimeAsync(4900);
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		// User activity at 4.9s resets the 5s countdown
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
		await vi.advanceTimersByTimeAsync(3000);
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		// Now stay idle past 5s from last activity
		await vi.advanceTimersByTimeAsync(2100);
		const overlay = document.querySelector('[data-fakesteak="active"]') as HTMLElement | null;
		expect(overlay).not.toBeNull();
		expect(overlay?.dataset.renderer).toBe('css');

		stop();
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();
	});

	it('ignores sub-threshold pointer jitter after activation and wakes on real movement or keypress', async () => {
		const stop = startIdleScreensaver(2, { order: ['css'] });

		// Initial pointer coordinate recorded while idle
		window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }));
		await vi.advanceTimersByTimeAsync(2100);
		expect(document.querySelector('[data-fakesteak="active"]')).not.toBeNull();

		// Within 180ms settle period, synthetic mousemove is ignored
		window.dispatchEvent(new MouseEvent('mousemove', { clientX: 250, clientY: 250 }));
		expect(document.querySelector('[data-fakesteak="active"]')).not.toBeNull();

		// Past 180ms settle window, tiny 2px jitter is ignored
		await vi.advanceTimersByTimeAsync(250);
		window.dispatchEvent(new MouseEvent('mousemove', { clientX: 102, clientY: 102 }));
		expect(document.querySelector('[data-fakesteak="active"]')).not.toBeNull();

		// Movement >= 6px immediately wakes and re-arms timer
		window.dispatchEvent(new MouseEvent('mousemove', { clientX: 140, clientY: 100 }));
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		// Re-activates after another 2s idle, then keydown wakes immediately
		await vi.advanceTimersByTimeAsync(2100);
		expect(document.querySelector('[data-fakesteak="active"]')).not.toBeNull();
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		stop();
	});

	it('swallows trailing ghost click when dismissed by tap/pointerdown', async () => {
		const linkClicked = vi.fn();
		const btn = document.createElement('button');
		btn.addEventListener('click', linkClicked);
		document.body.appendChild(btn);

		const stop = startIdleScreensaver(1, { order: ['css'] });
		await vi.advanceTimersByTimeAsync(1100);
		expect(document.querySelector('[data-fakesteak="active"]')).not.toBeNull();

		window.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
		expect(document.querySelector('[data-fakesteak="active"]')).toBeNull();

		// Trailing click right after wake-tap must not trigger underlying button
		btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
		expect(linkClicked).not.toHaveBeenCalled();

		// Subsequent normal click past window works normally
		await vi.advanceTimersByTimeAsync(400);
		btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
		expect(linkClicked).toHaveBeenCalledTimes(1);

		stop();
	});
});
