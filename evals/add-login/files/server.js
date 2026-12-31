import http from 'node:http';
import { readFile } from 'node:fs/promises';

const notes = [];
let nextId = 1;

export const server = http.createServer(async (req, res) => {
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const id = Number(req.url.split('/')[3]);
  if (req.url === '/api/notes' && req.method === 'GET') return send(200, notes);
  if (req.url === '/api/notes' && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const note = { id: nextId++, text: JSON.parse(raw).text };
    notes.push(note);
    return send(201, note);
  }
  if (req.url.startsWith('/api/notes/') && req.method === 'DELETE') {
    const i = notes.findIndex((n) => n.id === id);
    if (i >= 0) notes.splice(i, 1);
    return send(200, { ok: true });
  }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(await readFile(new URL('./index.html', import.meta.url)));
});

if (process.argv[1]?.endsWith('server.js')) server.listen(3000, () => console.log('http://localhost:3000'));
