import type { GridLayout } from './types.js';
export interface GlyphAtlas {
    canvas: HTMLCanvasElement;
    width: number;
    height: number;
    pixels: Uint8Array;
}
export declare function createGlyphMeasurer(): (fontPx: number) => number;
/**
 * Monochrome white glyph atlas (16x6 grid of ASCII 32..126) for GPU fragment shaders.
 */
export declare function buildAlphaAtlas(layout: GridLayout): GlyphAtlas | null;
/**
 * Pre-colored 6-band sprite sheet (6 palette colors x 16x6 ASCII glyphs)
 * so Canvas 2D blits dirty cells via drawImage() without fillText() in the loop.
 */
export declare function buildColoredAtlas(layout: GridLayout): HTMLCanvasElement | null;
//# sourceMappingURL=atlas.d.ts.map