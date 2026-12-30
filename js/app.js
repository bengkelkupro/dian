/**
 * app.js — Router Instan, Shell Navigasi, Dual Theme (Terang/Gelap), Toast, & Boot 0-Tunggu
 */
(function (w) {
  'use strict';

  var ROUTES = {};
  var Router = {
    seq: 0,
    aktif: '',
    curFn: null,
    daftar: function (id, def) { ROUTES[id] = def; },
    parseHash: function () {
      var h = (window.location.hash || '#/home').replace(/^#\/?/, '');
      var parts = h.split('?');
      var path = parts[0] || 'home';
      var q = {};
      if (parts[1]) {
        parts[1].split('&').forEach(function (pair) {
          var kv = pair.split('=');
          if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
        });
      }
      return { path: path, q: q };
    },
    go: function (hash) {
      var targetId = String(hash || '').replace(/^#\/?/, '').split(/[?\/]/)[0];
      if (!w.Sesi.token || !ROUTES[targetId]) { window.location.hash = hash; return; }
      var homeId = (w.Sesi.me && w.Sesi.me.role === 'Mekanik') ? 'tugas' : 'dashboard';
      if (window.history && window.history.pushState) {
        if (targetId === homeId) {
          window.history.replaceState({ bkBase: true }, '', '#/' + homeId);
        } else if (this.aktif === homeId) {
          window.history.pushState({ bkPage: targetId }, '', hash);
        } else {
          window.history.replaceState({ bkPage: targetId }, '', hash);
        }
        this._anchored = true;
        this.tampilkan(false);
      } else {
        window.location.hash = hash;
      }
    },
    segarkanDiam: w.debounce(function () {
      if (Router.curFn && w.Sesi.token) Router.tampilkan(true);
    }, 120),
    tampilkan: function (diam) {
      var info = this.parseHash();
      var root = document.getElementById('app');

      /* Route Verifikasi QR Publik: #/v/ID-KODE */
      if (info.path.indexOf('v/') === 0) {
        w.ViewsPublik.renderVerifikasi(root, info.path.slice(2));
        return;
      }
      /* Portal Publik Tanpa Login */
      if (info.path === 'home' || info.path === '') { w.ViewsPublik.renderHome(root); return; }
      if (info.path === 'booking' && !w.Sesi.token) { w.ViewsPublik.renderBooking(root); return; }
      if (info.path === 'cek-status') { w.ViewsPublik.renderCekStatus(root, info.q); return; }
      if (info.path === 'login') { w.ViewsPublik.renderLogin(root); return; }

      /* Area Internal Wajib Sesi */
      if (!w.Sesi.token || !w.Sesi.boot) {
        w.ViewsPublik.renderLogin(root);
        return;
      }

      /* Pastikan Shell terpasang */
      if (!document.getElementById('isi')) App.gambarShell();

      var routeId = info.path;
      var homeId = (w.Sesi.me && w.Sesi.me.role === 'Mekanik') ? 'tugas' : 'dashboard';
      if (!ROUTES[routeId]) routeId = homeId;
      this.aktif = routeId;

      /* Revisi #3: Saat tombol Kembali (browser/HP maupun UI) ditekan pada menu apa pun → kembali ke Dashboard */
      if (routeId !== homeId && window.history && window.history.replaceState) {
        var curHash = '#/' + routeId + (Object.keys(info.q).length ? '?' + Object.keys(info.q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(info.q[k]); }).join('&') : '');
        if (!this._anchored) {
          window.history.replaceState({ bkBase: true }, '', '#/' + homeId);
          window.history.pushState({ bkPage: routeId }, '', curHash);
          this._anchored = true;
        } else if (this._lastRoute && this._lastRoute !== homeId && this._lastRoute !== routeId) {
          window.history.replaceState({ bkPage: routeId }, '', curHash);
        }
      } else if (routeId === homeId) {
        this._anchored = true;
      }
      this._lastRoute = routeId;

      var backBtn = document.getElementById('btnBack');
      if (backBtn) backBtn.style.display = (routeId === homeId) ? 'none' : 'inline-flex';

      /* Highlight active nav */
      document.querySelectorAll('.nav-item, .bnav-item').forEach(function (a) {
        var target = (a.getAttribute('href') || '').replace(/^#\//, '');
        a.classList.toggle('active', target === routeId);
      });
      var sb = document.getElementById('sidebar'); if (sb) sb.classList.remove('open');

      var def = ROUTES[routeId];
      var ttl = document.getElementById('topbarTitle');
      if (ttl) ttl.textContent = def.judul || routeId;

      var mySeq = ++this.seq;
      var host = document.getElementById('isi');
      if (!host) return;
      var ctx = {
        el: document.createElement('div'),
        q: info.q,
        basi: function () { return mySeq !== Router.seq; }
      };
      ctx.el.className = 'isi-hal';
      this.curFn = function () { def.render(ctx); };

      /* Tunda skeleton 90 ms agar data dari cache SWR tampil TANPA kedip */
      var skelTimer = null;
      if (!diam) {
        skelTimer = setTimeout(function () {
          if (mySeq === Router.seq && !ctx.done) {
            host.innerHTML = '<div style="display:grid;gap:14px;"><div class="skel" style="height:44px;width:240px;"></div><div class="grid-4"><div class="skel" style="height:96px;"></div><div class="skel" style="height:96px;"></div><div class="skel" style="height:96px;"></div><div class="skel" style="height:96px;"></div></div><div class="skel" style="height:260px;"></div></div>';
          }
        }, 90);
      }

      Promise.resolve(def.render(ctx)).then(function () {
        ctx.done = true;
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        host.innerHTML = '';
        host.appendChild(ctx.el);
      }).catch(function (err) {
        ctx.done = true;
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        host.innerHTML = '<div class="alert-strip bad">' + w.StrukEngine.esc((err && err.message) || 'Gagal memuat halaman.') + '</div>';
      });
    }
  };

  var App = {
    branding: {},
    toast: function (msg, tipe) {
      var wrap = document.getElementById('toastWrap');
      if (!wrap) return;
      var el = document.createElement('div');
      el.className = 'toast ' + (tipe || 'ok');
      el.textContent = msg;
      wrap.appendChild(el);
      setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 200); }, 3200);
    },
    toggleTheme: function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      try { localStorage.setItem('bk_theme', cur); } catch (e) {}
      document.querySelectorAll('[data-act="toggleTheme"]').forEach(function (b) {
        b.innerHTML = w.ikon(cur === 'dark' ? 'sun' : 'moon', 18);
      });
    },
    terapkanBoot: function (boot) {
      w.Sesi.simpanBoot(boot);
      this.branding = boot.branding || {};
      if (boot.struk) {
        w.StrukPrinter.pasang({
          templates: boot.struk.templates,
          server: boot.struk.printer,
          appUrl: this.branding.APP_URL || (window.location.origin + window.location.pathname)
        });
      }
    },
    masukShell: function (boot) {
      this.terapkanBoot(boot);
      var homeHash = boot.me.role === 'Mekanik' ? '#/tugas' : '#/dashboard';
      Router._anchored = true;
      Router._lastRoute = boot.me.role === 'Mekanik' ? 'tugas' : 'dashboard';
      if (window.history && window.history.replaceState) {
        window.history.replaceState({ bkBase: true }, '', homeHash);
        Router.tampilkan();
      } else if (window.location.hash === homeHash) {
        Router.tampilkan();
      } else {
        window.location.hash = homeHash;
      }
      /* Idle prefetch 5 menu teratas peran */
      var pref = (boot.menu || []).slice(0, 5).reduce(function (acc, m) {
        var r = ROUTES[m.id];
        return (r && r.muat) ? acc.concat(r.muat({})) : acc;
      }, []);
      w.Data.prefetch(pref, false);
    },
    gambarShell: function () {
      var boot = w.Sesi.boot || {};
      var me = w.Sesi.me || {};
      var menu = boot.menu || [];
      var badge = boot.badge || {};
      var brand = (boot.branding && boot.branding.NAMA_BENGKEL) || 'BengkelKu Pro';
      var parts = brand.split(' ');
      var bHtml = parts.length > 1 ? w.StrukEngine.esc(parts[0]) + ' <span>' + w.StrukEngine.esc(parts.slice(1).join(' ')) + '</span>' : w.StrukEngine.esc(brand);

      var bnav = menu.slice(0, 4);
      document.getElementById('app').innerHTML =
        '<div class="shell">' +
        '  <aside class="sidebar" id="sidebar">' +
        '    <div class="brand"><div class="brand-logo">' + w.ikon('car', 20) + '</div><div class="brand-txt"><b>' + bHtml + '</b><small>' + w.StrukEngine.esc(me.role || '') + '</small></div></div>' +
        menu.map(function (m) {
          var bg = badge[m.id] ? '<span class="nav-badge">' + badge[m.id] + '</span>' : '';
          return '<a class="nav-item" href="#/' + m.id + '">' + w.ikon(m.icon, 18) + '<span>' + w.StrukEngine.esc(m.label) + '</span>' + bg + '</a>';
        }).join('') +
        '    <div class="sidebar-foot">' +
        '      <a class="nav-item" href="#/home">' + w.ikon('home', 18) + '<span>Portal Publik</span></a>' +
        '      <button class="nav-item" id="btnLogout" style="background:none;border:0;width:100%;cursor:pointer;color:#FCA5A5;">' + w.ikon('logout', 18) + '<span>Keluar</span></button>' +
        '    </div>' +
        '  </aside>' +
        '  <div class="main-col">' +
        '    <header class="topbar">' +
        '      <button class="icon-btn burger-btn" id="burgerBtn">' + w.ikon('menu', 18) + '</button>' +
        '      <button class="btn sm ghost" id="btnBack" title="Kembali ke Dashboard" style="display:none;padding:0 10px;">' + w.ikon('arrowLeft', 18) + '<span>Kembali</span></button>' +
        '      <div class="topbar-title" id="topbarTitle">Dashboard</div>' +
        (me.role !== 'Mekanik' ? '<form class="topbar-search" id="globalSearch">' + w.ikon('search', 16, 'muted') + '<input id="gsInput" placeholder="Cari Nopol / SPK..."></form>' : '') +
        '      <div class="topbar-actions">' +
        '        <button class="icon-btn" id="btnRefresh" title="Segarkan data">' + w.ikon('refresh', 17) + '</button>' +
        '        <button class="icon-btn" data-act="toggleTheme" title="Ganti mode terang/gelap">' + w.ikon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon', 18) + '</button>' +
        '        <div class="user-chip"><div class="avatar">' + w.StrukEngine.esc((me.nama || 'U').charAt(0).toUpperCase()) + '</div><span class="u-name">' + w.StrukEngine.esc(me.nama || '') + '</span></div>' +
        '      </div>' +
        '    </header>' +
        '    <main class="content" id="isi"></main>' +
        '  </div>' +
        '  <nav class="bottom-nav">' +
        bnav.map(function (m) {
          return '<a class="bnav-item" href="#/' + m.id + '">' + w.ikon(m.icon, 20) + '<span>' + w.StrukEngine.esc(m.label.split(' ')[0]) + '</span></a>';
        }).join('') +
        '  </nav>' +
        '</div>';

      document.getElementById('burgerBtn').onclick = function () { document.getElementById('sidebar').classList.toggle('open'); };
      document.getElementById('btnBack').onclick = function () {
        var homeHash = (w.Sesi.me && w.Sesi.me.role === 'Mekanik') ? '#/tugas' : '#/dashboard';
        if (window.history && window.history.replaceState) {
          window.history.replaceState({ bkBase: true }, '', homeHash);
          Router._anchored = true;
          Router.tampilkan(false);
        } else {
          window.location.hash = homeHash;
        }
      };
      document.getElementById('btnLogout').onclick = function () {
        w.T('auth.logout', {}, { diam: true }).catch(function () {});
        Router._anchored = false;
        Router._lastRoute = '';
        w.Sesi.hapus();
        window.location.hash = '#/login';
      };
      document.getElementById('btnRefresh').onclick = function () {
        w.Data.epoch++;
        Object.keys(w.Data.c).forEach(function (k) { w.Data.c[k].basi = true; w.Data.c[k].tulis = true; });
        Router.tampilkan(false);
        App.toast('Data disegarkan', 'info');
      };
      var gs = document.getElementById('globalSearch');
      if (gs) gs.onsubmit = function (e) {
        e.preventDefault();
        var v = document.getElementById('gsInput').value.trim();
        window.location.hash = '#/spk' + (v ? '?cari=' + encodeURIComponent(v) : '');
      };
    },
    onAuthExpired: function (msg) {
      App.toast(msg, 'warn');
      window.location.hash = '#/login';
    },
    downloadCsv: function (filename, headers, rows) {
      var csv = [headers.join(',')].concat(rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
      })).join('\n');
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    }
  };

  /* Intercept klik tautan internal agar tombol Back browser/HP selalu kembali ke Dashboard */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || !w.Sesi.token || a.target === '_blank') return;
    var href = a.getAttribute('href');
    var targetId = href.slice(2).split(/[?\/]/)[0];
    if (!ROUTES[targetId]) return;
    var homeId = (w.Sesi.me && w.Sesi.me.role === 'Mekanik') ? 'tugas' : 'dashboard';
    e.preventDefault();
    if (targetId === homeId) {
      if (window.history && window.history.replaceState) {
        window.history.replaceState({ bkBase: true }, '', '#/' + homeId);
        Router._anchored = true;
        Router.tampilkan(false);
      } else {
        window.location.hash = '#/' + homeId;
      }
      return;
    }
    if (window.history && window.history.pushState) {
      if (Router.aktif === homeId) {
        window.history.pushState({ bkPage: targetId }, '', href);
      } else {
        window.history.replaceState({ bkPage: targetId }, '', href);
      }
      Router._anchored = true;
      Router.tampilkan(false);
    } else {
      window.location.hash = href;
    }
  });

  /* Delegasi klik tema global */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-act="toggleTheme"]');
    if (btn) App.toggleTheme();
  });

  /* Prefetch niat: kursor / sentuhan / fokus mendekati menu → ambil data segera */
  var niatLast = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a || !w.Sesi.token) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var d = ROUTES[id];
      if (!d || !d.muat || Date.now() - (niatLast[id] || 0) < 30000) return;
      niatLast[id] = Date.now();
      w.Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  /* Registrasi seluruh halaman aplikasi */
  Router.daftar('dashboard',  { judul: 'Dashboard Ringkasan', muat: function () { return [['dash.data', {}]]; }, render: function (c) { return w.ViewsBengkel.renderDashboard(c); } });
  Router.daftar('booking',    { judul: 'Antrean Booking', muat: function () { return [['booking.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderBookingAdmin(c); } });
  Router.daftar('spk',        { judul: 'SPK & Antrean Kerja', muat: function () { return [['spk.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderSpk(c); } });
  Router.daftar('tugas',      { judul: 'Tugas Saya (Mekanik)', muat: function () { return [['spk.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderMekanik(c); } });
  Router.daftar('kasir',      { judul: 'Kasir & Pembayaran', muat: function () { return [['kasir.list', { mode: 'siap' }]]; }, render: function (c) { return w.ViewsBengkel.renderKasir(c); } });
  Router.daftar('pelanggan',  { judul: 'Pelanggan & Kendaraan', muat: function () { return [['pelanggan.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderPelanggan(c); } });
  Router.daftar('sparepart',  { judul: 'Sparepart & Stok', muat: function () { return [['part.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderSparepart(c); } });
  Router.daftar('reminder',   { judul: 'Pengingat Servis', muat: function () { return [['reminder.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderReminder(c); } });
  Router.daftar('keuangan',   { judul: 'Keuangan & Laba Rugi', muat: function () { return [['keuangan.report', {}]]; }, render: function (c) { return w.ViewsBengkel.renderKeuangan(c); } });
  Router.daftar('gaji',       { judul: 'Penggajian & Komisi', muat: function () { return [['gaji.list', {}]]; }, render: function (c) { return w.ViewsBengkel.renderGaji(c); } });
  Router.daftar('notif',      { judul: 'WhatsApp & Notifikasi', render: function (c) { return w.ViewsNotifCrm.renderNotif(c); } });
  Router.daftar('crm',        { judul: 'CRM Kontak', muat: function () { return [['crm.stats', {}]]; }, render: function (c) { return w.ViewsNotifCrm.renderCrm(c); } });
  Router.daftar('struk',      { judul: 'Desain Struk & Printer', render: function (c) { return w.ViewsBengkel.renderStrukAdmin(c); } });
  Router.daftar('pengaturan', { judul: 'Pengaturan Bengkel', render: function (c) { return w.ViewsBengkel.renderPengaturan(c); } });

  w.Router = Router;
  w.App = App;

  /* Inisialisasi Tema & F5 0-Tunggu (gas-scale-turbo2 §4.3) */
  try {
    var savedTheme = localStorage.getItem('bk_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
  } catch (e) {}

  w.Sesi.pulihkan();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }

  /* Paksa event popstate di area internal kembali ke Dashboard bila keluar dari sub-menu */
  window.addEventListener('hashchange', function () { Router.tampilkan(false); });
  window.addEventListener('popstate', function () {
    if (!w.Sesi.token) return;
    var info = Router.parseHash();
    if (info.path === 'home' || info.path === 'login' || info.path === 'cek-status' || info.path.indexOf('v/') === 0) return;
    var homeId = (w.Sesi.me && w.Sesi.me.role === 'Mekanik') ? 'tugas' : 'dashboard';
    if (Router.aktif && Router.aktif !== homeId && info.path !== homeId && ROUTES[info.path]) {
      window.history.replaceState({ bkBase: true }, '', '#/' + homeId);
      Router.tampilkan(false);
    }
  });

  var bootLama = w.Sesi.bootTersimpan();
  if (w.Sesi.token && bootLama) {
    App.terapkanBoot(bootLama);
    w.Data.pulihkanSesi();
    if (!window.location.hash || window.location.hash === '#/login') {
      window.location.hash = w.Sesi.me.role === 'Mekanik' ? '#/tugas' : '#/dashboard';
    } else {
      Router.tampilkan(false);
    }
    /* Revalidasi boot di latar belakang */
    w.API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (w.hashData(b) !== w.hashData(bootLama)) { App.terapkanBoot(b); App.gambarShell(); Router.tampilkan(true); }
    }).catch(function () {});
  } else {
    Router.tampilkan(false);
  }
})(window);
