(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CFG = window.RENIME_CONFIG;

  // Bug: video muncul dan bunyi setelah pemutar ditutup
  new MutationObserver(() => {
    if ($('modal-player').hidden && $('player-box').querySelector('iframe,video')) $('player-box').innerHTML = '';
  }).observe($('player-box'), { childList: true });

  // Bug: minigame tampil sebagai teks dan tetap jalan setelah ditutup
  let seq = 0;
  const pesan = (t) => '<p style="color:#fff;font:16px sans-serif;text-align:center;margin-top:40vh">' + t + '</p>';
  async function muatGame() {
    const n = ++seq, f = $('game-frame');
    f.removeAttribute('src');
    f.srcdoc = pesan('Memuat game...');
    try {
      const r = await fetch(CFG.minigameUrl, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      const html = await r.text();
      if (n === seq) f.srcdoc = html;
    } catch {
      if (n === seq) f.srcdoc = pesan('Game gagal dimuat. Tekan Muat ulang.');
    }
  }
  window.openMinigame = () => { $('modal-game').hidden = false; muatGame(); };
  window.reloadMinigame = muatGame;
  window.closeMinigame = () => { seq++; $('modal-game').hidden = true; $('game-frame').srcdoc = ''; };

  // Bug: sakelar pengaturan tidak tersimpan
  ['set-exp', 'set-eng', 'set-nnew', 'set-nsub'].forEach((id) => {
    const el = $(id);
    try {
      const v = localStorage.getItem('rn_' + id);
      if (v !== null) el.checked = v === '1';
    } catch {}
    el.addEventListener('change', () => { try { localStorage.setItem('rn_' + id, el.checked ? '1' : '0'); } catch {} });
  });
})();
