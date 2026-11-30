import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT || 4174);

const MIME = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'application/javascript; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
	'.css': 'text/css; charset=utf-8'
};

const server = http.createServer((req, res) => {
	const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
	const target =
		urlPath === '/'
			? path.join(root, 'demo/index.html')
			: path.join(root, urlPath.replace(/^\/+/, ''));

	if (!target.startsWith(root) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
		res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
		res.end('Not found');
		return;
	}

	const ext = path.extname(target);
	res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
	fs.createReadStream(target).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
	console.log(`fakesteak demo running at http://127.0.0.1:${port}/`);
});
