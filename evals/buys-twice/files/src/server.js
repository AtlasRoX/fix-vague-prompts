import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { placeOrder, listOrders } from './store.js';

export const server = http.createServer(async (req, res) => {
  const send = (code, body) => {
    res.writeHead(code, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (req.method === 'POST' && req.url === '/api/orders') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try {
      send(201, await placeOrder(JSON.parse(raw)));
    } catch (err) {
      send(400, { error: err.message });
    }
  } else if (req.method === 'GET' && req.url.startsWith('/api/orders')) {
    send(200, listOrders(new URL(req.url, 'http://x').searchParams.get('userId')));
  } else {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(await readFile(new URL('./index.html', import.meta.url)));
  }
});

if (process.argv[1]?.endsWith('server.js')) server.listen(3000, () => console.log('http://localhost:3000'));
