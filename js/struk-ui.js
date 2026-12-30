/**
 * struk-ui.js — Jendela Pratinjau 1:1 & Cetak, Editor Model Owner, Pengaturan Printer, & Verifikasi QR
 */
(function (w) {
  'use strict';

  var KAMUS = {
    STRUK: ['TOKO_NAMA','TOKO_ALAMAT','TOKO_WA','NOTA','TANGGAL','JAM','KASIR','PELANGGAN','NOPOL','MOBIL','MEKANIK','SUBTOTAL','DISKON','TOTAL','METODE','DITERIMA','KEMBALI','STATUS','SERVIS_BERIKUTNYA','CATATAN','HASH','URL_VERIFIKASI','PESAN_KAKI','ITEM.NAMA','ITEM.QTY','ITEM.SATUAN','ITEM.HARGA','ITEM.SUB'],
    SPK: ['TOKO_NAMA','NOTA','KODE_UNIK','TANGGAL','JAM','NOPOL','MOBIL','PELANGGAN','KM_MASUK','MEKANIK','KELUHAN','TOTAL','STATUS','URL_VERIFIKASI','ITEM.NAMA','ITEM.QTY','ITEM.SUB'],
    RESI: ['TOKO_NAMA','RESI','TANGGAL','JAM','KODE_RUTE','PENGIRIM','PENGIRIM_HP','PENERIMA','PENERIMA_HP','PENERIMA_ALAMAT','ISI','TOTAL','STATUS','URL_LACAK']
  };

  var CONTOH = {
    STRUK: {
      TOKO_NAMA: 'BengkelKu Pro', TOKO_ALAMAT: 'Jl. Otomotif Raya No. 88', TOKO_WA: '081234567890',
      NOTA: 'INV-202612-001', TANGGAL: '30-12-2026', JAM: '14:25', KASIR: 'Admin / Kasir',
      PELANGGAN: 'Bapak Hendra', NOPOL: 'B 1234 ABC', MOBIL: 'Toyota Avanza', MEKANIK: 'Budi (Mekanik 1)',
      ITEM: [
        { NAMA: 'Servis Berkala Ringan', QTY: 1, SATUAN: 'jasa', HARGA: 180000, SUB: 180000 },
        { NAMA: 'Oli Sintetik 5W-30 (4L)', QTY: 1, SATUAN: 'galon', HARGA: 385000, SUB: 385000 },
        { NAMA: 'Filter Oli Universal', QTY: 1, SATUAN: 'pcs', HARGA: 55000, SUB: 55000 }
      ],
      SUBTOTAL: 620000, DISKON: 20000, TOTAL: 600000, METODE: 'QRIS', DITERIMA: 600000, KEMBALI: 0,
      STATUS: 'LUNAS (QRIS)', SERVIS_BERIKUTNYA: '2027-03-30 / 45.000 KM',
      PESAN_KAKI: 'Garansi servis 14 hari / 1.000 KM.', HASH: 'sha256:9f82c1d4a7b9e12083a', URL_VERIFIKASI: 'https://bengkelku.app/#/v/INV-202612-001-ABC123'
    },
    SPK: {
      TOKO_NAMA: 'BengkelKu Pro', NOTA: 'SPK-202612-004', KODE_UNIK: 'K9M2PX', TANGGAL: '30-12-2026', JAM: '10:15',
      NOPOL: 'D 8812 XYZ', MOBIL: 'Honda CR-V', PELANGGAN: 'Ibu Sinta', KM_MASUK: '42.300 KM', MEKANIK: 'Andi (Mekanik 2)',
      KELUHAN: 'Bunyi mendecit saat mengerem & AC kurang dingin',
      ITEM: [{ NAMA: 'Servis Rem 4 Roda', QTY: 1, SUB: 150000 }, { NAMA: 'Kampas Rem Depan', QTY: 1, SUB: 235000 }],
      TOTAL: 385000, STATUS: 'ESTIMASI DISETUJUI', URL_VERIFIKASI: 'https://bengkelku.app/#/cek-status'
    },
    RESI: {
      TOKO_NAMA: 'BengkelKu Pro', RESI: 'RS20261230001', TANGGAL: '30-12-2026', JAM: '15:00',
      KODE_RUTE: 'B 1234 ABC', PENGIRIM: 'BengkelKu Pro', PENGIRIM_HP: '081234567890',
      PENERIMA: 'Bapak Hendra', PENERIMA_HP: '081299887766', PENERIMA_ALAMAT: 'Jl. Merdeka No. 12',
      ISI: 'Kunci & STNK Mobil Avanza', TOTAL: 600000, STATUS: 'LUNAS', URL_LACAK: 'https://bengkelku.app/#/cek-status'
    }
  };

  function toastFallback(judul, isi, tipe) {
    if (w.App && w.App.toast) return w.App.toast(judul + (isi ? ' — ' + isi : ''), tipe === 'err' ? 'err' : 'ok');
    alert(judul + (isi ? '\n' + isi : ''));
  }

  /* Jendela Pratinjau 1:1 & Cetak */
  function pratinjau(opts) {
    opts = opts || {};
    var jenis = opts.jenis || 'STRUK';
    var toast = opts.toast || toastFallback;
    var root = document.getElementById('modalRoot');
    var st = w.StrukPrinter.pengaturan(opts.opsi || {});
    var lastHasil = null;

    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML =
      '<div class="modal-box wide" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h3>' + (opts.judul || ('Pratinjau & Cetak ' + jenis)) + '</h3>' +
      '<button class="icon-btn" id="skClose">' + w.ikon('x', 18) + '</button></div>' +
      '<div class="sk-modal-grid">' +
      '  <div class="sk-paper-stage" id="skStage"></div>' +
      '  <div style="display:grid;gap:12px;">' +
      '    <div class="field"><label>Lebar Kertas</label><div class="seg-batch" style="width:100%;">' +
      '      <button type="button" data-mm="58" style="flex:1">58 mm</button>' +
      '      <button type="button" data-mm="80" style="flex:1">80 mm</button></div></div>' +
      '    <div class="field"><label>Metode Cetak</label><select class="select" id="skMetode">' +
      '      <option value="browser">Dialog Browser (USB / AirPrint / PDF)</option>' +
      '      <option value="bt">Bluetooth Langsung (ESC/POS)</option>' +
      '      <option value="rawbt">Aplikasi RawBT (Android)</option></select></div>' +
      '    <div class="grid-2">' +
      '      <div class="field"><label>Rangkap</label><select class="select" id="skRangkap"><option>1</option><option>2</option><option>3</option></select></div>' +
      '      <div class="field"><label>Opsi</label><label class="switch" style="height:40px;"><input type="checkbox" id="skQr"><span class="slider"></span>QR</label></div>' +
      '    </div>' +
      '    <label class="switch"><input type="checkbox" id="skCut"><span class="slider"></span>Potong otomatis (auto-cut)</label>' +
      '    <button class="btn primary lg block pill" id="skCetak">' + w.ikon('printer', 18) + ' Cetak Sekarang</button>' +
      '    <div class="grid-2">' +
      '      <button class="btn sm" id="skPng">' + w.ikon('download', 15) + ' Unduh PNG</button>' +
      '      <button class="btn sm" id="skCopy">Salin Teks</button>' +
      '    </div>' +
      '    <button class="btn success block pill" id="skWa">' + w.ikon('send', 16) + ' Kirim via WhatsApp</button>' +
      '  </div></div></div>';
    root.appendChild(wrap);

    function syncRender() {
      wrap.querySelectorAll('[data-mm]').forEach(function (b) { b.classList.toggle('active', Number(b.getAttribute('data-mm')) === Number(st.lebar)); });
      wrap.querySelector('#skMetode').value = st.metode;
      wrap.querySelector('#skRangkap').value = String(st.rangkap || 1);
      wrap.querySelector('#skQr').checked = !!st.qr;
      wrap.querySelector('#skCut').checked = st.autoCut !== false;
      lastHasil = w.StrukPrinter.siapkan(opts.data, { jenis: jenis, lebar: st.lebar, qr: st.qr });
      wrap.querySelector('#skStage').innerHTML = w.StrukEngine.html(lastHasil);
    }

    wrap.querySelectorAll('[data-mm]').forEach(function (b) {
      b.onclick = function () { st.lebar = Number(b.getAttribute('data-mm')); w.StrukPrinter.simpanLokal({ lebar: st.lebar }); syncRender(); };
    });
    wrap.querySelector('#skMetode').onchange = function (e) { st.metode = e.target.value; w.StrukPrinter.simpanLokal({ metode: st.metode }); };
    wrap.querySelector('#skRangkap').onchange = function (e) { st.rangkap = Number(e.target.value); w.StrukPrinter.simpanLokal({ rangkap: st.rangkap }); };
    wrap.querySelector('#skQr').onchange = function (e) { st.qr = e.target.checked; w.StrukPrinter.simpanLokal({ qr: st.qr }); syncRender(); };
    wrap.querySelector('#skCut').onchange = function (e) { st.autoCut = e.target.checked; w.StrukPrinter.simpanLokal({ autoCut: st.autoCut }); };

    wrap.querySelector('#skCetak').onclick = function () {
      w.StrukPrinter.cetak(lastHasil, st).then(function (r) {
        toast('Mencetak (' + r.cara + ')', r.cadangan || '', r.cadangan ? 'err' : 'ok');
      });
    };
    wrap.querySelector('#skPng').onclick = function () {
      w.StrukEngine.png(lastHasil).then(function (url) {
        var a = document.createElement('a'); a.href = url; a.download = (opts.nomor || jenis) + '.png'; a.click();
        toast('Gambar PNG diunduh', '', 'ok');
      });
    };
    wrap.querySelector('#skCopy').onclick = function () {
      var t = w.StrukEngine.teks(lastHasil);
      navigator.clipboard && navigator.clipboard.writeText(t).then(function () { toast('Teks struk disalin', '', 'ok'); });
    };
    wrap.querySelector('#skWa').onclick = function () {
      var msg = opts.wa ? opts.wa(lastHasil) : w.StrukPrinter.waMonospace(lastHasil, opts.nomor || jenis, opts.data.URL_VERIFIKASI || '');
      w.StrukPrinter.bukaWa(opts.waNomor || '', msg);
    };

    var tutup = function () { wrap.remove(); document.removeEventListener('keydown', onKey); if (opts.onTutup) opts.onTutup(); };
    var onKey = function (e) { if (e.key === 'Escape') tutup(); };
    wrap.querySelector('#skClose').onclick = tutup;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) tutup(); });
    document.addEventListener('keydown', onKey);
    syncRender();
  }

  /* Editor Model Struk/SPK/Resi (Owner) */
  function editor(el, opts) {
    opts = opts || {};
    var aksi = opts.aksi;
    var toast = opts.toast || toastFallback;
    var templates = [];
    var aktif = null;

    el.innerHTML = '<div class="card">Memuat daftar model struk & resi...</div>';
    aksi('struk.semua', {}).then(function (r) {
      templates = (r && r.templates) || [];
      if (!templates.length) { el.innerHTML = '<div class="card">Belum ada template di ST_Template.</div>'; return; }
      aktif = templates[0];
      render();
    }).catch(function (e) {
      el.innerHTML = '<div class="alert-strip bad">' + w.StrukEngine.esc(e.message) + '</div>';
    });

    function render() {
      var tags = KAMUS[aktif.jenis] || KAMUS.STRUK;
      el.innerHTML =
        '<div class="card" style="margin-bottom:14px;">' +
        '  <div class="row" style="justify-content:space-between;">' +
        '    <div class="row">' +
        '      <select class="select" id="edPick" style="width:auto;min-width:250px;">' +
        templates.map(function (t) { return '<option value="' + t.kode + '"' + (t.kode === aktif.kode ? ' selected' : '') + '>' + t.nama + ' (' + t.jenis + ' · v' + t.versi + ')</option>'; }).join('') +
        '      </select>' +
        '      <button class="btn sm" id="edDup">Duplikat</button>' +
        '      <button class="btn sm" id="edReset">Reset Bawaan</button>' +
        '    </div>' +
        '    <div class="row">' +
        '      <button class="btn sm" id="edExp">Unduh .txt</button>' +
        '      <button class="btn primary" id="edSave">Simpan Model</button>' +
        '    </div>' +
        '  </div>' +
        '</div>' +
        '<div class="sk-editor-grid">' +
        '  <div class="card" style="display:grid;gap:10px;">' +
        '    <div class="grid-2">' +
        '      <div class="field"><label>Nama Model</label><input class="input" id="edNama" value="' + w.StrukEngine.esc(aktif.nama) + '"></div>' +
        '      <div class="field"><label>Lebar Kolom</label><select class="select" id="edLebar"><option value="32"' + (aktif.lebar <= 36 ? ' selected' : '') + '>58 mm (32 kolom)</option><option value="48"' + (aktif.lebar >= 40 ? ' selected' : '') + '>80 mm (48 kolom)</option></select></div>' +
        '    </div>' +
        '    <div><small class="muted" style="display:block;margin-bottom:4px;">Klik penanda untuk menyisipkan ke editor:</small>' +
        tags.map(function (tg) { return '<span class="sk-tag-chip" data-tag="{{' + tg + '}}">{{' + tg + '}}</span>'; }).join('') +
        '    </div>' +
        '    <textarea class="sk-textarea" id="edIsi">' + w.StrukEngine.esc(aktif.isi) + '</textarea>' +
        '    <div class="muted" style="font-size:12px;">Direktif: <code>[C]</code> <code>[R]</code> <code>[B]</code> <code>[2]</code> <code>[LR]kiri||kanan</code> <code>[-]</code> <code>[=]</code> <code>[BOX]</code> <code>[QR]</code> <code>[BAR]</code> <code>[CUT]</code></div>' +
        '  </div>' +
        '  <div class="card" style="display:grid;gap:10px;">' +
        '    <h3>Pratinjau Langsung 1:1</h3>' +
        '    <div class="sk-paper-stage" id="edPrev"></div>' +
        '    <div id="edHist" class="muted" style="font-size:12px;"></div>' +
        '  </div>' +
        '</div>';

      function updatePrev() {
        var isi = el.querySelector('#edIsi').value;
        var kol = Number(el.querySelector('#edLebar').value) || 32;
        var sample = CONTOH[aktif.jenis] || CONTOH.STRUK;
        var h = w.StrukEngine.render(isi, sample, kol, { qr: true, barcode: true });
        el.querySelector('#edPrev').innerHTML = w.StrukEngine.html(h);
      }

      el.querySelector('#edPick').onchange = function (e) {
        aktif = templates.find(function (x) { return x.kode === e.target.value; });
        render();
      };
      el.querySelector('#edIsi').oninput = updatePrev;
      el.querySelector('#edLebar').onchange = updatePrev;
      el.querySelectorAll('[data-tag]').forEach(function (ch) {
        ch.onclick = function () {
          var ta = el.querySelector('#edIsi');
          var tg = ch.getAttribute('data-tag');
          var pos = ta.selectionStart || ta.value.length;
          ta.value = ta.value.slice(0, pos) + tg + ta.value.slice(pos);
          ta.focus(); updatePrev();
        };
      });
      el.querySelector('#edSave').onclick = function () {
        var payload = { kode: aktif.kode, nama: el.querySelector('#edNama').value, lebar: Number(el.querySelector('#edLebar').value), isi: el.querySelector('#edIsi').value };
        aksi('struk.simpan', payload).then(function (res) {
          aktif.nama = payload.nama; aktif.lebar = payload.lebar; aktif.isi = payload.isi; aktif.versi = res.versi;
          toast('Model disimpan (v' + res.versi + ')', '', 'ok');
          if (opts.segarkan) opts.segarkan();
        }).catch(function (e) { toast('Gagal simpan', e.message, 'err'); });
      };
      el.querySelector('#edReset').onclick = function () {
        if (!confirm('Kembalikan "' + aktif.nama + '" ke template bawaan?')) return;
        aksi('struk.reset', { kode: aktif.kode }).then(function (res) {
          aktif.isi = res.isi; aktif.versi = res.versi; render(); toast('Model di-reset ke bawaan', '', 'ok');
          if (opts.segarkan) opts.segarkan();
        }).catch(function (e) { toast('Gagal reset', e.message, 'err'); });
      };
      el.querySelector('#edDup').onclick = function () {
        var nm = prompt('Nama model salinan:', aktif.nama + ' Custom');
        if (!nm) return;
        aksi('struk.duplikat', { kode: aktif.kode, nama: nm }).then(function () {
          toast('Model diduplikasi', '', 'ok'); editor(el, opts);
        }).catch(function (e) { toast('Gagal duplikat', e.message, 'err'); });
      };
      el.querySelector('#edExp').onclick = function () {
        var blob = new Blob([el.querySelector('#edIsi').value], { type: 'text/plain;charset=utf-8' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = aktif.kode + '.txt'; a.click();
      };
      updatePrev();
    }
  }

  /* Pengaturan Default Printer (Owner) */
  function pengaturan(el, opts) {
    var aksi = opts.aksi;
    var toast = opts.toast || toastFallback;
    aksi('printer.get', {}).then(function (r) {
      var p = (r && r.printer) || w.StrukPrinter.BAWAAN;
      el.innerHTML = '<div class="card" style="display:grid;gap:12px;max-width:640px;">' +
        '<h3>Pengaturan Default Printer Thermal (Semua Perangkat)</h3>' +
        '<div class="grid-2">' +
        '  <div class="field"><label>Lebar Kertas Default</label><select class="select" id="prLebar"><option value="58"' + (Number(p.lebar) === 58 ? ' selected' : '') + '>58 mm (Bluetooth Genggam)</option><option value="80"' + (Number(p.lebar) === 80 ? ' selected' : '') + '>80 mm (Kasir Desktop)</option></select></div>' +
        '  <div class="field"><label>Metode Cetak Default</label><select class="select" id="prMetode"><option value="browser"' + (p.metode === 'browser' ? ' selected' : '') + '>Dialog Browser</option><option value="bt"' + (p.metode === 'bt' ? ' selected' : '') + '>Web Bluetooth ESC/POS</option><option value="rawbt"' + (p.metode === 'rawbt' ? ' selected' : '') + '>RawBT Android</option></select></div>' +
        '  <div class="field"><label>Rangkap Default</label><select class="select" id="prRangkap"><option value="1"' + (Number(p.rangkap) === 1 ? ' selected' : '') + '>1 rangkap</option><option value="2"' + (Number(p.rangkap) === 2 ? ' selected' : '') + '>2 rangkap</option><option value="3"' + (Number(p.rangkap) === 3 ? ' selected' : '') + '>3 rangkap</option></select></div>' +
        '</div>' +
        '<label class="switch"><input type="checkbox" id="prQr"' + (p.qr ? ' checked' : '') + '><span class="slider"></span>Tampilkan QR Verifikasi Keaslian</label>' +
        '<label class="switch"><input type="checkbox" id="prCut"' + (p.autoCut !== false ? ' checked' : '') + '><span class="slider"></span>Potong Kertas Otomatis (Auto-Cut)</label>' +
        '<label class="switch"><input type="checkbox" id="prBeep"' + (p.beep ? ' checked' : '') + '><span class="slider"></span>Beep Printer Setelah Cetak</label>' +
        '<button class="btn primary" id="prSave">Simpan Pengaturan Printer</button></div>';

      el.querySelector('#prSave').onclick = function () {
        aksi('printer.simpan', {
          lebar: Number(el.querySelector('#prLebar').value),
          metode: el.querySelector('#prMetode').value,
          rangkap: Number(el.querySelector('#prRangkap').value),
          qr: el.querySelector('#prQr').checked,
          autoCut: el.querySelector('#prCut').checked,
          beep: el.querySelector('#prBeep').checked
        }).then(function (saved) {
          w.StrukPrinter.pasang({ server: saved });
          toast('Pengaturan printer disimpan', '', 'ok');
        }).catch(function (e) { toast('Gagal simpan', e.message, 'err'); });
      };
    });
  }

  /* Halaman Verifikasi Nota Publik (#/v/ID-KODE) */
  function verifikasi(el, hasil, namaToko) {
    var ok = hasil && hasil.status === 'SAH';
    var rg = (hasil && hasil.ringkasan) || null;
    el.innerHTML = '<div class="card" style="max-width:480px;margin:28px auto;text-align:center;display:grid;gap:14px;">' +
      '<div style="width:62px;height:62px;border-radius:18px;margin:0 auto;display:grid;place-items:center;background:' + (ok ? 'var(--ok-bg)' : 'var(--bad-bg)') + ';color:' + (ok ? 'var(--ok-ink)' : 'var(--bad-ink)') + ';">' + w.ikon(ok ? 'shield' : 'alert', 32) + '</div>' +
      '<h2>' + (ok ? 'NOTA ASLI & TERVERIFIKASI' : 'VERIFIKASI GAGAL') + '</h2>' +
      '<p class="muted" style="margin:0;">' + w.StrukEngine.esc((hasil && hasil.pesan) || '') + '</p>' +
      (rg ? '<div class="spec-strip" style="grid-template-columns:repeat(2,1fr);text-align:left;">' +
        '<div class="spec-tile"><small>No. Nota</small><b>' + w.StrukEngine.esc(rg.nomor) + '</b></div>' +
        '<div class="spec-tile"><small>Tanggal</small><b>' + w.StrukEngine.esc(rg.tanggal) + '</b></div>' +
        '<div class="spec-tile"><small>Kendaraan</small><b>' + w.StrukEngine.esc(rg.nopol) + '</b></div>' +
        '<div class="spec-tile"><small>Total</small><b>Rp ' + Number(rg.total || 0).toLocaleString('id-ID') + '</b></div>' +
        '</div><small class="muted">Pelanggan: ' + w.StrukEngine.esc(rg.pelanggan) + ' · Diterbitkan oleh ' + w.StrukEngine.esc(namaToko || 'BengkelKu Pro') + '</small>' : '') +
      '<a class="btn primary pill" href="#/home">Kembali ke Beranda</a></div>';
  }

  w.StrukUI = { pratinjau: pratinjau, editor: editor, pengaturan: pengaturan, verifikasi: verifikasi, KAMUS: KAMUS, CONTOH: CONTOH };
})(window);
