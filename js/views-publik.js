/**
 * views-publik.js — Portal Pelanggan (CarNest-inspired) & Gerbang Login Staf
 * Halaman: Login • Beranda Publik • Booking Online • Cek Status Servis • Verifikasi QR
 */
(function (w) {
  'use strict';
  var rp = function (n) { return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'); };
  var esc = function (s) { return w.StrukEngine.esc(s); };
  var badgeCls = function (st) {
    return st === 'Antre' ? 'st-antre' : st === 'Dikerjakan' ? 'st-dikerjakan'
      : st === 'Menunggu Sparepart' ? 'st-menunggu' : st === 'Selesai' ? 'st-selesai'
      : st === 'Dibayar' ? 'st-dibayar' : 'st-antre';
  };

  function carSvgHero() {
    return '<svg viewBox="0 0 360 150" width="100%" style="max-width:340px;position:relative;z-index:1;" aria-hidden="true">' +
      '<defs><linearGradient id="carBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#1E40AF"/><stop offset="55%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#F97316"/></linearGradient></defs>' +
      '<path d="M40 96 C62 96 76 58 118 46 L216 44 C252 44 278 68 296 84 L328 90 C338 92 342 100 338 110 L328 114 L38 114 C28 114 26 100 40 96 Z" fill="#0B1526" stroke="url(#carBody)" stroke-width="3.5"/>' +
      '<path d="M116 54 L208 53 C232 53 252 68 264 82 L94 82 C100 66 108 56 116 54 Z" fill="rgba(59,130,246,0.22)" stroke="#3B82F6" stroke-width="1.5"/>' +
      '<circle cx="96" cy="114" r="24" fill="#08111F" stroke="#3B82F6" stroke-width="4"/><circle cx="96" cy="114" r="10" fill="#1E3A5F"/>' +
      '<circle cx="268" cy="114" r="24" fill="#08111F" stroke="#3B82F6" stroke-width="4"/><circle cx="268" cy="114" r="10" fill="#1E3A5F"/>' +
      '<path d="M306 94 L330 96 L326 103 L302 100 Z" fill="#60A5FA"/>' +
      '<path d="M38 98 L56 96 L56 103 L38 104 Z" fill="#F97316"/>' +
      '</svg>';
  }

  function renderPubHeader(active) {
    var b = (w.App && w.App.branding) || {};
    var nama = b.NAMA_BENGKEL || 'BengkelKu Pro';
    var parts = nama.split(' ');
    var brandHtml = parts.length > 1 ? esc(parts[0]) + ' <span>' + esc(parts.slice(1).join(' ')) + '</span>' : esc(nama);
    return '<header class="pub-header">' +
      '<a href="#/home" style="display:flex;align-items:center;gap:10px;">' +
      '  <div class="brand-logo">' + w.ikon('car', 20) + '</div>' +
      '  <div class="brand-txt"><b style="color:var(--ink);">' + brandHtml + '</b><small>Portal Pelanggan</small></div>' +
      '</a>' +
      '<div class="row">' +
      '  <button class="icon-btn" data-act="toggleTheme" title="Ganti tema">' + w.ikon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon', 18) + '</button>' +
      '  <a class="btn sm navy pill" href="#/login">' + w.ikon('user', 15) + ' Staf</a>' +
      '</div></header>' +
      '<nav class="bottom-nav">' +
      '  <a class="bnav-item ' + (active === 'home' ? 'active' : '') + '" href="#/home">' + w.ikon('home', 20) + '<span>Beranda</span></a>' +
      '  <a class="bnav-item ' + (active === 'booking' ? 'active' : '') + '" href="#/booking">' + w.ikon('calendar', 20) + '<span>Booking</span></a>' +
      '  <a class="bnav-item ' + (active === 'cek-status' ? 'active' : '') + '" href="#/cek-status">' + w.ikon('search', 20) + '<span>Cek Status</span></a>' +
      '  <a class="bnav-item" href="#/login">' + w.ikon('user', 20) + '<span>Staf</span></a>' +
      '</nav>';
  }

  /* 1. Halaman Login Staf (CarNest Screen 1) */
  function renderLogin(root) {
    w.API.hangatkan('admin');
    root.innerHTML =
      '<div class="auth-bg"><div class="auth-card">' +
      '  <div class="auth-logo">' +
      '    ' + carSvgHero() +
      '    <h1>BengkelKu <span>Pro</span></h1>' +
      '    <p style="margin:0;color:#94A3B8;font-size:13.5px;">Sistem Manajemen Bengkel Mobil Terpadu</p>' +
      '  </div>' +
      '  <div id="gLoginWrap" style="display:grid;gap:8px;justify-items:center;">' +
      '    <div id="gBtnHost" style="min-height:44px;display:flex;align-items:center;justify-content:center;width:100%;"></div>' +
      '    <small id="gHint" style="color:#94A3B8;font-size:12px;text-align:center;">Masuk cepat dengan akun Gmail yang terdaftar.</small>' +
      '  </div>' +
      '  <div style="display:flex;align-items:center;gap:10px;color:#64748B;font-size:12px;">' +
      '    <span style="flex:1;height:1px;background:rgba(255,255,255,0.12);"></span>' +
      '    <span>atau username &amp; sandi</span>' +
      '    <span style="flex:1;height:1px;background:rgba(255,255,255,0.12);"></span>' +
      '  </div>' +
      '  <form id="loginForm" style="display:grid;gap:12px;">' +
      '    <div class="field"><label style="color:#CBD5E1;">Username</label><input class="input" id="lgUser" placeholder="owner / admin / budi / darurat" required autocomplete="username"></div>' +
      '    <div class="field"><label style="color:#CBD5E1;">Kata Sandi</label><input class="input" id="lgPass" type="password" placeholder="Masukkan kata sandi" required autocomplete="current-password"></div>' +
      '    <div id="lgErr" class="err-msg"></div>' +
      '    <button class="btn primary lg pill block" type="submit" id="lgBtn">Masuk ke Sistem ' + w.ikon('arrowRight', 18) + '</button>' +
      '  </form>' +
      '  <div style="text-align:center;border-top:1px solid rgba(255,255,255,0.1);padding-top:14px;display:grid;gap:10px;">' +
      '    <a class="btn pill block" style="background:transparent;border-color:#3B82F6;color:#93C5FD;" href="#/home">Booking Online / Cek Status Servis</a>' +
      '    <small style="color:#64748B;">Khusus Owner, Admin/Kasir & Mekanik</small>' +
      '  </div>' +
      '</div></div>';

    var err = root.querySelector('#lgErr');
    var gHost = root.querySelector('#gBtnHost');
    var gHint = root.querySelector('#gHint');

    function selesaiLogin(res) {
      w.Sesi.simpan(res.data.token, res.data.me);
      var bootRes = res.sesudah && res.sesudah[0];
      if (bootRes && bootRes.ok) {
        w.App.masukShell(bootRes.data);
      } else {
        w.T('auth.boot', {}).then(function (b) { w.App.masukShell(b); });
      }
    }

    function onGoogleCredential(resp) {
      if (!resp || !resp.credential) return;
      err.textContent = '';
      if (gHint) gHint.textContent = 'Memverifikasi akun Gmail...';
      w.Data.hapusSemua();
      w.T('auth.google', { idToken: resp.credential }, {
        lengkap: true,
        sesudah: [['auth.boot', {}]]
      }).then(selesaiLogin).catch(function (ex) {
        err.textContent = ex.message;
        if (gHint) gHint.textContent = 'Masuk cepat dengan akun Gmail yang terdaftar.';
      });
    }

    function initGis(clientId, retry) {
      retry = retry || 0;
      if (!gHost || !document.body.contains(gHost)) return;
      if (w.google && w.google.accounts && w.google.accounts.id) {
        try {
          w.google.accounts.id.initialize({
            client_id: clientId,
            callback: onGoogleCredential,
            auto_select: false,
            cancel_on_tap_outside: true
          });
          gHost.innerHTML = '';
          w.google.accounts.id.renderButton(gHost, {
            type: 'standard',
            theme: 'filled_blue',
            size: 'large',
            text: 'signin_with',
            shape: 'pill',
            width: Math.min(340, Math.max(240, gHost.clientWidth || 320)),
            logo_alignment: 'left'
          });
        } catch (ex) {
          gHost.innerHTML = '<small style="color:#FCA5A5;">Gagal memuat tombol Gmail: ' + esc(ex.message) + '</small>';
        }
      } else if (retry < 15) {
        setTimeout(function () { initGis(clientId, retry + 1); }, 350);
      } else {
        gHost.innerHTML = '<div class="alert-strip warn" style="width:100%;justify-content:center;font-size:12px;">Skrip Google Sign-In tidak dapat dimuat (cek koneksi internet).</div>';
      }
    }

    w.Q('auth.config', {}, { ttl: 60000 }).then(function (cfg) {
      var cid = (cfg && cfg.googleClientId) || '';
      if (!gHost || !document.body.contains(gHost)) return;
      if (!cid) {
        gHost.innerHTML = '<button type="button" class="btn pill block" disabled style="background:#1E293B;border-color:#334155;color:#94A3B8;cursor:not-allowed;">Masuk dengan Gmail (Belum Diaktifkan Owner)</button>';
        if (gHint) gHint.innerHTML = 'Owner: aktifkan login Gmail lewat menu <b>Pengaturan → Login Gmail</b>.';
        return;
      }
      initGis(cid, 0);
    }).catch(function () {
      if (gHint) gHint.textContent = 'Gunakan username & kata sandi jika koneksi Google belum siap.';
    });

    root.querySelector('#loginForm').onsubmit = function (e) {
      e.preventDefault();
      var u = root.querySelector('#lgUser').value.trim();
      var p = root.querySelector('#lgPass').value;
      var btn = root.querySelector('#lgBtn');
      err.textContent = '';
      btn.disabled = true; btn.textContent = 'Memeriksa akun...';
      w.Data.hapusSemua();
      /* gas-scale-turbo2: Login + boot dalam 1 panggilan HTTP (_sesudah)! */
      w.T('auth.login', { username: u, password: p }, {
        lengkap: true,
        sesudah: [['auth.boot', {}]]
      }).then(selesaiLogin).catch(function (ex) {
        err.textContent = ex.message;
        btn.disabled = false;
        btn.innerHTML = 'Masuk ke Sistem ' + w.ikon('arrowRight', 18);
      });
    };
  }

  /* 2. Beranda Portal Pelanggan (CarNest Screen 2) */
  function renderHome(root) {
    root.innerHTML = renderPubHeader('home') + '<main class="pub-main">' +
      '<form id="homeSearch" class="topbar-search" style="display:flex;max-width:none;height:48px;background:var(--surface);">' +
      w.ikon('search', 18, 'muted') +
      '<input id="hsNopol" placeholder="Cari status servis: ketik Nomor Polisi (mis. B 1234 ABC)...">' +
      '<button class="btn sm primary pill" type="submit">Cek</button></form>' +
      '<section class="hero-banner">' +
      '  <div>' +
      '    <h1>Servis Mobil <span>Lebih Cepat</span> & Transparan</h1>' +
      '    <p>Booking jadwal tanpa antre, pantau progres mobil secara langsung dari HP, dan terima estimasi biaya transparan sebelum dikerjakan.</p>' +
      '    <div class="row">' +
      '      <a class="btn primary lg pill" href="#/booking">Booking Servis ' + w.ikon('arrowRight', 18) + '</a>' +
      '      <a class="btn lg pill" style="background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.28);color:#fff;" href="#/cek-status">Cek Status</a>' +
      '    </div>' +
      '  </div>' +
      '  <div class="hero-car-art">' + carSvgHero() + '</div>' +
      '</section>' +
      '<section class="quick-grid">' +
      '  <a class="quick-tile accent" href="#/booking"><div class="qt-ico">' + w.ikon('calendar', 20) + '</div><span>Booking Online</span></a>' +
      '  <a class="quick-tile" href="#/cek-status"><div class="qt-ico">' + w.ikon('search', 20) + '</div><span>Cek Status</span></a>' +
      '  <a class="quick-tile" id="qtWa" href="#/home"><div class="qt-ico">' + w.ikon('phone', 20) + '</div><span>Hubungi WA</span></a>' +
      '  <a class="quick-tile" id="qtJam" href="#/home"><div class="qt-ico">' + w.ikon('clock', 20) + '</div><span>Jam Buka</span></a>' +
      '  <a class="quick-tile" id="qtMap" href="#/home"><div class="qt-ico">' + w.ikon('mapPin', 20) + '</div><span>Lokasi</span></a>' +
      '</section>' +
      '<section class="card">' +
      '  <div class="card-h"><h3>Layanan Unggulan & Estimasi Tarif Jasa</h3><a href="#/booking" style="color:var(--accent);font-size:13px;font-weight:700;">Booking Sekarang &gt;</a></div>' +
      '  <div id="pubServices" class="grid-3"><div class="skel" style="height:82px;"></div><div class="skel" style="height:82px;"></div><div class="skel" style="height:82px;"></div></div>' +
      '</section>' +
      '<section id="pubInfo" class="card muted" style="font-size:13.5px;"></section>' +
      '</main>';

    root.querySelector('#homeSearch').onsubmit = function (e) {
      e.preventDefault();
      var np = root.querySelector('#hsNopol').value.trim();
      window.location.hash = '#/cek-status' + (np ? '?nopol=' + encodeURIComponent(np) : '');
    };

    Promise.all([w.Q('public.config', {}), w.Q('public.services', {})]).then(function (arr) {
      var cfg = arr[0] || {};
      var svcs = arr[1] || [];
      if (w.App) w.App.branding = cfg;
      var elInfo = root.querySelector('#pubInfo');
      if (elInfo) elInfo.innerHTML = '<b>' + esc(cfg.NAMA_BENGKEL || 'BengkelKu Pro') + '</b> · ' + esc(cfg.ALAMAT_BENGKEL || '') + '<br>Jam operasional: ' + esc(cfg.JAM_OPERASIONAL || 'Senin - Sabtu');
      var qtWa = root.querySelector('#qtWa');
      if (qtWa && cfg.NO_WA_BENGKEL) qtWa.onclick = function (e) { e.preventDefault(); w.StrukPrinter.bukaWa(cfg.NO_WA_BENGKEL, 'Halo ' + (cfg.NAMA_BENGKEL || 'BengkelKu Pro') + ', saya ingin tanya informasi servis mobil.'); };
      var qtMap = root.querySelector('#qtMap');
      if (qtMap && cfg.MAPS_URL) { qtMap.href = cfg.MAPS_URL; qtMap.target = '_blank'; }
      var qtJam = root.querySelector('#qtJam');
      if (qtJam) qtJam.onclick = function (e) { e.preventDefault(); w.App.toast('Jam Buka: ' + (cfg.JAM_OPERASIONAL || '08:00 - 17:00 WIB'), 'info'); };
      var box = root.querySelector('#pubServices');
      if (box) box.innerHTML = svcs.length ? svcs.map(function (s) {
        return '<div class="card hoverable" style="padding:14px;display:grid;gap:4px;">' +
          '<span class="badge st-dikerjakan no-dot" style="width:fit-content;">' + esc(s.kategori || 'Servis') + '</span>' +
          '<b style="font-size:15px;">' + esc(s.nama_jasa) + '</b>' +
          '<span class="tabular" style="color:var(--accent);font-weight:800;">Mulai ' + rp(s.harga_jasa) + '</span></div>';
      }).join('') : '<div class="empty"><small>Katalog jasa belum tersedia.</small></div>';
    }).catch(function () {});
  }

  /* 3. Booking Online Publik */
  function renderBooking(root) {
    var today = new Date().toISOString().slice(0, 10);
    var selectedSlot = '';
    root.innerHTML = renderPubHeader('booking') + '<main class="pub-main" style="max-width:700px;">' +
      '<div class="page-head"><div><h1>Booking Servis Online</h1><p>Pilih jadwal yang tersedia agar mobil langsung ditangani tanpa antre lama.</p></div></div>' +
      '<div id="bkResult"></div>' +
      '<form id="bkForm" class="card" style="display:grid;gap:14px;">' +
      '  <div class="field"><label>Tanggal Kedatangan</label><input class="input" type="date" id="bkTgl" value="' + today + '" min="' + today + '" required></div>' +
      '  <div class="field"><label>Pilih Slot Jam Tersedia</label><div class="slot-grid" id="bkSlots"><div class="skel" style="height:48px;"></div><div class="skel" style="height:48px;"></div><div class="skel" style="height:48px;"></div></div></div>' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>Nama Lengkap *</label><input class="input" id="bkNama" required placeholder="Nama Anda"></div>' +
      '    <div class="field"><label>No. WhatsApp *</label><input class="input" id="bkWa" required placeholder="0812xxxxxxxx" inputmode="tel"></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>Email (opsional)</label><input class="input" type="email" id="bkEmail" placeholder="email@contoh.com"></div>' +
      '    <div class="field"><label>Nomor Polisi *</label><input class="input" id="bkNopol" required placeholder="B 1234 ABC" style="text-transform:uppercase;font-weight:700;"></div>' +
      '  </div>' +
      '  <div class="field"><label>Merk & Model Mobil *</label><input class="input" id="bkMerk" required placeholder="Toyota Avanza 2021"></div>' +
      '  <div class="field"><label>Keluhan / Jenis Servis *</label><textarea class="textarea" id="bkKeluhan" required placeholder="Contoh: Ganti oli, rem berdecit, atau servis berkala 40.000 KM"></textarea></div>' +
      '  <div id="bkErr" class="err-msg"></div>' +
      '  <button class="btn primary lg pill block" type="submit" id="bkSubmit">Kirim Booking Servis ' + w.ikon('arrowRight', 18) + '</button>' +
      '</form></main>';

    function loadSlots() {
      var tgl = root.querySelector('#bkTgl').value;
      var box = root.querySelector('#bkSlots');
      selectedSlot = '';
      box.innerHTML = '<div class="skel" style="height:48px;"></div><div class="skel" style="height:48px;"></div><div class="skel" style="height:48px;"></div>';
      w.Q('public.bookingSlots', { tanggal: tgl }, { ttl: 10000 }).then(function (r) {
        box.innerHTML = (r.slots || []).map(function (s) {
          return '<button type="button" class="slot-btn" data-jam="' + s.jam + '"' + (s.penuh ? ' disabled' : '') + '>' +
            '<span>' + s.jam + '</span><small>' + (s.penuh ? 'Penuh' : 'Sisa ' + s.sisa) + '</small></button>';
        }).join('');
        box.querySelectorAll('.slot-btn').forEach(function (b) {
          b.onclick = function () {
            box.querySelectorAll('.slot-btn').forEach(function (x) { x.classList.remove('active'); });
            b.classList.add('active');
            selectedSlot = b.getAttribute('data-jam');
          };
        });
      }).catch(function (e) { box.innerHTML = '<div class="err-msg">' + esc(e.message) + '</div>'; });
    }
    root.querySelector('#bkTgl').onchange = loadSlots;
    loadSlots();

    root.querySelector('#bkForm').onsubmit = function (e) {
      e.preventDefault();
      var err = root.querySelector('#bkErr');
      if (!selectedSlot) { err.textContent = 'Silakan pilih salah satu slot jam yang tersedia.'; return; }
      err.textContent = '';
      var btn = root.querySelector('#bkSubmit');
      btn.disabled = true; btn.textContent = 'Mengirim booking...';
      w.T('public.bookingSubmit', {
        nama_pelanggan: root.querySelector('#bkNama').value.trim(),
        no_wa: root.querySelector('#bkWa').value.trim(),
        email: root.querySelector('#bkEmail').value.trim(),
        nopol: root.querySelector('#bkNopol').value.trim().toUpperCase(),
        merk_model: root.querySelector('#bkMerk').value.trim(),
        tanggal_booking: root.querySelector('#bkTgl').value,
        slot_jam: selectedSlot,
        keluhan: root.querySelector('#bkKeluhan').value.trim()
      }).then(function (res) {
        root.querySelector('#bkForm').style.display = 'none';
        var bWa = (w.App && w.App.branding && w.App.branding.NO_WA_BENGKEL) || '';
        root.querySelector('#bkResult').innerHTML =
          '<div class="card" style="text-align:center;display:grid;gap:14px;border-color:var(--ok);">' +
          '<div style="width:60px;height:60px;border-radius:50%;background:var(--ok-bg);color:var(--ok-ink);display:grid;place-items:center;margin:0 auto;">' + w.ikon('check', 30) + '</div>' +
          '<h2>Booking Berhasil Diterima!</h2>' +
          '<div style="font-size:26px;font-weight:800;color:var(--accent);letter-spacing:0.06em;">' + esc(res.kode_booking) + '</div>' +
          '<p class="muted" style="margin:0;">Kendaraan <b>' + esc(res.nopol) + '</b> dijadwalkan pada <b>' + esc(res.tanggal) + ' pukul ' + esc(res.slot) + '</b>.</p>' +
          '<div class="row" style="justify-content:center;">' +
          '  <button class="btn success pill" id="bkWaConfirm">' + w.ikon('send', 16) + ' Konfirmasi ke WA Bengkel</button>' +
          '  <a class="btn pill" href="#/home">Kembali ke Beranda</a>' +
          '</div></div>';
        root.querySelector('#bkWaConfirm').onclick = function () {
          w.StrukPrinter.bukaWa(bWa, 'Halo BengkelKu Pro, saya sudah booking online:\nKode: ' + res.kode_booking + '\nNopol: ' + res.nopol + '\nJadwal: ' + res.tanggal + ' ' + res.slot);
        };
      }).catch(function (ex) {
        err.textContent = ex.message;
        btn.disabled = false; btn.innerHTML = 'Kirim Booking Servis ' + w.ikon('arrowRight', 18);
      });
    };
  }

  /* 4. Cek Status Servis Publik (CarNest Screen 3) */
  function renderCekStatus(root, query) {
    var initNopol = (query && query.nopol) || '';
    root.innerHTML = renderPubHeader('cek-status') + '<main class="pub-main" style="max-width:740px;">' +
      '<div class="page-head"><div><h1>Cek Status Servis</h1><p>Masukkan Nomor Polisi dan Kode Unik (6 karakter pada SPK/nota) tanpa perlu login.</p></div></div>' +
      '<form id="csForm" class="card" style="display:grid;gap:12px;">' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>Nomor Polisi</label><input class="input" id="csNopol" value="' + esc(initNopol) + '" placeholder="B 1234 ABC" style="text-transform:uppercase;font-weight:700;height:48px;" required></div>' +
      '    <div class="field"><label>Kode Unik SPK</label><input class="input" id="csKode" placeholder="Contoh: K9M2PX" style="text-transform:uppercase;font-weight:700;letter-spacing:0.08em;height:48px;" required></div>' +
      '  </div>' +
      '  <button class="btn primary lg pill block" type="submit">Cek Progres Kendaraan ' + w.ikon('arrowRight', 18) + '</button>' +
      '</form>' +
      '<div id="csOut"></div></main>';

    root.querySelector('#csForm').onsubmit = function (e) {
      e.preventDefault();
      var out = root.querySelector('#csOut');
      out.innerHTML = '<div class="skel" style="height:220px;"></div>';
      w.Q('public.cekStatus', {
        nopol: root.querySelector('#csNopol').value.trim().toUpperCase(),
        kode_unik: root.querySelector('#csKode').value.trim().toUpperCase()
      }, { paksa: true }).then(function (r) {
        if (!r || !r.ditemukan) {
          out.innerHTML = '<div class="card empty"><div class="e-ico">' + w.ikon('search', 24) + '</div><b>Data Tidak Ditemukan</b><p style="margin:0;">' + esc((r && r.pesan) || 'Periksa kembali Nomor Polisi dan Kode Unik Anda.') + '</p></div>';
          return;
        }
        var steps = ['Antre', 'Dikerjakan', 'Menunggu Sparepart', 'Selesai', 'Dibayar'];
        var idxCur = steps.indexOf(r.status);
        var bWa = (w.App && w.App.branding && w.App.branding.NO_WA_BENGKEL) || '';
        out.innerHTML =
          '<div class="card" style="display:grid;gap:16px;">' +
          '  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">' +
          '    <div><span class="nopol-tag">' + esc(r.nopol) + '</span><h2 style="margin-top:8px;">' + esc(r.mobil || 'Kendaraan Servis') + '</h2><small class="muted">Masuk: ' + esc(r.tanggal_masuk) + '</small></div>' +
          '    <span class="badge ' + badgeCls(r.status) + '" style="font-size:13px;padding:6px 14px;">' + esc(r.status) + '</span>' +
          '  </div>' +
          '  <div class="spec-strip">' +
          '    <div class="spec-tile"><small>No. SPK</small><b>' + esc(r.no_spk) + '</b></div>' +
          '    <div class="spec-tile"><small>Kilometer</small><b>' + Number(r.km_masuk || 0).toLocaleString('id-ID') + ' KM</b></div>' +
          '    <div class="spec-tile"><small>Mekanik</small><b>' + esc(r.mekanik) + '</b></div>' +
          '    <div class="spec-tile"><small>Estimasi</small><b>' + (r.estimasi_disetujui ? 'Disetujui' : 'Menunggu') + '</b></div>' +
          '  </div>' +
          '  <div style="background:var(--surface-2);padding:12px 14px;border-radius:12px;border:1px solid var(--border);">' +
          '    <small class="muted" style="font-weight:700;">KELUHAN</small><div>' + esc(r.keluhan) + '</div>' +
          (r.catatan_mekanik ? '<small class="muted" style="font-weight:700;display:block;margin-top:8px;">CATATAN MEKANIK</small><div>' + esc(r.catatan_mekanik) + '</div>' : '') +
          '  </div>' +
          '  <div class="timeline">' + steps.map(function (st, i) {
            var cls = (i < idxCur || r.status === 'Dibayar') ? 'done' : (i === idxCur ? 'cur' : '');
            return '<div class="tl-step ' + cls + '"><div class="tl-dot">' + (cls === 'done' ? w.ikon('check', 13) : '') + '</div><div><b>' + esc(st) + '</b></div></div>';
          }).join('') + '</div>' +
          (r.items && r.items.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Uraian</th><th class="text-right">Qty</th><th class="text-right">Subtotal</th></tr></thead><tbody>' +
            r.items.map(function (it) { return '<tr><td>' + esc(it.nama_item) + '</td><td class="text-right tabular">' + it.qty + '</td><td class="text-right tabular">' + rp(it.subtotal) + '</td></tr>'; }).join('') +
            '</tbody></table></div>' : '') +
          '  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border);">' +
          '    <div><small class="muted">Total Estimasi / Tagihan</small><div style="font-size:22px;font-weight:800;color:var(--accent);" class="tabular">' + rp(r.total_akhir) + '</div></div>' +
          '    <button class="btn success pill lg" id="csWa">' + w.ikon('send', 16) + ' Hubungi Bengkel (WA)</button>' +
          '  </div></div>';
        root.querySelector('#csWa').onclick = function () {
          w.StrukPrinter.bukaWa(bWa, 'Halo BengkelKu Pro, saya ingin menanyakan progres SPK ' + r.no_spk + ' (' + r.nopol + ').');
        };
      }).catch(function (ex) {
        out.innerHTML = '<div class="alert-strip bad">' + esc(ex.message) + '</div>';
      });
    };
  }

  /* 5. Halaman Verifikasi Nota QR (#/v/ID-KODE) */
  function renderVerifikasi(root, kodeFull) {
    root.innerHTML = renderPubHeader('') + '<main class="pub-main"><div id="vfBox" class="skel" style="height:260px;max-width:480px;margin:20px auto;width:100%;"></div></main>';
    w.Q('verifikasi', { kode: kodeFull }, { paksa: true }).then(function (r) {
      w.StrukUI.verifikasi(root.querySelector('#vfBox'), r, (w.App && w.App.branding && w.App.branding.NAMA_BENGKEL) || 'BengkelKu Pro');
    }).catch(function (e) {
      root.querySelector('#vfBox').innerHTML = '<div class="alert-strip bad">' + esc(e.message) + '</div>';
    });
  }

  w.ViewsPublik = { renderLogin: renderLogin, renderHome: renderHome, renderBooking: renderBooking, renderCekStatus: renderCekStatus, renderVerifikasi: renderVerifikasi, carSvgHero: carSvgHero };
})(window);
