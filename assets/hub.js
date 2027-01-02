(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const muat = (src) => new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => { s.remove(); gagal(); };
    document.head.appendChild(s);
  });
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
  document.head.insertAdjacentHTML('beforeend', `<style>
  .hub{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:16px}
  .hub button,.vr button{padding:22px 10px;border-radius:22px;border:1px solid var(--line);background:var(--card2);color:#fff;font-weight:900}
  .hub button:disabled{opacity:.45}
  .vr{display:grid;gap:10px;padding:16px;text-align:center}.vr input{padding:14px;border-radius:16px;border:1px solid var(--line);background:var(--card);color:#fff}
  .papan{display:grid;grid-template-columns:repeat(8,1fr);margin:12px;aspect-ratio:1}
  .papan button{border:0;padding:0;font-size:9vw;line-height:1;background:#5b6aa8;color:#000}.papan .t{background:#c9d3f5}.papan .p{background:#4fe3d6}.papan .w{color:#fff;text-shadow:0 0 3px #000}</style>`);

  function layar(id, judul, isi, tutup) {
    document.body.insertAdjacentHTML('beforeend', `<div id="${id}" class="modal" hidden><div class="modal-head"><button class="back-btn">←</button><b>${judul}</b></div>${isi}</div>`);
    const m = $(id);
    m.querySelector('.back-btn').onclick = () => { m.hidden = true; if (tutup) tutup(); };
    return m;
  }

  const hub = layar('modal-hub', 'Hub Minigame', '<div class="hub"><button data-g="radel">🎣 RaDelWish</button><button data-g="catur">♞ Catur</button><button data-g="voice">🎙️ Voice Room</button><button disabled>🁣 Domino (segera)</button><button disabled>🃏 Remi (segera)</button><button disabled>🎱 Billiard (segera)</button></div>');
  const radel = window.openMinigame;
  window.openMinigame = () => { hub.hidden = false; };

  // Catur: dua pemain di satu HP
  const catur = layar('modal-catur', 'Catur', '<p class="status-msg"></p><div class="papan"></div><div class="vr"><button>Main ulang</button></div>');
  const papan = catur.querySelector('.papan'), info = catur.querySelector('p');
  let game, pilih = null;
  function gambar() {
    const bisa = pilih ? game.moves({ square: pilih, verbose: true }).map((m) => m.to) : [];
    papan.innerHTML = '';
    game.board().forEach((baris, y) => baris.forEach((b, x) => {
      const kotak = 'abcdefgh'[x] + (8 - y), el = document.createElement('button');
      el.dataset.k = kotak;
      el.className = ((x + y) % 2 ? '' : 't') + (kotak === pilih || bisa.includes(kotak) ? ' p' : '') + (b && b.color === 'w' ? ' w' : '');
      el.textContent = b ? { p: '♟\uFE0E', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }[b.type] : '';
      el.onclick = () => {
        if (pilih && game.move({ from: pilih, to: kotak, promotion: 'q' })) pilih = null;
        else pilih = b && b.color === game.turn() ? kotak : null;
        gambar();
      };
      papan.appendChild(el);
    }));
    const warna = game.turn() === 'w' ? 'Putih' : 'Hitam';
    info.textContent = game.in_checkmate() ? 'Skakmat! ' + warna + ' kalah' : game.in_draw() || game.in_stalemate() ? 'Seri' : 'Giliran ' + warna + (game.in_check() ? ' (skak)' : '');
  }
  catur.querySelector('.vr button').onclick = () => { game.reset(); pilih = null; gambar(); };
  async function bukaCatur() {
    catur.hidden = false;
    try {
      if (!window.Chess) await muat(CDN + 'chess.js/0.10.3/chess.min.js');
      game = game || new window.Chess();
      gambar();
    } catch { info.textContent = 'Gagal memuat catur. Cek internet.'; }
  }

  // Voice room: suara langsung antar HP (PeerJS)
  const vr = layar('modal-voice', 'Voice Room', '<div class="vr"><input maxlength="20" placeholder="Kode room, contoh: mabar123"><button class="gabung">Gabung</button><button class="bisu">Bisukan mikrofon</button><button class="keluar">Keluar</button><p class="status-msg">Belum di room</p></div>', keluar);
  const status = vr.querySelector('p'), suara = new Map();
  let peer = null, mik = null, sesi = 0;
  const hitung = () => { status.textContent = 'Tersambung: ' + (suara.size + 1) + ' orang'; };
  function keluar() {
    sesi++;
    if (peer) peer.destroy();
    if (mik) mik.getTracks().forEach((t) => t.stop());
    suara.forEach((a) => { a.srcObject = null; });
    suara.clear(); peer = mik = null;
    status.textContent = 'Belum di room';
    vr.querySelector('.bisu').textContent = 'Bisukan mikrofon';
  }
  function sambung(call) {
    call.on('stream', (s) => { const a = suara.get(call.peer) || new Audio(); a.srcObject = s; a.play().catch(() => {}); suara.set(call.peer, a); hitung(); });
    call.on('close', () => { suara.delete(call.peer); hitung(); });
  }
  vr.querySelector('.gabung').onclick = async () => {
    const kode = vr.querySelector('input').value.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!kode) { status.textContent = 'Isi kode room dulu'; return; }
    keluar();
    const n = sesi;
    status.textContent = 'Menyambung...';
    try {
      if (!window.Peer) await muat(CDN + 'peerjs/1.5.4/peerjs.min.js');
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (n !== sesi) return s.getTracks().forEach((t) => t.stop());
      mik = s;
    } catch { status.textContent = 'Mikrofon atau internet tidak bisa dipakai'; return; }
    const host = 'renime-vr-' + kode;
    const pasang = (id) => {
      const p = id ? new window.Peer(id) : new window.Peer();
      peer = p;
      const anggota = new Set();
      p.on('call', (c) => { c.answer(mik); sambung(c); });
      p.on('connection', (k) => {
        k.on('open', () => { k.send([...anggota]); anggota.add(k.peer); });
        k.on('close', () => { anggota.delete(k.peer); suara.delete(k.peer); hitung(); });
      });
      p.on('open', () => {
        if (id) return hitung();
        const k = p.connect(host);
        k.on('data', (lain) => [host, ...lain].forEach((x) => sambung(p.call(x, mik))));
      });
      p.on('error', (e) => {
        if (e.type === 'unavailable-id') { p.destroy(); pasang(); }
        else status.textContent = 'Gangguan sambungan, coba gabung lagi';
      });
    };
    pasang(host);
  };
  vr.querySelector('.bisu').onclick = (e) => {
    if (!mik) return;
    const t = mik.getAudioTracks()[0];
    t.enabled = !t.enabled;
    e.target.textContent = t.enabled ? 'Bisukan mikrofon' : 'Nyalakan mikrofon';
  };
  vr.querySelector('.keluar').onclick = keluar;

  hub.querySelector('.hub').onclick = (e) => {
    const g = e.target.dataset.g;
    if (g === 'radel') radel();
    if (g === 'catur') bukaCatur();
    if (g === 'voice') vr.hidden = false;
  };
  // Game RaDelWish tampil di atas hub
  document.body.appendChild($('modal-game'));
})();
