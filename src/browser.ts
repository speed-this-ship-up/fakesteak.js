import { initFakesteak } from './index.js';

declare global {
	interface Window {
		fakesteak?: (timeoutSeconds: number) => () => void;
	}
}

if (typeof window !== 'undefined') {
	window.fakesteak = initFakesteak;

	const current = document.currentScript as HTMLScriptElement | null;
	const raw = current?.dataset.timeout ?? current?.dataset.seconds;
	if (raw !== undefined) {
		const seconds = Number(raw);
		if (Number.isFinite(seconds) && seconds > 0) {
			const boot = () => initFakesteak(seconds);
			if (document.readyState === 'loading') {
				document.addEventListener('DOMContentLoaded', boot, { once: true });
			} else {
				boot();
			}
		}
	}
}

export { initFakesteak };
export default initFakesteak;
