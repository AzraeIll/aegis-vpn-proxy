const express = require('express');
const axios = require('axios');
const { URL } = require('url');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Fungsi pembantu encode/decode Base64 URL-safe
function encodeTarget(urlStr) {
  return Buffer.from(urlStr, 'utf-8').toString('base64');
}

function decodeTarget(encodedStr) {
  return Buffer.from(encodedStr, 'base64').toString('utf-8');
}

// 1. Halaman Utama Dashboard AegisVPN
app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AegisVPN – Full Web Proxy</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans">
  <header class="bg-slate-900 border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-3">
      <div class="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></div>
      <span class="font-bold text-lg tracking-wide text-cyan-400">AegisVPN <span class="text-xs bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full ml-1">FULL PROXY</span></span>
    </div>

    <form id="proxyForm" class="flex-1 max-w-2xl flex gap-2">
      <input id="urlInput" type="text" placeholder="Ketik URL (contoh: wikipedia.org) atau kata kunci..."
        class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-cyan-400" required>
      <button type="submit" class="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm transition">
        Buka
      </button>
    </form>
  </header>

  <main class="flex-1 flex flex-col relative">
    <div id="welcomeScreen" class="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <h1 class="text-2xl font-bold text-slate-200 mb-2">AegisVPN Full Rewriting Proxy</h1>
      <p class="text-slate-400 max-w-md text-sm mb-6">Seluruh halaman, gambar, form pencarian, dan navigasi tautan disalurkan lewat server relay dengan penyamaran URL Base64.</p>
      <div class="flex flex-wrap justify-center gap-2 text-xs">
        <button onclick="quickOpen('https://www.wikipedia.org')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Wikipedia</button>
        <button onclick="quickOpen('https://lite.duckduckgo.com/lite/')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">DuckDuckGo Lite</button>
        <button onclick="quickOpen('https://old.reddit.com')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Old Reddit</button>
        <button onclick="quickOpen('https://news.ycombinator.com')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Hacker News</button>
      </div>
    </div>
    <iframe id="webFrame" class="hidden w-full flex-1 border-0 bg-white"></iframe>
  </main>

  <script>
    const form = document.getElementById('proxyForm');
    const urlInput = document.getElementById('urlInput');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const webFrame = document.getElementById('webFrame');

    function encodeUrl(str) {
      return btoa(unescape(encodeURIComponent(str)));
    }

    function loadUrl(rawUrl) {
      let target = rawUrl.trim();
      if (!target) return;
      if (!target.startsWith('http://') && !target.startsWith('https://')) {
        if (target.includes('.') && !target.includes(' ')) {
          target = 'https://' + target;
        } else {
          target = 'https://lite.duckduckgo.com/lite/?q=' + encodeURIComponent(target);
        }
      }
      const stealthToken = encodeUrl(target);
      welcomeScreen.classList.add('hidden');
      webFrame.classList.remove('hidden');
      webFrame.src = '/r?q=' + encodeURIComponent(stealthToken);
    }

    function quickOpen(url) {
      loadUrl(url);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      loadUrl(urlInput.value);
    });
  </script>
</body>
</html>`);
});

// 2. Endpoint Full Rewriting Proxy (Mendukung GET & POST untuk Form Pencarian)
app.all('/r', async (req, res) => {
  const encoded = req.query.q;
  if (!encoded) return res.status(400).send('Token tidak ditemukan.');

  let targetUrl = '';
  try {
    targetUrl = decodeTarget(encoded);
  } catch (e) {
    return res.status(400).send('Format token tidak valid.');
  }

  try {
    const parsedUrl = new URL(targetUrl);

    // Tangani pengiriman form (GET query atau POST body)
    let finalUrl = targetUrl;
    if (req.method === 'GET' && Object.keys(req.query).length > 1) {
      const extraParams = new URLSearchParams();
      for (const [k, v] of Object.entries(req.query)) {
        if (k !== 'q') extraParams.append(k, v);
      }
      const sep = finalUrl.includes('?') ? '&' : '?';
      finalUrl += sep + extraParams.toString();
    }

    const axiosConfig = {
      method: req.method,
      url: finalUrl,
      responseType: 'arraybuffer',
      timeout: 15000,
      maxRedirects: 5,
      validateStatus: (status) => status < 500,
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
        'Referer': parsedUrl.origin + '/'
      }
    };

    if (req.method === 'POST' && req.body) {
      axiosConfig.data = new URLSearchParams(req.body).toString();
      axiosConfig.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    const response = await axios(axiosConfig);
    const contentType = response.headers['content-type'] || 'text/html';

    res.set('Content-Type', contentType);
    res.removeHeader('X-Frame-Options');
    res.removeHeader('Content-Security-Policy');

    if (contentType.includes('text/html')) {
      let html = response.data.toString('utf-8');

      // Fungsi untuk mengubah semua URL relatif/absolut menjadi jalur /r?q=BASE64
      const rewriteUrl = (raw) => {
        if (!raw || raw.startsWith('data:') || raw.startsWith('javascript:') || raw.startsWith('#') || raw.startsWith('/r?q=')) {
          return raw;
        }
        try {
          const resolved = new URL(raw, parsedUrl.href).href;
          return '/r?q=' + encodeURIComponent(encodeTarget(resolved));
        } catch {
          return raw;
        }
      };

      // Tulis ulang atribut href, src, dan action pada tag HTML
      html = html.replace(/(href|src|action)=["']([^"']+)["']/gi, (match, attr, val) => {
        return `${attr}="${rewriteUrl(val)}"`;
      });

      // Suntikkan interceptor client-side untuk navigasi dinamis, form, dan fetch/XHR
      const clientInterceptor = `
        <script>
          (function() {
            const baseOrigin = "${parsedUrl.href}";
            function toProxy(u) {
              if (!u || typeof u !== 'string' || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('/r?q=')) return u;
              try {
                const abs = new URL(u, baseOrigin).href;
                return '/r?q=' + encodeURIComponent(btoa(unescape(encodeURIComponent(abs))));
              } catch (e) { return u; }
            }

            // Cegat klik tautan dinamis
            document.addEventListener('click', function(e) {
              const a = e.target.closest('a');
              if (a && a.getAttribute('href')) {
                const href = a.getAttribute('href');
                if (!href.startsWith('#') && !href.startsWith('javascript:')) {
                  e.preventDefault();
                  window.location.href = toProxy(href);
                }
              }
            }, true);

            // Cegat submit form pencarian/login
            document.addEventListener('submit', function(e) {
              const form = e.target;
              if (form && form.action) {
                const rawAction = form.getAttribute('action') || baseOrigin;
                if (!rawAction.startsWith('/r?q=')) {
                  form.action = toProxy(rawAction);
                }
              }
            }, true);

            // Cegat request Fetch API agar lewat proxy
            const origFetch = window.fetch;
            window.fetch = function(input, init) {
              if (typeof input === 'string') {
                input = toProxy(input);
              }
              return origFetch.call(this, input, init);
            };
          })();
        </script>
      `;

      if (html.includes('</head>')) {
        html = html.replace('</head>', `${clientInterceptor}\n</head>`);
      } else {
        html = clientInterceptor + html;
      }

      return res.send(html);
    }

    res.send(response.data);
  } catch (err) {
    res.status(502).send(`
      <div style="font-family:sans-serif; padding:40px; text-align:center; color:#334155;">
        <h3>Gagal Memuat Halaman Melalui Proxy</h3>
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
