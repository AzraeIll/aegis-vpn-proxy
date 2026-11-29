const express = require('express');
const axios = require('axios');
const { URL } = require('url');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Enkoding Base64 URL-Safe (mengganti +, /, = agar tidak rusak di parameter URL)
function encodeTarget(urlStr) {
  return Buffer.from(urlStr, 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function decodeTarget(encodedStr) {
  let b64 = encodedStr.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return Buffer.from(b64, 'base64').toString('utf-8').trim();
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
  <header class="bg-slate-900 border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4 z-50">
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
      <p class="text-slate-400 max-w-md text-sm mb-6">Seluruh halaman, gambar, form pencarian, dan navigasi tautan disalurkan lewat server relay dengan penyamaran URL Base64 URL-Safe.</p>
      <div class="flex flex-wrap justify-center gap-2 text-xs">
        <button onclick="quickOpen('https://www.wikipedia.org')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Wikipedia</button>
        <button onclick="quickOpen('https://lite.duckduckgo.com/lite/')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">DuckDuckGo Lite</button>
        <button onclick="quickOpen('https://old.reddit.com')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Old Reddit</button>
        <button onclick="quickOpen('https://news.ycombinator.com')" class="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-md border border-slate-700">Hacker News</button>
      </div>
    </div>
    <iframe id="webFrame" sandbox="allow-forms allow-scripts allow-same-origin allow-popups" class="hidden w-full flex-1 border-0 bg-white"></iframe>
  </main>

  <script>
    const form = document.getElementById('proxyForm');
    const urlInput = document.getElementById('urlInput');
    const
