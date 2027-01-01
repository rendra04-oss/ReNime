// Konfigurasi ReNime — isi API key GitStream kamu di sini (disarankan pakai proxy Cloudflare Workers saat rilis publik)
window.RENIME_CONFIG = {
  appName: 'ReNime',
  version: '1.0.0',
  apiKey: 'GANTI_DENGAN_API_KEY_GITSTREAM_KAMU',
  baseUrl: 'https://wpfaemvyizplkcxxwpfa.backend.onspace.ai/functions/v1/anime-api',
  minigameUrl: 'https://raw.githubusercontent.com/rendra04-oss/RaDelWish/main/dist/radelwish-mania.html',
  minigameTitle: 'RaDelWish MANIA',
};

// Muat tema liquid glass
document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="assets/liquid.css">');
