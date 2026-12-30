/**
 * struk-printer.js — Adapter Cetak Beragam Metode (Bluetooth ESC/POS • RawBT Android • Dialog Browser • WA)
 * Pengaturan berlapis: Bawaan modul ← Default Owner (server) ← Perangkat (localStorage) ← Opsi sesaat
 */
(function (w) {
  'use strict';
  var LOCAL_KEY = 'bk_printer_local';
  var BAWAAN = {
    lebar: 58, metode: 'browser',
    struk58: 'STRUK_58', struk80: 'STRUK_80',
    spk58: 'SPK_58', spk80: 'SPK_80',
    resi58: 'RESI_58', resi80: 'RESI_80',
    headerRingkas: false, logo: false, qr: true, barcode: true,
    hemat: false, rangkap: 1, kepekatan: 2, autoCut: true, beep: false
  };
  var STATE = { templates: [], server: {}, logoUrl: '', appUrl: '' };

  function pasang(o) {
    o = o || {};
    if (o.templates) STATE.templates = o.templates;
    if (o.server) STATE.server = o.server;
    if (o.logoUrl !== undefined) STATE.logoUrl = o.logoUrl;
    if (o.appUrl !== undefined) STATE.appUrl = o.appUrl;
  }

  function bacaLokal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function simpanLokal(st) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(st || {})); } catch (e) {}
  }
  function pengaturan(sesaat) {
    return Object.assign({}, BAWAAN, STATE.server, bacaLokal(), sesaat || {});
  }
  function daftar(jenis) {
    return STATE.templates.filter(function (t) { return !jenis || t.jenis === jenis; });
  }
  function pilihKode(st, jenis) {
    if (st.hemat && jenis === 'STRUK' && Number(st.lebar) === 58) return 'STRUK_58_HEMAT';
    var key = String(jenis || 'STRUK').toLowerCase() + (Number(st.lebar) === 80 ? '80' : '58');
    return st[key] || (jenis + '_' + (Number(st.lebar) === 80 ? '80' : '58'));
  }
  function template(kode, jenis) {
    var t = STATE.templates.find(function (x) { return x.kode === kode; });
    if (t) return t;
    t = daftar(jenis)[0];
    return t || { kode: 'FALLBACK', nama: 'Model Standar', jenis: jenis || 'STRUK', lebar: 32, isi: '[C][B]{{TOKO_NAMA}}\n[LR]{{NOTA}}||{{TOTAL|rp}}\n[C]{{STATUS}}' };
  }

  function siapkan(data, opsi) {
    opsi = opsi || {};
    var jenis = opsi.jenis || 'STRUK';
    var st = pengaturan(opsi);
    var kode = opsi.kode || pilihKode(st, jenis);
    var tpl = template(kode, jenis);
    var kolom = w.StrukEngine.kolomUntuk(st.lebar, tpl.lebar);
    var h = w.StrukEngine.render(tpl.isi, data, kolom, {
      qr: !!st.qr, barcode: st.barcode !== false, logo: !!st.logo, logoUrl: STATE.logoUrl
    });
    return Object.assign({}, h, { tpl: tpl, st: st, data: data });
  }

  /* Web Bluetooth BLE Printer Thermal (chunk 180 byte, jeda 18 ms) */
  var _btChar = null, _btDev = null;
  var BT = {
    didukung: function () { return !!(navigator && navigator.bluetooth); },
    terhubung: function () { return !!(_btDev && _btDev.gatt && _btDev.gatt.connected && _btChar); },
    hubungkan: function () {
      if (!this.didukung()) return Promise.reject(new Error('Browser ini tidak mendukung Web Bluetooth. Gunakan RawBT atau dialog cetak.'));
      var services = ['000018f0-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
      return navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: services })
        .then(function (dev) { _btDev = dev; return dev.gatt.connect(); })
        .then(function (srv) {
          return srv.getPrimaryServices().then(function (list) {
            var findChar = function (idx) {
              if (idx >= list.length) throw new Error('Karakteristik tulis printer tidak ditemukan.');
              return list[idx].getCharacteristics().then(function (chars) {
                var c = chars.find(function (x) { return x.properties.writeWithoutResponse || x.properties.write; });
                if (c) return c;
                return findChar(idx + 1);
              });
            };
            return findChar(0);
          });
        }).then(function (ch) { _btChar = ch; return true; });
    },
    kirim: function (bytes) {
      if (!this.terhubung()) return Promise.reject(new Error('Printer Bluetooth belum terhubung.'));
      var chunk = 180, i = 0;
      return new Promise(function (resolve, reject) {
        function next() {
          if (i >= bytes.length) return resolve(true);
          var slice = bytes.slice(i, i + chunk);
          i += chunk;
          var p = _btChar.writeValueWithoutResponse ? _btChar.writeValueWithoutResponse(slice) : _btChar.writeValue(slice);
          Promise.resolve(p).then(function () { setTimeout(next, 18); }, reject);
        }
        next();
      });
    }
  };

  function rawbt(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b64 = btoa(bin);
    window.location.href = 'intent:base64,' + b64 + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  }

  function cetakBrowser(h, salinan) {
    salinan = Math.max(1, Number(salinan) || 1);
    var mm = h.kolom >= 40 ? '80mm' : '58mm';
    var iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    var body = '';
    for (var i = 0; i < salinan; i++) {
      body += w.StrukEngine.html(h) + (i < salinan - 1 ? '<div style="page-break-after:always;"></div>' : '');
    }
    var doc = iframe.contentWindow.document;
    doc.open();
    doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
      '@page{size:' + mm + ' auto;margin:0;}body{margin:0;padding:0;background:#fff;color:#000;font-family:"Courier New",monospace;}' +
      '.paper{box-shadow:none!important;width:' + mm + '!important;padding:4px 3px!important;font-size:11px;line-height:1.3;white-space:pre;}' +
      '.sk-c{text-align:center}.sk-r{text-align:right}.sk-b{font-weight:700}.sk-2{font-size:16px;font-weight:800}.sk-h{font-size:14px}' +
      '.sk-box{background:#000;color:#fff;padding:2px 4px;text-align:center}.sk-qr,.sk-bar,.sk-logo{text-align:center;margin:4px 0}' +
      '.sk-qr img{max-width:130px}.sk-bar img{max-width:100%}.sk-cut{border-top:1px dashed #333;margin:6px 0;text-align:center;font-size:9px}' +
      '</style></head><body>' + body + '</body></html>');
    doc.close();
    setTimeout(function () {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(function () { iframe.remove(); }, 1200);
    }, 250);
  }

  function cetak(h, st) {
    st = st || pengaturan();
    var salinan = Math.max(1, Number(st.rangkap) || 1);
    if (st.metode === 'bt') {
      var p = BT.terhubung() ? Promise.resolve(true) : BT.hubungkan();
      return p.then(function () { return w.StrukEngine.escpos(h, st); })
        .then(function (bytes) {
          var chain = Promise.resolve();
          for (var i = 0; i < salinan; i++) chain = chain.then(function () { return BT.kirim(bytes); });
          return chain.then(function () { return { cara: 'Bluetooth ESC/POS' }; });
        }).catch(function (err) {
          cetakBrowser(h, salinan);
          return { cara: 'Dialog Browser (cadangan)', cadangan: err.message };
        });
    }
    if (st.metode === 'rawbt') {
      return w.StrukEngine.escpos(h, st).then(function (bytes) {
        try { rawbt(bytes); return { cara: 'RawBT Android' }; }
        catch (err) { cetakBrowser(h, salinan); return { cara: 'Dialog Browser (cadangan)', cadangan: err.message }; }
      });
    }
    cetakBrowser(h, salinan);
    return Promise.resolve({ cara: 'Dialog Browser' });
  }

  function urlVerifikasi(noNota, kode) {
    var base = (STATE.appUrl || window.location.origin + window.location.pathname).replace(/#.*$/, '');
    return base + '#/v/' + encodeURIComponent(noNota + '-' + kode);
  }

  function waMonospace(h, judul, link) {
    return (judul ? '*' + judul + '*\n' : '') + '```\n' + w.StrukEngine.teks(h) + '\n```' + (link ? '\nVerifikasi: ' + link : '');
  }

  function bukaWa(no, teks) {
    var clean = String(no || '').replace(/[^0-9]/g, '');
    if (clean.indexOf('0') === 0) clean = '62' + clean.slice(1);
    else if (clean.indexOf('8') === 0) clean = '62' + clean;
    var url = clean ? ('https://wa.me/' + clean + '?text=' + encodeURIComponent(teks)) : ('https://wa.me/?text=' + encodeURIComponent(teks));
    window.open(url, '_blank', 'noopener');
  }

  w.StrukPrinter = {
    BAWAAN: BAWAAN, pasang: pasang, pengaturan: pengaturan, simpanLokal: simpanLokal,
    daftar: daftar, pilihKode: pilihKode, template: template, siapkan: siapkan,
    cetak: cetak, cetakBrowser: cetakBrowser, BT: BT, rawbt: rawbt,
    urlVerifikasi: urlVerifikasi, waMonospace: waMonospace, bukaWa: bukaWa
  };
})(window);
