export declare const STATE_NONE = 0;
export declare const STATE_DROP = 1;
export declare const STATE_TAIL = 2;
export declare const TSIZE_MIN = 8;
export declare const TSIZE_MAX = 63;
export declare const DEFAULT_SPEED = 10;
export declare const DEFAULT_DROPS = 10;
export declare const DEFAULT_ERROR = 2;
export declare const TICK_INTERVAL_MS: number;
export declare function packCell(ascii: number, state: number, tsize: number): number;
export declare function unpackAscii(cell: number): number;
export declare function unpackState(cell: number): number;
export declare function unpackTSize(cell: number): number;
export interface Prng {
    nextUint31(): number;
    randInt(min: number, max: number): number;
    randIntMinCap(min: number, max: number): number;
    randAscii(): number;
}
/** Fast deterministic mulberry32 PRNG for zero-allocation ticks and reproducible tests. */
export declare function createPrng(seed: number): Prng;
/**
 * Exact 16-bit packed matrix simulation ported from domsson/fakesteak.
 * Zero per-tick heap allocations once initialized.
 */
export declare class MatrixEngine {
    data: Uint16Array;
    cols: number;
    rows: number;
    dropCount: number;
    readonly dropRatio: number;
    readonly errorRatio: number;
    private readonly rng;
    constructor(rows: number, cols: number, seed?: number);
    resize(rows: number, cols: number): void;
    fill(): void;
    rain(): void;
    glitch(): void;
    update(): void;
    step(): void;
    private putCellDrop;
    private putCellTail;
    private addDrop;
    private moveColumn;
}
//# sourceMappingURL=matrix.d.ts.map