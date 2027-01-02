(function () {
  'use strict';
  let ac;
  // Suara dibentuk langsung (desis tersaring + dengung pendek), tanpa file rekaman
  function ketuk(kapan, frek, q, lama, keras, nada) {
    const t = ac.currentTime + kapan;
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * lama), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = frek; f.Q.value = q; g.gain.value = keras;
    s.connect(f).connect(g).connect(ac.destination); s.start(t);
    if (!nada) return;
    const o = ac.createOscillator(), v = ac.createGain();
    o.frequency.value = nada;
    v.gain.setValueAtTime(keras / 6, t); v.gain.exponentialRampToValueAtTime(0.001, t + lama);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + lama);
  }
  const bunyi = {
    catur: () => ketuk(0, 900, 2, 0.09, 2.5, 190),
    domino: () => { ketuk(0, 2600, 5, 0.04, 3, 1150); ketuk(0.045, 1900, 5, 0.05, 2, 820); },
    dadu: () => [0, 0.06, 0.11, 0.19, 0.3].forEach((w, i) => ketuk(w, 1500 + Math.random() * 1200, 6, 0.035, 3 - i * 0.4)),
    kartu: () => ketuk(0, 4200, 0.7, 0.12, 1.4)
  };
  let terakhir = 0;
  function main(jenis) {
    if (Date.now() - terakhir < 250) return;
    terakhir = Date.now();
    ac = ac || new AudioContext();
    ac.resume();
    bunyi[jenis]();
  }

  const info = document.querySelector('#modal-catur p');
  new MutationObserver(() => main('catur')).observe(info, { childList: true });

  document.body.insertAdjacentHTML('beforeend', '<div id="modal-meja" class="modal" hidden><div class="modal-head"><button class="back-btn">←</button><b>Permainan Meja</b></div><p class="status-msg" hidden></p><iframe style="width:100%;height:calc(100% - 60px);border:0"></iframe></div>');
  const m = document.getElementById('modal-meja'), fr = m.querySelector('iframe'), pesan = m.querySelector('p');
  m.querySelector('.back-btn').onclick = () => { m.hidden = true; fr.removeAttribute('src'); };
  fr.addEventListener('load', () => {
    let doc;
    try { doc = fr.contentDocument; } catch { return; }
    // Catur Online sudah punya suara sendiri
    if (!doc || !doc.body || !(fr.getAttribute('src') || '').includes('/meja/')) return;
    let jenis = null;
    doc.addEventListener('click', (e) => {
      const t = e.target.closest('[data-g]');
      if (t) jenis = { gaple: 'domino', ular: 'dadu', ludo: 'dadu' }[t.dataset.g] || 'kartu';
      ac = ac || new AudioContext();
      ac.resume();
    }, true);
    new MutationObserver(() => { if (jenis) main(jenis); }).observe(doc.body, { childList: true, subtree: true });
  });
  async function buka(path) {
    m.hidden = false; pesan.hidden = true; fr.hidden = false;
    const nama = document.getElementById('pf-name').textContent;
    const ada = await fetch(path, { cache: 'no-cache' }).then((r) => r.ok).catch(() => false);
    if (m.hidden) return;
    if (ada) fr.src = path + '?nama=' + encodeURIComponent(nama);
    else { fr.hidden = true; pesan.hidden = false; pesan.textContent = 'File game belum diunggah ke repo.'; }
  }

  const kisi = document.querySelector('#modal-hub .hub');
  const domino = [...kisi.children].find((b) => b.textContent.includes('Domino'));
  domino.disabled = false;
  domino.textContent = '🁣 Gaple, Ludo & lainnya';
  domino.onclick = () => buka('minigames/meja/index.html');
  kisi.insertAdjacentHTML('beforeend', '<button type="button">♞ Catur Online</button>');
  kisi.lastElementChild.onclick = () => buka('minigames/catur/index.html');
})();
