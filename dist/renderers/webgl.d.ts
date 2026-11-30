import type { GridLayout, Renderer, RendererKind } from '../types.js';
export declare function createWebGlRenderer(canvas: HTMLCanvasElement, initialLayout: GridLayout, kind: Extract<RendererKind, 'webgl2' | 'webgl'>, onContextLost?: () => void): Renderer | null;
//# sourceMappingURL=webgl.d.ts.map