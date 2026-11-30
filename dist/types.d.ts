export type RendererKind = 'webgpu' | 'webgl2' | 'webgl' | 'canvas2d' | 'css';
export interface GridLayout {
    cols: number;
    rows: number;
    cellCssW: number;
    cellCssH: number;
    cellPxW: number;
    cellPxH: number;
    canvasW: number;
    canvasH: number;
    originX: number;
    originY: number;
    dpr: number;
    fontSizeCss: number;
    fontPx: number;
}
export interface Renderer {
    readonly kind: RendererKind;
    resize(layout: GridLayout): void;
    render(cells: Uint16Array, cols: number, rows: number): void;
    dispose(): void;
}
//# sourceMappingURL=types.d.ts.map