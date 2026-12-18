import { defineConfig, loadEnv, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

type ApiModule = { POST: (request: Request) => Promise<Response> };

function attachLocalApi(server: ViteDevServer, path: string, loadModule: () => Promise<ApiModule>) {
  server.middlewares.use(path, async (req, res, next) => {
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed.' }));
      return;
    }

    try {
      const headers = new Headers();
      if (typeof req.headers.authorization === 'string') headers.set('Authorization', req.headers.authorization);
      if (typeof req.headers['content-type'] === 'string') headers.set('Content-Type', req.headers['content-type']);

      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const body = Buffer.concat(chunks).toString('utf8');
      if (Buffer.byteLength(body) > 16_384) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Request is too large.' }));
        return;
      }

      const request = new Request(new URL(req.url ?? '/', 'http://localhost'), {
        method: 'POST', headers, ...(body ? { body } : {}),
      });
      const { POST } = await loadModule();
      const response = await POST(request);
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(await response.text());
    } catch (error) {
      next(error instanceof Error ? error : new Error('Failed to run the local API route.'));
    }
  });
}

function localAiInsightsApi() {
  return {
    name: 'local-ai-insights-api',
    apply: 'serve' as const,
    configureServer(server: ViteDevServer) {
      attachLocalApi(server, '/api/ai-insights', () => import('./api/ai-insights.ts'));
      attachLocalApi(server, '/api/improve-feedback', () => import('./api/improve-feedback.ts'));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of ['VITE_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GEMINI_API_KEY', 'GEMINI_MODEL']) {
    if (!process.env[key] && env[key]) process.env[key] = env[key];
  }

  return {
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins: [react(), tailwind(), localAiInsightsApi()],
  };
});
