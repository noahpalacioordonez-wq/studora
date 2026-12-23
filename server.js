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
const vipScript = `<script>(function(){const _now=Date.now;Date.now=()=>localStorage.getItem('studora_creator')==='1'?_now()+86400000:_now();const toast=m=>{const t=document.createElement('div');t.textContent=m;t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;padding:12px 22px;border-radius:14px;font-family:sans-serif;font-weight:700;font-size:14px;box-shadow:0 10px 25px rgba(124,58,237,.5);z-index:999999;animation:fadeIn .2s';document.body.appendChild(t);setTimeout(()=>t.remove(),3000);};const showModal=()=>{if(document.getElementById('vip-box'))return;const o=document.createElement('div');o.id='vip-box';o.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;font-family:system-ui,sans-serif';o.innerHTML='<div style="background:linear-gradient(160deg,#1e1b4b,#0f172a);border:1px solid rgba(139,92,246,.45);border-radius:24px;padding:26px;max-width:360px;width:100%;text-align:center;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,.6)"><div style="font-size:38px;margin-bottom:8px">👑</div><h3 style="margin:0 0 6px;font-size:20px;font-weight:800">Acceso Creador / VIP</h3><p style="margin:0 0 18px;font-size:13px;color:#cbd5e1">Introduce tu clave secreta para desbloquear mensajes ilimitados</p><input id="vip-in" type="password" placeholder="Código secreto..." style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid rgba(139,92,246,.5);background:rgba(15,23,42,.9);color:#fff;font-size:15px;outline:none;text-align:center;letter-spacing:2px;margin-bottom:16px"><div style="display:flex;gap:10px"><button id="vip-no" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#94a3b8;font-weight:600;cursor:pointer">Cancelar</button><button id="vip-ok" style="flex:1;padding:11px;border-radius:12px;border:none;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-weight:700;cursor:pointer;box-shadow:0 4px 15px rgba(139,92,246,.4)">Activar</button></div></div>';document.body.appendChild(o);const inp=document.getElementById('vip-in');inp.focus();const check=()=>{if(inp.value.trim()==='SECRETIA'){localStorage.setItem('studora_creator','1');o.remove();toast('👑 ¡Modo Creador activado!');}else{inp.style.borderColor='#ef4444';toast('❌ Código incorrecto');}};document.getElementById('vip-ok').onclick=check;document.getElementById('vip-no').onclick=()=>o.remove();inp.onkeydown=e=>{if(e.key==='Enter')check();};};document.addEventListener('click',e=>{if(e.target&&e.target.textContent&&e.target.textContent.trim()==='Premium')showModal();});})();</script>`;



    let out = html.includes('/manifest.json') ? html : html.replace('</head>', headTag + '</head>');
    out = out + vipScript;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(out);
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDORA LISTO'));

