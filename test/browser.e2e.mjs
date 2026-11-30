import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');

function findChrome() {
	const candidates = [
		process.env.CHROME_BIN,
		'/home/v/.gemini/antigravity-cli/plugin_data/smm/tmp/chrome/chrome',
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
		'/usr/bin/chromium-browser'
	].filter(Boolean);
	for (const p of candidates) {
		if (fs.existsSync(p)) return p;
	}
	throw new Error('No Chrome/Chromium binary found (set CHROME_BIN to override)');
}

function startStaticServer() {
	const MIME = {
		'.js': 'application/javascript; charset=utf-8',
		'.html': 'text/html; charset=utf-8',
		'.map': 'application/json; charset=utf-8'
	};
	return new Promise((resolve, reject) => {
		const server = http.createServer((req, res) => {
			const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
			if (urlPath === '/iife.html') {
				res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
				res.end(`<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#111;color:#fff;min-height:100vh">
<button id="under" type="button">Target underneath</button>
<script>window.__clicks = 0; document.getElementById('under').addEventListener('click', () => { window.__clicks++; });</script>
<script src="/dist/fakesteak.iife.js" data-timeout="0.25"></script>
</body></html>`);
				return;
			}
			if (urlPath === '/esm.html') {
				res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
				res.end(`<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#111;color:#fff;min-height:100vh">
<script type="module">
  import initFakesteak from '/dist/fakesteak.js';
  window.__destroyFakesteak = initFakesteak(0.2);
</script>
</body></html>`);
				return;
			}
			const filePath = path.join(root, urlPath.replace(/^\/+/, ''));
			if (!filePath.startsWith(distDir) || !fs.existsSync(filePath)) {
				res.writeHead(404);
				res.end('Not found');
				return;
			}
			res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
			fs.createReadStream(filePath).pipe(res);
		});
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const addr = server.address();
			resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
		});
	});
}

function startChrome(chromeBin) {
	return new Promise((resolve, reject) => {
		const proc = spawn(
			chromeBin,
			[
				'--headless=new',
				'--no-sandbox',
				'--disable-gpu-sandbox',
				'--enable-unsafe-swiftshader',
				'--hide-scrollbars',
				'--remote-debugging-port=0',
				'about:blank'
			],
			{ stdio: ['ignore', 'pipe', 'pipe'] }
		);
		let stderr = '';
		proc.stderr.on('data', (chunk) => {
			stderr += chunk.toString();
			const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
			if (m) resolve({ proc, wsUrl: m[1] });
		});
		proc.on('exit', (code) => reject(new Error(`Chrome exited ${code}: ${stderr}`)));
	});
}

class CDP {
	constructor(ws) {
		this.ws = ws;
		this.nextId = 0;
		this.pending = new Map();
		this.errors = [];
		ws.addEventListener('message', (ev) => {
			const msg = JSON.parse(ev.data);
			if (msg.id) {
				const p = this.pending.get(msg.id);
				if (p) {
					this.pending.delete(msg.id);
					if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
					else p.resolve(msg.result);
				}
			} else if (
				msg.method === 'Runtime.exceptionThrown' ||
				(msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error')
			) {
				this.errors.push(msg);
			}
		});
	}
	send(method, params = {}, sessionId = undefined) {
		const id = ++this.nextId;
		const payload = { id, method, params };
		if (sessionId) payload.sessionId = sessionId;
		return new Promise((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
			this.ws.send(JSON.stringify(payload));
		});
	}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chromeBin = findChrome();
const { server, baseUrl } = await startStaticServer();
const { proc: chromeProc, wsUrl } = await startChrome(chromeBin);

const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => {
	ws.addEventListener('open', res, { once: true });
	ws.addEventListener('error', rej, { once: true });
});
const cdp = new CDP(ws);

async function openTab(url, width, height, mobile = false, dpr = 1, initScript = null) {
	const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
	const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
	const call = (m, p = {}) => cdp.send(m, p, sessionId);
	await call('Page.enable');
	await call('Runtime.enable');
	if (initScript) {
		await call('Page.addScriptToEvaluateOnNewDocument', { source: initScript });
	}
	await call('Emulation.setDeviceMetricsOverride', {
		width,
		height,
		deviceScaleFactor: dpr,
		mobile
	});
	await call('Page.navigate', { url });
	const evalJson = async (expr) => {
		const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
		if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
		return r.result.value;
	};
	return { targetId, call, evalJson };
}

try {
	// 1. Desktop auto-init IIFE test + idle + wake + re-arm + resize + visible pixel check
	{
		const { targetId, call, evalJson } = await openTab(`${baseUrl}/iife.html`, 1280, 800, false, 1);
		await sleep(100);
		assert.equal(await evalJson(`Boolean(document.querySelector('[data-fakesteak="active"]'))`), false);

		await sleep(350);
		const info = await evalJson(`(() => {
			const el = document.querySelector('[data-fakesteak="active"]');
			if (!el) return null;
			const c = el.querySelector('canvas');
			let nonBlack = 0;
			if (c && (el.dataset.renderer === 'webgl2' || el.dataset.renderer === 'webgl')) {
				const gl = c.getContext(el.dataset.renderer);
				const buf = new Uint8Array(c.width * c.height * 4);
				gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, buf);
				for (let i = 0; i < buf.length; i += 32) {
					if (buf[i] > 10 || buf[i + 1] > 10 || buf[i + 2] > 10) nonBlack++;
				}
			}
			return { renderer: el.dataset.renderer, hasCanvas: Boolean(c), nonBlack };
		})()`);
		assert.ok(info, 'Screensaver should activate after timeoutSeconds');
		if (info.renderer === 'webgl2' || info.renderer === 'webgl') {
			assert.ok(info.nonBlack > 30, `Expected visible WebGL rain pixels, got ${info.nonBlack}`);
		}
		console.log(`[e2e] Desktop auto-selected renderer: ${info.renderer} (nonBlack samples=${info.nonBlack})`);

		if (process.env.SAVE_SCREENSHOT) {
			const { data } = await call('Page.captureScreenshot', { format: 'png' });
			fs.writeFileSync(process.env.SAVE_SCREENSHOT, Buffer.from(data, 'base64'));
		}

		// Resize while active
		await call('Emulation.setDeviceMetricsOverride', { width: 900, height: 600, deviceScaleFactor: 1, mobile: false });
		await sleep(150);
		assert.equal(await evalJson(`Boolean(document.querySelector('[data-fakesteak="active"]'))`), true);

		// Wake via Escape keydown
		await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
		await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
		await sleep(50);
		assert.equal(await evalJson(`Boolean(document.querySelector('[data-fakesteak="active"]'))`), false);

		// Re-arms after another 250ms idle
		await sleep(350);
		assert.equal(await evalJson(`Boolean(document.querySelector('[data-fakesteak="active"]'))`), true);
		await cdp.send('Target.closeTarget', { targetId });
	}

	// 2. WebGL1 fallback explicitly tested by disabling WebGPU + WebGL2
	{
		const { targetId, evalJson } = await openTab(
			`${baseUrl}/esm.html`,
			1024,
			640,
			false,
			1,
			`
			Object.defineProperty(navigator, 'gpu', { get: () => undefined });
			const orig = HTMLCanvasElement.prototype.getContext;
			HTMLCanvasElement.prototype.getContext = function(type, opts) {
				if (type === 'webgl2') return null;
				return orig.call(this, type, opts);
			};
			`
		);
		await sleep(400);
		const gl1 = await evalJson(`(() => {
			const el = document.querySelector('[data-fakesteak="active"]');
			const c = el?.querySelector('canvas');
			if (!c) return null;
			const gl = c.getContext('webgl');
			if (!gl) return { renderer: el.dataset.renderer, nonBlack: 0 };
			const buf = new Uint8Array(c.width * c.height * 4);
			gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, buf);
			let nonBlack = 0;
			for (let i = 0; i < buf.length; i += 32) {
				if (buf[i] > 10 || buf[i + 1] > 10 || buf[i + 2] > 10) nonBlack++;
			}
			return { renderer: el.dataset.renderer, nonBlack };
		})()`);
		assert.equal(gl1?.renderer, 'webgl');
		assert.ok(gl1.nonBlack > 30, `Expected visible WebGL1 rain pixels, got ${gl1?.nonBlack}`);
		console.log(`[e2e] WebGL1 fallback verified (nonBlack samples=${gl1.nonBlack})`);
		await cdp.send('Target.closeTarget', { targetId });
	}

	// 3. Mobile touch + DPR 3 + tap wake & ghost-click suppression
	{
		const { targetId, call, evalJson } = await openTab(`${baseUrl}/iife.html`, 390, 844, true, 3);
		await sleep(400);
		const active = await evalJson(`(() => {
			const el = document.querySelector('[data-fakesteak="active"]');
			const c = el?.querySelector('canvas');
			return {
				active: Boolean(el),
				renderer: el?.dataset.renderer,
				canvasW: c?.width ?? null,
				canvasH: c?.height ?? null
			};
		})()`);
		assert.equal(active.active, true);
		if (active.canvasW !== null) {
			assert.equal(active.canvasW, 780);
			assert.equal(active.canvasH, 1688);
		}

		// Tap screen over underlying button: must dismiss screensaver WITHOUT triggering click handler
		await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 50, y: 20, button: 'left', clickCount: 1 });
		await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 50, y: 20, button: 'left', clickCount: 1 });
		await sleep(50);
		assert.equal(await evalJson(`Boolean(document.querySelector('[data-fakesteak="active"]'))`), false);
		assert.equal(await evalJson(`window.__clicks`), 0);
		console.log(`[e2e] Mobile 390x844 DPR3 passed (renderer=${active.renderer}, canvas=${active.canvasW}x${active.canvasH})`);
		await cdp.send('Target.closeTarget', { targetId });
	}

	// 4. Canvas 2D fallback explicitly tested in real Chromium
	{
		const { targetId, call, evalJson } = await openTab(
			`${baseUrl}/esm.html`,
			1024,
			640,
			false,
			1,
			`
			Object.defineProperty(navigator, 'gpu', { get: () => undefined });
			const orig = HTMLCanvasElement.prototype.getContext;
			HTMLCanvasElement.prototype.getContext = function(type, opts) {
				if (type === 'webgl2' || type === 'webgl') return null;
				return orig.call(this, type, opts);
			};
			`
		);
		await sleep(450);
		const c2d = await evalJson(`(() => {
			const el = document.querySelector('[data-fakesteak="active"]');
			const canvas = el?.querySelector('canvas');
			if (!canvas) return null;
			const ctx = canvas.getContext('2d');
			const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
			let nonBlack = 0;
			for (let i = 0; i < px.length; i += 16) {
				if (px[i] > 10 || px[i + 1] > 10 || px[i + 2] > 10) nonBlack++;
			}
			return { renderer: el.dataset.renderer, nonBlack };
		})()`);
		assert.equal(c2d?.renderer, 'canvas2d');
		assert.ok(c2d.nonBlack > 20, `Expected visible matrix glyphs on canvas2d, saw ${c2d?.nonBlack}`);
		if (process.env.SAVE_CSS_SCREENSHOT) {
			const { data } = await call('Page.captureScreenshot', { format: 'png' });
			fs.writeFileSync(process.env.SAVE_CSS_SCREENSHOT.replace('css', 'canvas2d'), Buffer.from(data, 'base64'));
		}
		console.log(`[e2e] Canvas 2D fallback verified (nonBlack samples=${c2d.nonBlack})`);
		await cdp.send('Target.closeTarget', { targetId });
	}

	// 5. CSS compositor fallback explicitly tested in real Chromium
	{
		const { targetId, call, evalJson } = await openTab(
			`${baseUrl}/esm.html`,
			800,
			600,
			false,
			1,
			`
			Object.defineProperty(navigator, 'gpu', { get: () => undefined });
			HTMLCanvasElement.prototype.getContext = function() { return null; };
			`
		);
		await sleep(400);
		const cssInfo = await evalJson(`(() => {
			const el = document.querySelector('[data-fakesteak="active"]');
			const cols = document.querySelectorAll('.fs-css-col');
			const firstStyle = cols[0] ? getComputedStyle(cols[0]) : null;
			return {
				renderer: el?.dataset.renderer,
				colCount: cols.length,
				animationName: firstStyle?.animationName,
				hasText: Boolean(cols[0]?.textContent?.trim())
			};
		})()`);
		assert.equal(cssInfo.renderer, 'css');
		assert.ok(cssInfo.colCount >= 14);
		assert.equal(cssInfo.animationName, 'fs-css-fall');
		assert.equal(cssInfo.hasText, true);
		if (process.env.SAVE_CSS_SCREENSHOT) {
			const { data } = await call('Page.captureScreenshot', { format: 'png' });
			fs.writeFileSync(process.env.SAVE_CSS_SCREENSHOT, Buffer.from(data, 'base64'));
		}
		console.log(`[e2e] CSS compositor fallback verified (cols=${cssInfo.colCount}, anim=${cssInfo.animationName})`);
		await cdp.send('Target.closeTarget', { targetId });
	}

	assert.equal(cdp.errors.length, 0, `Unexpected browser errors: ${JSON.stringify(cdp.errors)}`);
	console.log('[e2e] All browser E2E checks passed cleanly with 0 console/runtime errors.');
} finally {
	ws.close();
	chromeProc.kill('SIGTERM');
	server.close();
}
