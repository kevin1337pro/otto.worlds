import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';

async function serveApi(server, loadWorker) {
  const { getPlatformProxy } = await import('wrangler');
  const platform = await getPlatformProxy({
    configPath: 'scripts/wrangler.local.json',
    persist: { path: resolve('scripts/.wrangler/state/v3') },
    remoteBindings: false,
  });
  server.httpServer?.once('close', () => void platform.dispose());
  server.middlewares.use(async (req, res, next) => {
    try {
      const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
      if (url.pathname !== '/api' && !url.pathname.startsWith('/api/')) return next();
      const worker = await loadWorker();
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const headers = new Headers(req.headers);
      headers.delete('oai-authenticated-user-id');
      if (['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
        headers.set('oai-authenticated-user-id', 'local-preview-shopper');
      }
      const request = new Request(url, {
        method: req.method,
        headers,
        ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }),
      });
      const response = await worker.default.fetch(request, platform.env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      next(error);
    }
  });
}

export default defineConfig({
  build: {
    outDir: 'dist/client',
    rollupOptions: { input: ['index.html', 'meine-bestellungen/index.html'] },
  },
  plugins: [{
    name: 'local-checkout-worker',
    configureServer(server) {
      return serveApi(server, () => server.ssrLoadModule('/worker/index.ts'));
    },
    configurePreviewServer(server) {
      return serveApi(server, () => import(pathToFileURL(resolve('dist/server/index.js')).href));
    },
  }],
});
