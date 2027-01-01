(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const semua = (s) => document.querySelectorAll(s);

  document.head.insertAdjacentHTML('beforeend', `<style>
  .geser{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;scrollbar-width:none}
  .geser>*{flex:0 0 100%;scroll-snap-align:center;margin:0;min-height:150px}
  .spanduk{border:1px solid var(--line);border-radius:26px;padding:20px;text-align:left;font-size:22px;font-weight:900;background:linear-gradient(135deg,#3a2bb0,#0f8f9d)}
  .spanduk small{display:block;margin-top:8px;font-size:12px;font-weight:600}
  .titik{display:flex;justify-content:center;gap:7px;margin:8px 0 12px}.titik i{width:7px;height:7px;border-radius:9px;background:#fff4;transition:.3s}.titik i.on{width:20px;background:#4fe3d6}
  .tier{display:flex;justify-content:space-between;padding:14px;margin-bottom:8px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
  .tier.on{border-color:#4fe3d6;background:rgba(79,227,214,.16)}
  .lvl-pill{cursor:pointer}</style>`);

  // Banner geser
  const promo = document.querySelector('.promo-card');
  const geser = document.createElement('div');
  geser.className = 'geser';
  promo.before(geser);
  geser.innerHTML = '<button type="button" class="spanduk">RaDelWish MANIA<small>Ketuk untuk main</small></button><button type="button" class="spanduk">Muse Indonesia<small>Anime resmi, sub Indo</small></button>';
  geser.append(promo);
  geser.children[0].onclick = () => window.openMinigame();
  geser.children[1].onclick = () => { const m = document.querySelector('.muse'); if (m) m.click(); };
  geser.insertAdjacentHTML('afterend', '<div class="titik"><i class="on"></i><i></i><i></i></div>');
  const titik = geser.nextElementSibling.children;
  let i = 0;
  geser.addEventListener('scroll', () => {
    i = Math.round(geser.scrollLeft / (geser.clientWidth + 10));
    [...titik].forEach((t, n) => t.classList.toggle('on', n === i));
  });
  setInterval(() => {
    if (!document.hidden && $('tab-home').classList.contains('active')) geser.scrollTo({ left: ((i + 1) % 3) * (geser.clientWidth + 10), behavior: 'smooth' });
  }, 4500);

  // Level asli: 100 EXP per episode berbeda yang diputar
  const tier = [['Kerikil', 1], ['Perunggu', 3], ['Perak', 6], ['Emas', 11], ['Zamrud', 21], ['Berlian', 41], ['Legenda', 81]];
  function hitung() {
    let log = {};
    try { log = JSON.parse(localStorage.getItem('rn_eplog')) || {}; } catch {}
    const exp = Object.values(log).reduce((n, a) => n + a.length, 0) * 100;
    return { exp, level: Math.floor(exp / 500) + 1 };
  }
  function tampil() {
    const { exp, level } = hitung();
    semua('.lvl-pill').forEach((p) => { p.textContent = 'Lvl. ' + level; });
    $('exp-fill').style.width = (exp % 500) / 5 + '%';
    $('exp-txt').textContent = (exp % 500) + ' / 500';
  }
  document.body.insertAdjacentHTML('beforeend', '<div id="modal-level" class="modal" hidden><div class="modal-head"><button class="back-btn">←</button><b>Tingkatan Level</b></div><div class="settings-body"></div></div>');
  const modal = $('modal-level');
  modal.querySelector('.back-btn').onclick = () => { modal.hidden = true; };
  semua('.lvl-pill').forEach((p) => {
    p.onclick = () => {
      const { level } = hitung();
      modal.querySelector('.settings-body').innerHTML = `<h2 style="margin-bottom:14px">Level ${level}</h2>` + tier.map(([nama, min], n) => {
        const batas = tier[n + 1] ? tier[n + 1][1] : Infinity;
        const status = level >= batas ? '✓ Tercapai' : level >= min ? 'Sekarang' : (min - level) + ' level lagi';
        return `<div class="tier ${level >= min && level < batas ? 'on' : ''}"><b>${nama}<br><small class="muted">Mulai Lvl. ${min}</small></b><span class="muted">${status}</span></div>`;
      }).join('');
      modal.hidden = false;
    };
  });
  new MutationObserver(tampil).observe($('player-box'), { childList: true });
  tampil();
})();
