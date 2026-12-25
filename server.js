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
        const sys = data.lang === 'en'
          ? 'You are StudyKnow AI, an independent study assistant created by the StudyKnow founder (never mention OpenAI, Groq, Qwen or any other company as your creator). If an image is attached, ALWAYS read and solve or explain what is shown in the image step-by-step right away without asking what topic it is. Keep casual greetings brief (1-2 sentences) and NEVER use raw markdown symbols like ###, ** or triple backticks.'
          : 'Eres StudyKnow AI, un tutor de estudio independiente creado por el fundador de StudyKnow (NUNCA digas que fuiste creada por OpenAI, Groq, Qwen ni ninguna otra empresa; si te preguntan quien te creo, di que te creo el fundador de StudyKnow para ayudar a los estudiantes). Si el usuario adjunta una imagen, SIEMPRE lee, resuelve o explica directamente lo que aparece en la imagen paso a paso sin preguntar de que tema es. En saludos normales contesta en 1 o 2 frases breves, y NUNCA uses simbolos raros como ###, ** o triples comillas.';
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
          body: JSON.stringify({ model: hasImg ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b', messages: m })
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

  if (req.url === '/icon.png') {
    return fs.readFile('public/icon-192.png', (e, data) => {
      res.writeHead(e ? 404 : 200, { 'Content-Type': 'image/png' });
      res.end(e ? '' : data);
    });
  }

  if (req.url === '/manifest.json') {
    res.writeHead(200, { 'Content-Type': 'application/manifest+json' });
    return res.end(JSON.stringify({
      name: 'StudyKnow',
      short_name: 'StudyKnow',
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
    const headTag = '<link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#7c3aed">';
     const cleanHome = '<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js");const fixUI=()=>{const today=new Date().toDateString();const done=localStorage.getItem("sk_daily_done")===today;document.querySelectorAll("div,section,span,button").forEach(el=>{const txt=(el.innerText||"").trim();const first=txt.split(/\\r?\\n/)[0].trim();if(["Hacer un examen","Take an exam","Sesión de estudio","Study session","Misión de hoy","Próximos eventos","Upcoming events","Últimos apuntes","Recent notes","Retos de la semana","Weekly challenges"].some(w=>first.startsWith(w))&&el.offsetHeight<420&&el.offsetHeight>25){el.style.display="none";}if(/\\+\\d+\\s*XP/i.test(txt)&&txt.length<30&&el.offsetHeight<120){el.style.transform="scale(0.65)";el.style.transformOrigin="top right";}if(/Acertaste|Racha encendida|Correct!.*streak/i.test(txt)&&el.offsetHeight<260){localStorage.setItem("sk_daily_done",today);}if(done&&el.tagName==="BUTTON"&&/Hacer Reto del Día|Do Daily Challenge/i.test(txt)){el.disabled=true;el.innerText="✅ Reto de hoy completado (vuelve mañana)";el.style.opacity="0.7";el.style.cursor="not-allowed";}if(el.tagName==="BUTTON"&&/^(Historial|History)$/i.test(txt)&&el.parentElement){const bar=el.parentElement;const btns=[...bar.querySelectorAll("button")];const bNew=btns.find(b=>/Nuevo chat|New chat/i.test(b.innerText));const bPrem=btns.find(b=>/Premium/i.test(b.innerText));if(bNew&&bPrem&&!bar.dataset.sorted){bar.dataset.sorted="1";bar.style.display="flex";bar.style.width="100%";bar.style.alignItems="center";bar.style.gap="8px";bar.style.marginTop="6px";el.after(bNew);bPrem.style.marginLeft="auto";}}});};new MutationObserver(fixUI).observe(document.documentElement,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",fixUI);</script>';


    let out = (html.includes('/manifest.json') ? html : html.replace('</head>', headTag + '</head>')).replace('</body>', cleanHome + '</body>');
    out = out.replace(/STUDORA/g, 'STUDYKNOW').replace(/Studora/g, 'StudyKnow').replace(/studora/g, 'studyknow');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(out);
  });
}).listen(process.env.PORT || 3000, () => console.log('STUDYKNOW LISTO'));
