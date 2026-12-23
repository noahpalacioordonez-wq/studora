﻿const http = require('http');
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
        const url = 'https://' + 'api' + '.' + 'groq' + '.' + 'com/openai/v1/chat/completions';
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

 if (req.url === '/icon.png') {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    res.writeHead(200, { 'Content-Type': 'image/png' });
    return res.end(png);
  }
  if (req.url === '/manifest.json') {
    res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
    return res.end(JSON.stringify({
      name: 'Studora',
      short_name: 'Studora',
      start_url: '/',
      display: 'standalone',
      background_color: '#0f172a',
      theme_color: '#7c3aed',
      icons: [
        { src: '/icon.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon.png', sizes: '512x512', type: 'image/png' }
      ]
    }));
  }
  if (req.url === '/sw.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    return res.end("self.addEventListener('fetch', e => {});");
  }
  fs.readFile('public/index.html', 'utf8', (e, html) => {
    if (e) { res.writeHead(404); return res.end('Falta index.html'); }
    const inject = '<link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#7c3aed"><script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js");</script>';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html.includes('/manifest.json') ? html : html.replace('</head>', inject + '</head>'));
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDORA LISTO'));

