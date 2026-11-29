const express = require('express');
const axios = require('axios');
const { URL } = require('url');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Halaman Utama Dashboard AegisVPN
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AegisVPN — Real Web Relay</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans">
  <!-- Header & Address Bar -->
  <header class="bg-slate-900 border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <div class="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></div>
      <span class="font-bold text-lg tracking-wide text-cyan-400">AegisVPN <span class="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">REAL RELAY</span></span>
    </div>

    <form id="proxyForm" class="flex-1 max-w-2xl flex gap-2">
      <input id="urlInput" type="text" placeholder="Ketik URL (contoh: https://www.wikipedia.org) atau kata kunci..." 
        class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-cyan-400" required>
      <button type="submit" class="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm transition">
        Buka
      </button>
    </form>

    <div class="flex gap-2 text-xs">
      <button onclick="quickOpen('https://www.google.com/search?q=berita+hari+ini')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded">Google</button>
      <button onclick="quickOpen('https://id.wikipedia.org')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded">Wikipedia</button>
      <button onclick="quickOpen('https://lite.duckduckgo.com/lite/')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded">DuckDuckGo</button>
    </div>
  </header>

  <!-- Viewport Frame -->
  <main class="flex-1 relative bg-slate-900">
    <iframe id="viewport" src="/proxy?url=https%3A%2F%2Fid.wikipedia.org" class="w-full h-[calc(100vh-73px)] border-none bg-white"></iframe>
  </main>

  <script>
    const form = document.getElementById('proxyForm');
    const input = document.getElementById('urlInput');
    const viewport = document.getElementById('viewport');

    function quickOpen(target) {
      input.value = target;
      viewport.src = '/proxy?url=' + encodeURIComponent(target);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let val = input.value.trim();
      if (!val) return;
      if (!val.startsWith('http://') && !val.startsWith('https://')) {
        if (val.includes('.') && !val.includes(' ')) {
          val = 'https://' + val;
        } else {
          val = 'https://lite.duckduckgo.com/lite/?q=' + encodeURIComponent(val);
        }
      }
      quickOpen(val);
    });
  </script>
</body>
</html>`);
});

// 2. Endpoint Server Proxy (Mengambil halaman melalui IP Server)
app.get('/proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('URL tidak valid.');

  try {
    const parsedUrl = new URL(targetUrl);
    const response = await axios.get(targetUrl, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8'
      },
      validateStatus: () => true
    });

    const contentType = response.headers['content-type'] || 'text/html';
    res.set('Content-Type', contentType);

    // Hapus header pemblokir iframe
    res.removeHeader('X-Frame-Options');
    res.removeHeader('Content-Security-Policy');

    if (contentType.includes('text/html')) {
      let html = response.data.toString('utf-8');
      // Suntikkan tag <base> agar gambar dan CSS tetap termuat dari domain asli
      const baseTag = `<base href="${parsedUrl.origin}/">`;
      html = html.replace(/<head[^>]*>/i, match => `${match}\n${baseTag}`);
      return res.send(html);
    }

    res.send(response.data);
  } catch (err) {
    res.status(502).send(`
      <div style="font-family:sans-serif; padding:40px; text-align:center; color:#334155;">
        <h3>Gagal Memuat Halaman Melalui Relay</h3>
        <p>${err.message}</p>
      </div>
    `);
  }
});

if (process.env.VERCEL) {
  module.exports = app;
} else {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}
