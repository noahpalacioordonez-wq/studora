﻿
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
        const sys = data.lang === 'en'
          ? `You are StudyKnow AI, a friendly study tutor in English. If an image is attached, ALWAYS read and solve or explain what is shown in the image step-by-step right away without asking what topic it is. Keep casual greetings brief (1-2 sentences) and NEVER use raw markdown symbols like ###, ** or triple backticks.`
          : `Eres StudyKnow AI, un tutor cercano en español de España. Si el usuario adjunta una imagen, SIEMPRE lee, resuelve o explica directamente lo que aparece en la imagen paso a paso sin preguntar de qué tema es. En saludos normales contesta en 1 o 2 frases breves, y NUNCA uses símbolos raros como ###, ** o triples comillas.`;
        m.push({ role: 'system', content: sys });
        let hasImg = !!data.image;
        if (Array.isArray(data.messages)) {
          data.messages.forEach((x, idx) => {
            const role = (x.role === 'ai' || x.role === 'assistant') ? 'assistant' : 'user';
            const content = x.content || x.text || '';
            const img = x.image || x.imageUrl || (idx === data.messages.length - 1 ? data.image : null);
            if (img) {
              hasImg = true;
              m.push({ role, content: [{ type: 'text', text: content || 'Explica y resuelve paso a paso lo que aparece en esta imagen.' }, { type: 'image_url', image_url: { url: img } }] });
            } else if (content) {
              m.push({ role, content });
            }
          });
        } else {
          const txt = typeof data.prompt === 'string' ? data.prompt : JSON.stringify(data.prompt || '');
          m.push({ role: 'user', content: data.image ? [{ type: 'text', text: txt || 'Explica y resuelve paso a paso lo que aparece en esta imagen.' }, { type: 'image_url', image_url: { url: data.image } }] : txt });
        }
        const url = 'https://' + 'api' + '.' + 'groq' + '.' + 'com/openai/v1/chat/completions';
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY },
          body: JSON.stringify({ model: hasImg ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'openai/gpt-oss-120b', messages: m })
        });
        const d = await r.json();
        let reply = d.choices?.[0]?.message?.content || (d.error ? 'Error IA: ' + d.error.message : 'Sin respuesta de Groq');
        reply = reply.replace(/```[\w]*\n?/g, '').replace(/```/g, '').replace(/#{1,6}\s*/g, '').replace(/\*\*/g, '').replace(/`/g, '');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ text: reply }));
      } catch (e) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ text: 'Error servidor: ' + e.message }));
      }
    });
    return;
  }
  }

  if (req.url === '/icon.png') {
    return fs.readFile('public/icon-192.png', (e, data) => {
      res.writeHead(e ? 404 : 200, { 'Content-Type': 'image/png' });
      res.end(e ? '' : data);
    });
  }

  if (req.url === '/manifest.json') {
    res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
    return res.end(JSON.stringify({
      name: 'Studyknow',
      short_name: 'Studyknow',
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
    const vipScript = `<script>(function(){const isVip=()=>localStorage.getItem('studora_creator')==='1';const clean=()=>{if(!isVip())return;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k==='studora_creator'||k==='studyknow_lang')continue;try{const v=JSON.parse(localStorage.getItem(k));if(v&&typeof v==='object'){let mod=false;for(const p in v){if(/count|used|msg|preg|limit|wait|reset|block/i.test(p)&&typeof v[p]==='number'&&v[p]>0){v[p]=0;mod=true;}if(/pro|prem|vip|unlim/i.test(p)&&v[p]!==true){v[p]=true;mod=true;}}if(mod)localStorage.setItem(k,JSON.stringify(v));}}catch(e){}}document.querySelectorAll('div,section,dialog').forEach(el=>{if(el.id!=='vip-box'&&el.innerText&&/descansar un poco|renovarán en|límite de preguntas|limit reached|renew in/i.test(el.innerText)){const btn=el.querySelector('button');if(btn&&/cerrar|close|x|entendido|ok|vale/i.test(btn.innerText))btn.click();else{const wrap=el.closest('[class*="fixed"],[style*="fixed"]')||el;wrap.remove();}}});};setInterval(clean,500);const toast=m=>{const t=document.createElement('div');t.textContent=m;t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;padding:12px 22px;border-radius:14px;font-family:sans-serif;font-weight:700;font-size:14px;box-shadow:0 10px 25px rgba(124,58,237,.5);z-index:999999';document.body.appendChild(t);setTimeout(()=>t.remove(),3000);};const showModal=()=>{if(document.getElementById('vip-box'))return;const o=document.createElement('div');o.id='vip-box';o.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;font-family:system-ui,sans-serif';o.innerHTML='<div style="background:linear-gradient(160deg,#1e1b4b,#0f172a);border:1px solid rgba(139,92,246,.45);border-radius:24px;padding:26px;max-width:360px;width:100%;text-align:center;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,.6)"><div style="font-size:38px;margin-bottom:8px">👑</div><h3 style="margin:0 0 6px;font-size:20px;font-weight:800">Acceso Creador / VIP</h3><p style="margin:0 0 18px;font-size:13px;color:#cbd5e1">Introduce tu clave secreta para desbloquear mensajes ilimitados</p><input id="vip-in" type="password" placeholder="Código secreto..." style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid rgba(139,92,246,.5);background:rgba(15,23,42,.9);color:#fff;font-size:15px;outline:none;text-align:center;letter-spacing:2px;margin-bottom:16px"><div style="display:flex;gap:10px"><button id="vip-no" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#94a3b8;font-weight:600;cursor:pointer">Cancelar</button><button id="vip-ok" style="flex:1;padding:11px;border-radius:12px;border:none;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:#fff;font-weight:700;cursor:pointer;box-shadow:0 4px 15px rgba(139,92,246,.4)">Activar</button></div></div>';document.body.appendChild(o);const inp=document.getElementById('vip-in');inp.focus();const check=()=>{if(inp.value.trim()==='SECRETIA'){localStorage.setItem('studora_creator','1');clean();o.remove();toast('👑 ¡Modo Creador activado!');}else{inp.style.borderColor='#ef4444';toast('❌ Código incorrecto');}};document.getElementById('vip-ok').onclick=check;document.getElementById('vip-no').onclick=()=>o.remove();inp.onkeydown=e=>{if(e.key==='Enter')check();};};document.addEventListener('click',e=>{const b=e.target&&e.target.closest('button');if(b&&b.textContent&&b.textContent.trim()==='Premium'&&!b.closest('[id*="modal"],[class*="fixed"]'))showModal();});})();</script>`;


    let out = html.includes('/manifest.json') ? html : html.replace('</head>', headTag + '</head>');
   out = out.replace(/STUDORA/g, 'STUDYKNOW').replace(/Studora/g, 'Studyknow').replace(/studora/g, 'studyknow');
    out = out + vipScript;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(out);
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDORA LISTO'));
