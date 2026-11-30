import type { GridLayout } from './types.js';
export declare const BG_HEX = "#000000";
export declare const PALETTE_HEX: readonly ["#ffffff", "#00ff87", "#00d75f", "#00af5f", "#00875f", "#444444"];
export declare const PALETTE_RGB_F32: Float32Array<ArrayBuffer>;
export declare const ASCII_MIN = 32;
export declare const ASCII_MAX = 126;
export declare const GLYPH_COUNT: number;
export declare const ATLAS_COLS = 16;
export declare const ATLAS_ROWS = 6;
export declare const FONT_STACK = "'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace";
export declare function pickFontSizeCss(viewportW: number, viewportH: number): number;
export declare function computeGridLayout(viewportW: number, viewportH: number, dprRaw: number, measureAdvance?: (fontPx: number) => number): GridLayout;
//# sourceMappingURL=palette.d.ts.map