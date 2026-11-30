import type { GridLayout, Renderer } from '../types.js';
/**
 * Pure GPU-compositor CSS fallback (when WebGPU, WebGL, and Canvas 2D are unavailable/blocked).
 * Builds static colored column strips once and animates ONLY `transform: translate3d(...)`,
 * causing zero JS ticks, zero DOM mutations, zero layout, and zero repaints per frame.
 */
export declare function createCssRenderer(container: HTMLElement, initialLayout: GridLayout, reducedMotion: boolean): Renderer;
//# sourceMappingURL=css.d.ts.map