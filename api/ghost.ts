import { createApp } from '../backend/src/app.js';

const app = createApp();

export default function handler(req: Parameters<typeof app>[0], res: Parameters<typeof app>[1]) {
  const url = new URL(req.url ?? '/', 'https://deployment.invalid');
  const route = url.searchParams.get('vercelRoute');
  if (route && url.pathname === '/api/ghost') {
    url.pathname = '/api/' + route;
  }
  url.searchParams.delete('vercelRoute');
  req.url = url.pathname + url.search;
  return app(req, res);
}
