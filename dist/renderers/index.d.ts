import type { GridLayout, Renderer, RendererKind } from '../types.js';
export declare const DEFAULT_RENDERER_ORDER: readonly RendererKind[];
export interface RendererHost {
    container: HTMLElement;
    layout: GridLayout;
    reducedMotion: boolean;
    onContextLost?: () => void;
    order?: readonly RendererKind[];
}
export declare function createBestRenderer(host: RendererHost): Promise<{
    renderer: Renderer;
    canvas: HTMLCanvasElement | null;
}>;
//# sourceMappingURL=index.d.ts.map