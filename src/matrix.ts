import { ASCII_MAX, ASCII_MIN } from './palette.js';

export const STATE_NONE = 0;
export const STATE_DROP = 1;
export const STATE_TAIL = 2;

export const TSIZE_MIN = 8;
export const TSIZE_MAX = 63;

export const DEFAULT_SPEED = 10;
export const DEFAULT_DROPS = 10;
export const DEFAULT_ERROR = 2;
export const TICK_INTERVAL_MS = 1000 / DEFAULT_SPEED; // 100 ms per step, matching fakesteak.c

const DROPS_BASE_VALUE = 0.001;
const ERROR_BASE_VALUE = 0.01;
const NUM_COLORS = 6;

const BITMASK_ASCII = 0x00ff;
const BITMASK_STATE = 0x0300;
const BITMASK_TSIZE = 0xfc00;

export function packCell(ascii: number, state: number, tsize: number): number {
	return ((tsize & 0x3f) << 10) | ((state & 0x03) << 8) | (ascii & 0xff);
}

export function unpackAscii(cell: number): number {
	return cell & BITMASK_ASCII;
}

export function unpackState(cell: number): number {
	return (cell & BITMASK_STATE) >> 8;
}

export function unpackTSize(cell: number): number {
	return (cell & BITMASK_TSIZE) >> 10;
}

export interface Prng {
	nextUint31(): number;
	randInt(min: number, max: number): number;
	randIntMinCap(min: number, max: number): number;
	randAscii(): number;
}

/** Fast deterministic mulberry32 PRNG for zero-allocation ticks and reproducible tests. */
export function createPrng(seed: number): Prng {
	let s = seed >>> 0 || 0x9e3779b9;

	function nextUint31(): number {
		s = (s + 0x6d2b79f5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 1);
	}

	function randInt(min: number, max: number): number {
		return min + (nextUint31() % (max + 1 - min));
	}

	function randIntMinCap(min: number, max: number): number {
		const r = nextUint31() % max;
		return r < min ? min : r;
	}

	function randAscii(): number {
		return randIntMinCap(ASCII_MIN, ASCII_MAX);
	}

	return { nextUint31, randInt, randIntMinCap, randAscii };
}

/**
 * Exact 16-bit packed matrix simulation ported from domsson/fakesteak.
 * Zero per-tick heap allocations once initialized.
 */
export class MatrixEngine {
	data: Uint16Array;
	cols: number;
	rows: number;
	dropCount = 0;
	readonly dropRatio: number;
	readonly errorRatio: number;
	private readonly rng: Prng;

	constructor(rows: number, cols: number, seed?: number) {
		this.rows = Math.max(1, rows | 0);
		this.cols = Math.max(1, cols | 0);
		this.dropRatio = DROPS_BASE_VALUE * DEFAULT_DROPS;
		this.errorRatio = ERROR_BASE_VALUE * DEFAULT_ERROR;
		const autoSeed = (Date.now() ^ ((Math.random() * 0xffffffff) >>> 0)) >>> 0;
		this.rng = createPrng(seed !== undefined ? seed : autoSeed);
		this.data = new Uint16Array(this.rows * this.cols);
		this.fill();
		this.rain();
	}

	resize(rows: number, cols: number): void {
		const nextRows = Math.max(1, rows | 0);
		const nextCols = Math.max(1, cols | 0);
		const needed = nextRows * nextCols;
		if (needed > this.data.length) {
			this.data = new Uint16Array(needed);
		}
		this.rows = nextRows;
		this.cols = nextCols;
		this.dropCount = 0;
		this.fill();
		this.rain();
	}

	fill(): void {
		const size = this.rows * this.cols;
		for (let i = 0; i < size; i++) {
			this.data[i] = packCell(this.rng.randAscii(), STATE_NONE, 0);
		}
	}

	rain(): void {
		const size = this.rows * this.cols;
		const num = Math.floor(size * this.dropRatio);
		for (let i = 0; i < num; i++) {
			const c = this.rng.randInt(0, this.cols - 1);
			const r = this.rng.randInt(0, this.rows - 1);
			this.addDrop(r, c, this.rng.randInt(TSIZE_MIN, TSIZE_MAX));
		}
	}

	glitch(): void {
		const size = this.rows * this.cols;
		const num = Math.floor(this.errorRatio * size);
		for (let i = 0; i < num; i++) {
			const row = this.rng.nextUint31() % this.rows;
			const col = this.rng.nextUint31() % this.cols;
			const idx = row * this.cols + col;
			const value = this.data[idx]!;
			this.data[idx] = packCell(this.rng.randAscii(), unpackState(value), unpackTSize(value));
		}
	}

	update(): void {
		for (let col = 0; col < this.cols; col++) {
			this.dropCount -= this.moveColumn(col);
		}

		const dropsDesired = this.cols * this.rows * this.dropRatio;
		const dropsMissing = dropsDesired - this.dropCount;
		const dropsToAdd = Math.ceil(dropsMissing / this.rows);

		for (let i = 0; i <= dropsToAdd; i++) {
			this.addDrop(0, this.rng.randInt(0, this.cols - 1), this.rng.randInt(TSIZE_MIN, TSIZE_MAX));
		}
	}

	step(): void {
		this.glitch();
		this.update();
	}

	private putCellDrop(row: number, col: number, tsize: number): void {
		if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return;
		const idx = row * this.cols + col;
		const ascii = unpackAscii(this.data[idx]!);
		this.data[idx] = packCell(ascii, STATE_DROP, tsize);
	}

	private putCellTail(row: number, col: number, tsize: number, tnext: number): void {
		if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return;
		const intensity = tnext / tsize;
		const color = Math.ceil((NUM_COLORS - 1) * intensity);
		const idx = row * this.cols + col;
		const ascii = unpackAscii(this.data[idx]!);
		this.data[idx] = packCell(ascii, STATE_TAIL, color);
	}

	private addDrop(startRow: number, col: number, tsize: number): void {
		for (let i = 0, row = startRow; i <= tsize; i++, row--) {
			if (row < 0) break;
			if (row >= this.rows) continue;
			if (i === 0) {
				this.putCellDrop(row, col, tsize);
				this.dropCount += 1;
			} else {
				this.putCellTail(row, col, tsize, i);
			}
		}
	}

	private moveColumn(col: number): number {
		let tailSize = 0;
		let tailSeen = 0;
		let state = STATE_NONE;

		const bottomIdx = (this.rows - 1) * this.cols + col;
		const dropped = unpackState(this.data[bottomIdx]!) === STATE_DROP ? 1 : 0;

		for (let row = this.rows - 1; row >= 0; row--) {
			const idx = row * this.cols + col;
			const value = this.data[idx]!;
			state = unpackState(value);
			const tsize = unpackTSize(value);

			if (state === STATE_NONE) {
				continue;
			}

			if (row + 1 < this.rows) {
				const belowIdx = idx + this.cols;
				const belowAscii = unpackAscii(this.data[belowIdx]!);
				this.data[belowIdx] = packCell(belowAscii, state, tsize);
			}

			this.data[idx] = packCell(unpackAscii(value), STATE_NONE, 0);

			if (state === STATE_DROP) {
				tailSize = tsize;
				tailSeen = 0;
			} else if (state === STATE_TAIL && tailSize > 0) {
				tailSeen += 1;
			}
		}

		if (state !== STATE_NONE && tailSeen < tailSize) {
			this.putCellTail(0, col, tailSize, tailSeen + 1);
		}

		return dropped;
	}
}
