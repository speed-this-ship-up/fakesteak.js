import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const distDir = path.join(root, 'dist');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

await esbuild.build({
	entryPoints: [path.join(root, 'src/index.ts')],
	outfile: path.join(distDir, 'fakesteak.js'),
	bundle: true,
	format: 'esm',
	platform: 'browser',
	target: ['es2022'],
	minify: true,
	sourcemap: true
});

await esbuild.build({
	entryPoints: [path.join(root, 'src/browser.ts')],
	outfile: path.join(distDir, 'fakesteak.iife.js'),
	bundle: true,
	format: 'iife',
	platform: 'browser',
	target: ['es2022'],
	minify: true,
	sourcemap: true
});

const tscBin = path.join(root, 'node_modules/.bin/tsc');
execFileSync(tscBin, ['--emitDeclarationOnly', '--declaration', '--outDir', distDir], {
	cwd: root,
	stdio: 'inherit'
});

for (const file of ['fakesteak.js', 'fakesteak.iife.js']) {
	const raw = fs.readFileSync(path.join(distDir, file));
	const gz = gzipSync(raw, { level: 9 });
	console.log(`${file}: ${raw.byteLength} B raw (${gz.byteLength} B gzip)`);
}
