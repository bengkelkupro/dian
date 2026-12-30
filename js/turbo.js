/**
 * turbo.js — Mesin Kecepatan Frontend (gas-scale-turbo2)
 * API text/plain anti-CORS • Retry BACA/SERVER_BUSY • SWR 30 dtk • Batcher ≤10
 * Epoch Write Fence • Prefetch Idle & Intent • sessionStorage F5 0-Tunggu • Sliding Token
 */
(function (w) {
  'use strict';
  var CFG = w.CONFIG || {};

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) {
    var s = JSON.stringify(d == null ? null : d), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  /* Daftar aksi BACA yang aman digabung dalam batch & diulang otomatis */
  var BACA = {};
  ('public.config public.services public.bookingSlots public.cekStatus verifikasi ' +
   'auth.config auth.boot dash.data booking.list pelanggan.list kendaraan.riwayat ' +
   'spk.list spk.detail mekanik.list part.list part.mutasiList kasir.list ' +
   'reminder.list keuangan.report pengeluaran.list gaji.list jasa.list ' +
   'users.list pengaturan.get audit.list notif.config notif.queue ' +
   'wa.audience wa.blastList crm.stats crm.list crm.detail crm.duplikat ' +
   'struk.list printer.get struk.semua struk.detail').split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });

  var Muat = {
    n: 0,
    el: function () { return document.getElementById('topProgress'); },
    mulai: function () { this.n++; var e = this.el(); if (e) e.classList.add('on'); },
    selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n) { var e = this.el(); if (e) e.classList.remove('on'); } }
  };

  var Sesi = {
    uid: 'guest',
    token: '',
    me: null,
    boot: null,
    keyTok: 'bk_tok',
    keyMe: 'bk_me',
    pulihkan: function () {
      try {
        this.token = sessionStorage.getItem(this.keyTok) || '';
        this.me = JSON.parse(sessionStorage.getItem(this.keyMe) || 'null');
        this.uid = (this.me && this.me.id_user) || 'guest';
        API.token = this.token;
      } catch (e) {}
    },
    simpan: function (token, me) {
      this.token = token || '';
      this.me = me || null;
      this.uid = (me && me.id_user) || 'guest';
      API.token = this.token;
      try {
        if (this.token) sessionStorage.setItem(this.keyTok, this.token);
        if (this.me) sessionStorage.setItem(this.keyMe, JSON.stringify(this.me));
      } catch (e) {}
    },
    simpanToken: function (token) {
      this.token = token || '';
      API.token = this.token;
      try { sessionStorage.setItem(this.keyTok, this.token); } catch (e) {}
    },
    simpanBoot: function (boot) {
      this.boot = boot;
      try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(boot)); } catch (e) {}
    },
    bootTersimpan: function () {
      try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; }
    },
    hapus: function () {
      try {
        sessionStorage.removeItem('boot_' + this.uid);
        sessionStorage.removeItem('swr_' + this.uid);
        sessionStorage.removeItem(this.keyTok);
        sessionStorage.removeItem(this.keyMe);
      } catch (e) {}
      this.token = ''; this.me = null; this.boot = null; this.uid = 'guest'; API.token = '';
      Data.hapusSemua();
    },
    berakhir: function (msg) {
      this.hapus();
      if (w.App && w.App.onAuthExpired) w.App.onAuthExpired(msg || 'Sesi berakhir. Silakan login kembali.');
    }
  };

  var API = {
    token: '',
    putus: false,
    lastMs: 0,
    versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: payload ? Object.assign({}, payload) : {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || { code: 'SERVER', message: res.message || 'Terjadi kesalahan.' };
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this;
      var url = (w.CONFIG && w.CONFIG.GAS_API_URL) || '';
      if (!url || url.indexOf('TEMPEL_URL_EXEC') !== -1) {
        return Promise.reject(new ApiError('CONFIG', 'URL server (GAS_API_URL) belum diisi di js/config.js.'));
      }
      var ctrl = w.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = !!BACA[req.action] || req.action === 'batch';
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, /* Simple request: TANPA preflight OPTIONS */
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(batas);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); }
      }).then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) {
          return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu).' : (err && err.message) || 'Tidak dapat terhubung ke server.');
      });
    },
    hangatkan: function (lingkup) {
      try {
        var url = (w.CONFIG && w.CONFIG.GAS_API_URL) || '';
        if (!url || url.indexOf('TEMPEL_URL_EXEC') !== -1) return;
        var k = 'warm_' + lingkup;
        var t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, String(Date.now()));
        fetch(url + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  var kurasNotif = debounce(function () {
    if (Sesi.token) API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p);
      var e = this.c[k];
      var segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && w.Router) w.Router.segarkanDiam();
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 0);
        }
        self.antre.push({ a: a, p: p || {}, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre;
      this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (pk) {
          API.panggil('batch', {
            calls: pk.map(function (x) { return { action: x.a, payload: x.p }; })
          }, { diam: pk.every(function (x) { return x.diam; }) }).then(function (hasil) {
            pk.forEach(function (x, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) x.ok(r.data);
              else {
                if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message);
                x.gagal(new ApiError((r.error || {}).code, (r.error || {}).message));
              }
            });
          }, function (er) { pk.forEach(function (x) { x.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var self = this;
      Object.keys(this.c).forEach(function (k) { self.c[k].basi = true; self.c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) {
          self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        }
      });
    },
    hapusSemua: function () {
      this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++;
      try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      if (!daftar || !daftar.length) return;
      var run = function () {
        daftar.forEach(function (x) {
          var k = self.kunci(x[0], x[1]);
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) run();
      else if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 2500 });
      else setTimeout(run, 800);
    },
    simpanSesi: debounce(function () {
      try {
        var o = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
          .forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
      } catch (e) {}
    }, 1200),
    pulihkanSesi: function () {
      try {
        var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) {}
    }
  };

  w.debounce = debounce;
  w.hashData = hashData;
  w.ApiError = ApiError;
  w.Muat = Muat;
  w.Sesi = Sesi;
  w.API = API;
  w.Data = Data;
  w.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  w.T = function (a, p, o) { return API.panggil(a, p, o); };
})(window);
