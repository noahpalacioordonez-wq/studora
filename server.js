const http = require('http');
const fs = require('fs');
const KEY = process.env.GROQ_KEY || '';

http.createServer(async (req, res) => {
  if (req.url === '/api/ai' && req.method === 'POST') {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', async () => {
      try {
        const data = JSON.parse(b), m = [];
        const sys = data.system || 'Eres Studora AI, un tutor experto y cercano en español para estudiantes en España. Responde claro y bien estructurado.';
        m.push({ role: 'system', content: sys });
        if (Array.isArray(data.messages)) {
          data.messages.forEach(x => m.push({ role: x.role === 'ai' || x.role === 'assistant' ? 'assistant' : 'user', content: x.content || x.text || '' }));
        } else {
          const txt = typeof data.prompt === 'string' ? data.prompt : JSON.stringify(data.prompt);
          m.push({ role: 'user', content: data.image ? [{ type: 'text', text: txt || 'Analiza esta imagen' }, { type: 'image_url', image_url: { url: data.image } }] : txt });
        }
        const url = ['https:/', 'https://groq.com', 'openai', 'v1', 'chat', 'completions'].join('/');
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY },
          body: JSON.stringify({ model: data.image ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b', messages: m })
        });
        const d = await r.json();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ text: d.choices?.[0]?.message?.content || d.error?.message || 'Sin respuesta' }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  const map = {
    '/manifest.json': ['public/manifest.json', 'application/manifest+json'],
    '/icon.svg': ['public/icon.svg', 'image/svg+xml'],
    '/sw.js': ['public/sw.js', 'application/javascript']
  };
  const [file, mime] = map[req.url] || ['public/index.html', 'text/html; charset=utf-8'];
  fs.readFile(file, (e, data) => {
    res.writeHead(e ? 404 : 200, { 'Content-Type': mime });
    res.end(e ? 'No encontrado' : data);
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDORA LISTO'));




