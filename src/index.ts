import { startIdleScreensaver } from './idle.js';

/**
 * Initialize the fakesteak idle screensaver with a single inactivity timeout in seconds.
 * Returns a teardown function to stop listening and remove any active overlay.
 */
export function initFakesteak(timeoutSeconds: number): () => void {
	return startIdleScreensaver(timeoutSeconds);
}

export default initFakesteak;
