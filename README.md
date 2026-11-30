# fakesteak.js

A lightweight, zero-dependency TypeScript browser screensaver implementing the Matrix digital rain effect, built on the algorithm and visual aesthetic of [`domsson/fakesteak`](https://github.com/domsson/fakesteak).

Designed to sit silently until the visitor goes idle, allocate zero GPU/canvas/DOM resources before activation, and render smoothly across desktops, tablets, and mobile phones (`~8.6 KB` gzipped).

---

## Usage

### jsDelivr CDN (via GitHub, No npm Account Required)

`dist/` is committed to [`speed-this-ship-up/fakesteak.js`](https://github.com/speed-this-ship-up/fakesteak.js) so every tagged GitHub release (`v1.0.0`) is served directly by **jsDelivr**:

**Option 1 — One-line `<script>` tag (`data-timeout` in seconds):**

```html
<script defer src="https://cdn.jsdelivr.net/gh/speed-this-ship-up/fakesteak.js@v1.0.0/dist/fakesteak.iife.js" data-timeout="30"></script>
```

**Option 2 — Manual `fakesteak(timeoutSeconds)` call (returns a `destroy()` function):**

```html
<script src="https://cdn.jsdelivr.net/gh/speed-this-ship-up/fakesteak.js@v1.0.0/dist/fakesteak.iife.js"></script>
<script>
  const destroy = fakesteak(30);
</script>
```

**Option 3 — Native browser ES module (`<script type="module">`):**

```html
<script type="module">
  import initFakesteak from 'https://cdn.jsdelivr.net/gh/speed-this-ship-up/fakesteak.js@v1.0.0/dist/fakesteak.js';
  initFakesteak(30);
</script>
```

> Always pin a git tag or commit hash (`@v1.0.0` or `@<sha>`) in production rather than `@main`, since jsDelivr caches `@main` aggressively and treats tags/commits as immutable.

### Bundler (`pnpm` via GitHub)

Install directly from GitHub:

```bash
pnpm add github:speed-this-ship-up/fakesteak.js#v1.0.0
```

`initFakesteak` takes a single parameter — the inactivity timeout in seconds — and returns a cleanup function:

```ts
import initFakesteak from 'fakesteak';

// Activate the fullscreen screensaver after 30 seconds without user input.
const destroy = initFakesteak(30);

// Optional: remove listeners, timers, and any active overlay.
// destroy();
```

### Self-Hosted (`dist/fakesteak.iife.js`)

Copy `dist/fakesteak.iife.js` to your static directory and load it from the same origin:

```html
<script defer src="/fakesteak.iife.js" data-timeout="30"></script>
```

---

## Features & Behavior

- **Single-parameter initialization:** `initFakesteak(timeoutSeconds)` validates a positive finite number of seconds and starts passive idle monitoring (`pointermove`, `mousemove`, `pointerdown`, `mousedown`, `keydown`, `wheel`, `touchstart`, `touchmove`, `scroll`).
- **Zero idle overhead:** No `<canvas>`, WebGPU/WebGL context, `requestAnimationFrame` loop, or DOM overlay is created until `timeoutSeconds` elapses. All resources are disposed immediately on wake.
- **Mobile & desktop ergonomics:**
  - Caps `devicePixelRatio` at `2` to prevent excessive fill-rate on `3×`/`4×` mobile displays.
  - Suppresses the trailing synthetic `click` when waking via tap/touch (`350 ms` window) so tapping to wake never accidentally triggers links underneath.
  - Ignores sub-threshold pointer jitter (`< 6 px`) and a short `180 ms` mount-settle window so optical mouse micro-movements do not dismiss the screensaver immediately.
  - Pauses timers and rendering automatically when the tab is hidden (`document.visibilityState === 'hidden'`).
  - Respects `prefers-reduced-motion: reduce` by rendering a static frame instead of continuous motion.

---

## Rendering Pipeline

Upon activation, `fakesteak.js` selects the fastest hardware-capable backend and automatically falls back if a context is unavailable, software-emulated, or lost mid-session:

1. **WebGPU** (`src/renderers/webgpu.ts`) — Hardware adapters only (`isFallbackAdapter` / software drivers such as SwiftShader or llvmpipe are skipped). Renders a single fullscreen triangle (`draw(3)`) reading a packed `u32` storage buffer and a pre-rendered `16×6` ASCII glyph atlas.
2. **WebGL2 → WebGL1** (`src/renderers/webgl.ts`) — Requested with `failIfMajorPerformanceCaveat: true`. Packs cell state into an `RGBA8` texture (`R = ascii`, `G = state`, `B = palette index`) and redraws only on simulation ticks (`10 Hz`) with `preserveDrawingBuffer: true`, avoiding redundant 60–120 Hz full-screen shader passes.
3. **Canvas 2D** (`src/renderers/canvas2d.ts`) — Pre-bakes a 6-color sprite sheet of all printable ASCII glyphs (`32..126`) once at init and performs dirty-cell diffing each tick, blitting only changed cells via `drawImage()` with zero `fillText()` calls in the render loop.
4. **CSS Compositor Fallback** (`src/renderers/css.ts`) — Used when `<canvas>` contexts are completely unavailable or blocked. Generates static pre-colored glyph columns once and animates strictly `transform: translate3d(...)` keyframes (`contain: layout style paint`), keeping all animation on the GPU compositor thread with zero JS ticks, layout, or repaints per frame.

---

## Fidelity to `domsson/fakesteak`

`src/matrix.ts` ports the core design of `src/fakesteak.c`:

- **16-bit packed cell state** in a reusable `Uint16Array`:
  - bits `0..7`: ASCII code (`32..126`, space-biased matching `rand_int_mincap(32, 126)`)
  - bits `8..9`: cell state (`0 = NONE`, `1 = DROP`, `2 = TAIL`)
  - bits `10..15`: tail length (`8..63` on drops) or color stop (`1..5` on tails)
- **Simulation cadence:** `10 Hz` step (`100 ms`), `0.01` drop ratio, `0.02` per-tick glitch ratio, zero per-tick heap allocations.
- **Exact xterm-256 palette** mapped to sRGB hex: `#000000` background (`0`), `#ffffff` drop head (`231`), and `#00ff87` → `#00d75f` → `#00af5f` → `#00875f` → `#444444` tail gradient (`48, 41, 35, 29, 238`).

---

## Development & Commands (`pnpm` + `Makefile`)

Requires Node `>= 22.17` and `pnpm >= 10`.

```bash
make install       # Install dependencies with pnpm
make check         # Type-check TypeScript sources (tsc --noEmit)
make build         # Build ESM (dist/fakesteak.js), IIFE (dist/fakesteak.iife.js), and .d.ts types
make test          # Run unit tests via vitest
make test-browser  # Run headless Chromium E2E tests (WebGL2, WebGL1, Canvas 2D, CSS, mobile touch)
make test-all      # Run check, unit tests, build, and browser E2E suite
make demo          # Serve interactive demo at http://127.0.0.1:4174
make clean         # Remove dist/
```

When publishing a new release for jsDelivr, rebuild `dist/`, commit, and push a version tag:

```bash
make test-all
git add -A
git commit -m "Release v1.0.0"
git tag v1.0.0
git push origin main --tags
```

---

## Project Structure

```text
src/
  index.ts            Public ESM entry: initFakesteak(timeoutSeconds)
  browser.ts          IIFE entry exposing window.fakesteak & data-timeout auto-boot
  idle.ts             Passive inactivity detector, wake handling, ghost-click guard
  matrix.ts           16-bit packed Uint16Array Matrix rain simulation
  palette.ts          xterm-256 color mapping and DPR-capped grid layout
  atlas.ts            Pre-rendered alpha (GPU) and 6-band colored (2D) glyph atlases
  types.ts            Shared GridLayout & Renderer interfaces
  renderers/
    index.ts          Hardware-checked renderer cascade
    webgpu.ts         WebGPU fullscreen-triangle WGSL renderer
    webgl.ts          Shared WebGL2 / WebGL1 GLSL renderer
    canvas2d.ts       Dirty-cell sprite-blitting Canvas 2D renderer
    css.ts            Compositor-only transform: translate3d CSS fallback
test/
  matrix.test.ts      Simulation, bit-packing, and grid layout unit tests
  idle.test.ts        Idle timer, jitter filter, and ghost-click unit tests
  renderer.test.ts    Cascade ordering and WebGPU pipeline unit tests
  browser.e2e.mjs     Headless Chromium E2E verification across renderers and mobile
```

---

## Acknowledgements & Credits

Huge thanks to **[domsson](https://github.com/domsson)** for creating the original **[domsson/fakesteak](https://github.com/domsson/fakesteak)** in C and releasing it into the public domain under **CC0 1.0 Universal**.

This TypeScript port preserves the original 16-bit cell encoding, tail decay math, glitch behavior, space-biased ASCII distribution, and xterm-256 palette from `fakesteak` while adapting rendering for modern browser GPU pipelines and zero-jank idle screensaver usage.

## License

[CC0 1.0 Universal](LICENSE) (Public Domain), following the original [`domsson/fakesteak`](https://github.com/domsson/fakesteak/blob/master/LICENSE).
