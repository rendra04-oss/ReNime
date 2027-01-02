// Konfigurasi ReNime — isi API key GitStream kamu di sini (disarankan pakai proxy Cloudflare Workers saat rilis publik)
window.RENIME_CONFIG = {
  appName: 'ReNime',
  version: '1.0.0',
  apiKey: 'gsa_6c615e8f41224703a101caf9ae762cea43bea312',
  baseUrl: 'https://wpfaemvyizplkcxxwpfa.backend.onspace.ai/functions/v1/anime-api',
  minigameUrl: 'https://raw.githubusercontent.com/rendra04-oss/RaDelWish/main/dist/radelwish-mania.html',
  minigameTitle: 'RaDelWish MANIA',
};

// Muat tema, animasi, perbaikan, dan fitur tambahan (berurutan)
document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="assets/liquid.css"><link rel="stylesheet" href="assets/anim.css">');
document.addEventListener('DOMContentLoaded', () => {
  ['assets/fx.js', 'assets/extra.js', 'assets/level.js', 'assets/hub.js', 'assets/meja.js'].forEach((src) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    document.body.appendChild(s);
  });
});
