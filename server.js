﻿const http = require('http');
const fs = require('fs');
const zlib = require('zlib');
const KEY = process.env.GROQ_KEY || '';

http.createServer(async (req, res) => {
  if (req.url === '/api/ai' && req.method === 'POST') {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', async () => {
      try {
        const data = JSON.parse(b), m = [];
         const sys = `Eres Studora AI, un colega y tutor cercano en español de España. Habla super natural, breve y humano. PROHIBIDO repetir listas de presentacion (como Explicarte algun tema, Resumir apuntes, Crear ejercicios) o poner vinetas cuando te saluden o digan Oye o Hola: contesta en 1 o 2 frases normales como una persona real (ej: Dime Marcos! Que tal?). Solo explica paso a paso (1., 2., 3.) cuando te pidan resolver una duda o estudiar un tema, y sin usar simbolos raros como ###, ** o triples comillas.`;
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
        let reply = d.choices?.[0]?.message?.content || d.error?.message || 'Sin respuesta';
        reply = reply.replace(/```[\w]*\n?/g, '').replace(/```/g, '').replace(/#{1,6}\s*/g, '').replace(/\*\*/g, '').replace(/`/g, '');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ text: reply }));;
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  if (req.url === '/icon.png') {
    const w = 192, h = 192, raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) {
      raw[y * (w * 4 + 1)] = 0;
      for (let x = 0; x < w; x++) {
        const i = y * (w * 4 + 1) + 1 + x * 4;
        raw[i] = 124; raw[i + 1] = 58; raw[i + 2] = 237; raw[i + 3] = 255;
      }
    }
    const crc = b => { let c = ~0; for (let n of b) { c ^= n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); } return (~c) >>> 0; };
    const chk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const tb = Buffer.from(t); const cb = Buffer.alloc(4); cb.writeUInt32BE(crc(Buffer.concat([tb, d]))); return Buffer.concat([len, tb, d, cb]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chk('IHDR', ihdr), chk('IDAT', zlib.deflateSync(raw)), chk('IEND', Buffer.alloc(0))]);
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
    const headTag = '<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#7c3aed"><script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js");</script>';
 const vipScript = `<script>(function(){const u=()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);try{const v=JSON.parse(localStorage.getItem(k));if(v&&typeof v==='object'){let ch=false;for(const p in v){if(/pro|prem|vip|unlim/i.test(p)){v[p]=true;ch=true;}if(/count|used|msg|preg|limit|left|rem/i.test(p)&&typeof v[p]==='number'){v[p]=/left|rem/i.test(p)?9999:0;ch=true;}}if(ch)localStorage.setItem(k,JSON.stringify(v));}}catch(e){}}};if(localStorage.getItem('studora_creator')==='1'){u();setInterval(u,1000);}document.addEventListener('click',e=>{if(e.target&&e.target.textContent&&e.target.textContent.trim()==='Premium'){const c=prompt('Código Creador / VIP:');if(c==='MARCOS2026'){localStorage.setItem('studora_creator','1');u();alert('¡Modo Creador activado!');location.reload();}else if(c){alert('Código incorrecto');}}});})();</script>`;


    let out = html.includes('/manifest.json') ? html : html.replace('</head>', headTag + '</head>');
    out = out + vipScript;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(out);
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDORA LISTO'));

