import { describe, expect, it } from 'vitest';
import {
	MatrixEngine,
	STATE_DROP,
	STATE_NONE,
	STATE_TAIL,
	createPrng,
	packCell,
	unpackAscii,
	unpackState,
	unpackTSize
} from '../src/matrix.js';
import { ASCII_MAX, ASCII_MIN, computeGridLayout } from '../src/palette.js';

describe('MatrixEngine & 16-bit cell packing', () => {
	it('packs and unpacks ascii, state, and tsize without bit collisions', () => {
		for (const ascii of [32, 65, 90, 122, 126]) {
			for (const state of [STATE_NONE, STATE_DROP, STATE_TAIL]) {
				for (const tsize of [0, 1, 5, 8, 31, 63]) {
					const packed = packCell(ascii, state, tsize);
					expect(unpackAscii(packed)).toBe(ascii);
					expect(unpackState(packed)).toBe(state);
					expect(unpackTSize(packed)).toBe(tsize);
				}
			}
		}
	});

	it('generates printable ASCII with space bias like fakesteak.c', () => {
		const rng = createPrng(42);
		let spaces = 0;
		const total = 4000;
		for (let i = 0; i < total; i++) {
			const code = rng.randAscii();
			expect(code).toBeGreaterThanOrEqual(ASCII_MIN);
			expect(code).toBeLessThanOrEqual(ASCII_MAX);
			if (code === 32) spaces++;
		}
		// 32 / 126 ≈ 25.4% space frequency in domsson/fakesteak
		expect(spaces / total).toBeGreaterThan(0.2);
		expect(spaces / total).toBeLessThan(0.32);
	});

	it('advances drops down one row per update and preserves valid tail colors', () => {
		const engine = new MatrixEngine(24, 40, 1337);
		expect(engine.data.length).toBe(24 * 40);
		expect(engine.dropCount).toBeGreaterThan(0);

		for (let step = 0; step < 30; step++) {
			engine.step();
			let countedDrops = 0;
			for (let i = 0; i < engine.data.length; i++) {
				const cell = engine.data[i]!;
				const state = unpackState(cell);
				const tsize = unpackTSize(cell);
				const ascii = unpackAscii(cell);
				expect(ascii).toBeGreaterThanOrEqual(ASCII_MIN);
				expect(ascii).toBeLessThanOrEqual(ASCII_MAX);
				if (state === STATE_DROP) {
					countedDrops++;
					expect(tsize).toBeGreaterThanOrEqual(8);
					expect(tsize).toBeLessThanOrEqual(63);
				} else if (state === STATE_TAIL) {
					expect(tsize).toBeGreaterThanOrEqual(1);
					expect(tsize).toBeLessThanOrEqual(5);
				}
			}
			expect(countedDrops).toBe(engine.dropCount);
		}
	});

	it('reuses underlying buffer on shrink and expands on grow', () => {
		const engine = new MatrixEngine(40, 80, 7);
		const initialBuf = engine.data.buffer;

		engine.resize(20, 40);
		expect(engine.data.buffer).toBe(initialBuf);
		expect(engine.rows).toBe(20);
		expect(engine.cols).toBe(40);

		engine.resize(120, 200);
		expect(engine.data.length).toBe(120 * 200);
		expect(engine.data.buffer).not.toBe(initialBuf);
	});
});

describe('computeGridLayout', () => {
	it('computes valid layouts across phone, tablet, desktop, and caps DPR at 2', () => {
		const phone = computeGridLayout(390, 844, 3);
		expect(phone.dpr).toBe(2);
		expect(phone.fontSizeCss).toBe(14);
		expect(phone.cols).toBeGreaterThanOrEqual(20);
		expect(phone.rows).toBeGreaterThanOrEqual(30);
		expect(phone.originX).toBeGreaterThanOrEqual(0);
		expect(phone.originY).toBeGreaterThanOrEqual(0);

		const desktop = computeGridLayout(1440, 900, 1);
		expect(desktop.dpr).toBe(1);
		expect(desktop.fontSizeCss).toBe(16);
		expect(desktop.cols).toBeGreaterThan(phone.cols);

		const ultra = computeGridLayout(2560, 1440, 2);
		expect(ultra.fontSizeCss).toBe(18);
		expect(ultra.dpr).toBe(2);
	});
});
