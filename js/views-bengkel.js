/**
 * views-bengkel.js — Seluruh Halaman Operasional Internal BengkelKu Pro
 * Dashboard • Booking • SPK • Mekanik (HP) • Kasir • Pelanggan • Sparepart • Reminder • Keuangan • Gaji • Struk • Pengaturan & Migrasi
 */
(function (w) {
  'use strict';
  var rp = function (n) { return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID'); };
  var esc = function (s) { return w.StrukEngine.esc(s); };
  var toast = function (m, t) { if (w.App && w.App.toast) w.App.toast(m, t || 'ok'); };
  var badgeCls = function (st) {
    return st === 'Antre' ? 'st-antre' : st === 'Dikerjakan' ? 'st-dikerjakan'
      : st === 'Menunggu Sparepart' ? 'st-menunggu' : st === 'Selesai' ? 'st-selesai'
      : st === 'Dibayar' ? 'st-dibayar' : 'st-antre';
  };
  function tokoInfo() {
    var b = (w.App && w.App.branding) || {};
    return {
      nama: b.NAMA_BENGKEL || 'BengkelKu Pro',
      alamat: b.ALAMAT_BENGKEL || '',
      wa: b.NO_WA_BENGKEL || '',
      footer: b.FOOTER_NOTA || 'Terima kasih atas kepercayaan Anda.'
    };
  }
  function mapStrukNota(row) {
    var toko = tokoInfo();
    var trx = row.transaksi || {};
    return {
      TOKO_NAMA: toko.nama, TOKO_ALAMAT: toko.alamat, TOKO_WA: toko.wa,
      NOTA: trx.no_nota || row.no_spk, TANGGAL: trx.tanggal_bayar || '', JAM: trx.jam_bayar || '',
      KASIR: trx.kasir || '-', PELANGGAN: row.nama_pelanggan || '-',
      NOPOL: row.nopol || '', MOBIL: row.mobil || '', MEKANIK: row.nama_mekanik || '',
      ITEM: (row.items || []).map(function (it) {
        return { NAMA: it.nama_item, QTY: Number(it.qty) || 1, SATUAN: it.satuan || '', HARGA: Number(it.harga_satuan) || 0, SUB: Number(it.subtotal) || 0 };
      }),
      SUBTOTAL: Number(row.estimasi_total) || Number(row.total_akhir) || 0,
      DISKON: Number(trx.diskon || row.diskon) || 0,
      TOTAL: Number(trx.total_tagihan || row.total_akhir) || 0,
      METODE: trx.metode_bayar || 'Tunai',
      DITERIMA: Number(trx.jumlah_bayar || trx.total_tagihan || row.total_akhir) || 0,
      KEMBALI: Number(trx.kembalian) || 0,
      STATUS: 'LUNAS (' + String(trx.metode_bayar || 'TUNAI').toUpperCase() + ')',
      SERVIS_BERIKUTNYA: row.tgl_servis_berikutnya ? (row.tgl_servis_berikutnya + ' / ' + (row.km_servis_berikutnya || 0) + ' KM') : '',
      HASH: trx.hash_verifikasi ? ('sha256:' + String(trx.hash_verifikasi).slice(0, 24)) : '',
      URL_VERIFIKASI: trx.kode_verifikasi ? w.StrukPrinter.urlVerifikasi(trx.no_nota, trx.kode_verifikasi) : '',
      PESAN_KAKI: toko.footer
    };
  }
  function mapStrukSpk(row) {
    var toko = tokoInfo();
    return {
      TOKO_NAMA: toko.nama, NOTA: row.no_spk, KODE_UNIK: row.kode_unik,
      TANGGAL: String(row.tanggal_masuk || '').slice(0, 10), JAM: String(row.tanggal_masuk || '').slice(11, 16),
      NOPOL: row.nopol, MOBIL: row.mobil || '', PELANGGAN: row.nama_pelanggan || '-',
      KM_MASUK: Number(row.km_masuk || 0).toLocaleString('id-ID') + ' KM',
      MEKANIK: row.nama_mekanik || 'Belum ditugaskan', KELUHAN: row.keluhan || '-',
      ITEM: (row.items || []).map(function (it) { return { NAMA: it.nama_item, QTY: Number(it.qty) || 1, SUB: Number(it.subtotal) || 0 }; }),
      TOTAL: Number(row.estimasi_total || row.total_akhir) || 0,
      STATUS: row.estimasi_disetujui ? 'ESTIMASI DISETUJUI' : 'MENUNGGU PERSETUJUAN',
      URL_VERIFIKASI: (window.location.origin + window.location.pathname) + '#/cek-status?nopol=' + encodeURIComponent(row.nopol || '')
    };
  }

  /* ================= 1. DASHBOARD & 4 GRAFIK (TANPA PERBANDINGAN CABANG) ================= */
  function renderDashboard(ctx) {
    return w.Q('dash.data', {}).then(function (d) {
      if (ctx.basi() || !d) return;
      var k = d.kpi || {};
      var g = d.grafik || {};
      ctx.el.innerHTML =
        '<div class="grid-kpi">' +
        '  <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Omzet Hari Ini</span><div class="kpi-ico orange">' + w.ikon('wallet', 18) + '</div></div><div class="kpi-val">' + rp(k.omzetHariIni) + '</div></div>' +
        '  <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Omzet Bulan Ini</span><div class="kpi-ico">' + w.ikon('chart', 18) + '</div></div><div class="kpi-val">' + rp(k.omzetBulanIni) + '</div></div>' +
        '  <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Mobil Masuk (Hari)</span><div class="kpi-ico green">' + w.ikon('car', 18) + '</div></div><div class="kpi-val">' + (k.mobilMasuk || 0) + '</div></div>' +
        '  <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Pekerjaan Berjalan</span><div class="kpi-ico amber">' + w.ikon('wrench', 18) + '</div></div><div class="kpi-val">' + (k.pekerjaanBerjalan || 0) + '</div></div>' +
        '  <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Stok Menipis</span><div class="kpi-ico red">' + w.ikon('alert', 18) + '</div></div><div class="kpi-val" style="color:' + (k.stokMenipis ? 'var(--bad)' : 'inherit') + ';">' + (k.stokMenipis || 0) + '</div></div>' +
        '</div>' +
        '<div class="row" style="margin-bottom:16px;">' +
        (k.bookingBaru ? '<a class="alert-strip info" href="#/booking" style="flex:1;"><span>' + w.ikon('calendar', 16) + ' ' + k.bookingBaru + ' Booking online menunggu konfirmasi</span><span>Lihat &gt;</span></a>' : '') +
        (k.jatuhTempo ? '<a class="alert-strip warn" href="#/reminder" style="flex:1;"><span>' + w.ikon('bell', 16) + ' ' + k.jatuhTempo + ' Kendaraan mendekati jadwal servis</span><span>Kirim Pengingat &gt;</span></a>' : '') +
        (k.stokMenipis ? '<a class="alert-strip bad" href="#/sparepart" style="flex:1;"><span>' + w.ikon('box', 16) + ' ' + k.stokMenipis + ' Sparepart mencapai stok minimum</span><span>Restok &gt;</span></a>' : '') +
        '</div>' +
        '<div class="grid-2" style="margin-bottom:16px;">' +
        '  <div class="card"><div class="card-h"><h3>Omzet Harian (14 Hari Terakhir)</h3></div>' + w.Charts.barVertical(g.omzetHarian, { rp: true, color: '#F97316', color2: '#2563EB' }) + '</div>' +
        '  <div class="card"><div class="card-h"><h3>Pekerjaan per Mekanik (Bulan Ini)</h3></div>' + w.Charts.barHorizontal(g.pekerjaanMekanik, { color: '#F97316', suffix: ' SPK' }) + '</div>' +
        '</div>' +
        '<div class="grid-2" style="margin-bottom:16px;">' +
        '  <div class="card"><div class="card-h"><h3>Jasa Terlaris</h3></div>' + w.Charts.barHorizontal(g.jasaTerlaris, { color: '#3B82F6', suffix: 'x' }) + '</div>' +
        '  <div class="card"><div class="card-h"><h3>Sparepart Terlaris</h3></div>' + w.Charts.barHorizontal(g.partTerlaris, { color: '#16A34A', suffix: ' pcs' }) + '</div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h3>Antrean Pekerjaan Aktif</h3><a class="btn sm primary pill" href="#/spk">Kelola SPK</a></div>' +
        '<div class="spk-list">' + ((d.aktifSpk || []).map(function (s) {
          return '<div class="spk-card"><div><div class="row"><span class="nopol-tag">' + esc(s.nopol) + '</span><b>' + esc(s.mobil || 'Mobil') + '</b><span class="badge ' + badgeCls(s.status) + '">' + esc(s.status) + '</span></div>' +
            '<div class="spk-card-meta"><span>' + esc(s.no_spk) + '</span><span>• ' + esc(s.nama_pelanggan) + '</span><span>• Mekanik: ' + esc(s.nama_mekanik) + '</span></div></div>' +
            '<div class="spk-card-right"><b class="tabular" style="color:var(--accent);">' + rp(s.estimasi_total) + '</b></div></div>';
        }).join('') || '<div class="empty"><small>Tidak ada antrean SPK aktif saat ini.</small></div>') + '</div></div>';
    });
  }

  /* ================= 2. ANTREAN BOOKING ADMIN ================= */
  function renderBookingAdmin(ctx) {
    return w.Q('booking.list', {}).then(function (r) {
      if (ctx.basi()) return;
      var rows = (r && r.rows) || [];
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Antrean Booking Online</h1><p>Konfirmasi jadwal masuk dan ubah menjadi SPK dengan 1 klik.</p></div></div>' +
        '<div class="spk-list">' + (rows.map(function (b) {
          var cls = b.status === 'Menunggu' ? 'st-menunggu' : b.status === 'Dikonfirmasi' ? 'st-dikerjakan' : b.status === 'Jadi SPK' ? 'st-selesai' : 'st-merah';
          return '<div class="spk-card"><div>' +
            '<div class="row"><span class="nopol-tag">' + esc(b.nopol) + '</span><b>' + esc(b.nama_pelanggan) + '</b><span class="badge ' + cls + '">' + esc(b.status) + '</span></div>' +
            '<div class="spk-card-meta"><span><b>' + esc(b.kode_booking) + '</b></span><span>• ' + esc(b.tanggal_booking) + ' pukul <b>' + esc(b.slot_jam) + '</b></span><span>• ' + esc(b.merk_model) + '</span><span>• WA: ' + esc(b.no_wa) + '</span></div>' +
            '<div style="font-size:13px;margin-top:6px;">' + esc(b.keluhan) + '</div></div>' +
            '<div class="row">' +
            (b.status === 'Menunggu' ? '<button class="btn sm blue" data-bst="Dikonfirmasi" data-id="' + b.id_booking + '">Konfirmasi</button>' : '') +
            (b.status !== 'Jadi SPK' && b.status !== 'Batal' ? '<button class="btn sm primary" data-conv="' + b.id_booking + '">Konversi ke SPK</button>' : '') +
            (b.status === 'Menunggu' ? '<button class="btn sm danger" data-bst="Batal" data-id="' + b.id_booking + '">Batal</button>' : '') +
            '</div></div>';
        }).join('') || '<div class="card empty"><div class="e-ico">' + w.ikon('calendar', 24) + '</div><b>Belum Ada Booking Online</b><p style="margin:0;">Booking baru dari pelanggan akan muncul otomatis di sini.</p></div>') + '</div>';

      ctx.el.querySelectorAll('[data-bst]').forEach(function (btn) {
        btn.onclick = function () {
          w.T('booking.updateStatus', { id_booking: btn.getAttribute('data-id'), status: btn.getAttribute('data-bst') })
            .then(function () { toast('Status booking diperbarui'); w.Router.tampilkan(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
      ctx.el.querySelectorAll('[data-conv]').forEach(function (btn) {
        btn.onclick = function () {
          w.T('booking.convertSpk', { id_booking: btn.getAttribute('data-conv') })
            .then(function (spk) { toast('SPK ' + spk.no_spk + ' berhasil dibuat!'); window.location.hash = '#/spk'; }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    });
  }

  /* ================= 3. SPK & ANTREAN KERJA + MODAL FORM ================= */
  function renderSpk(ctx) {
    var statusFilter = ctx.q.status || '';
    var cari = ctx.q.cari || '';
    return w.Q('spk.list', { status: statusFilter, cari: cari }).then(function (r) {
      if (ctx.basi()) return;
      var rows = (r && r.rows) || [];
      var statuses = ['', 'Antre', 'Dikerjakan', 'Menunggu Sparepart', 'Selesai', 'Dibayar'];
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>SPK & Antrean Kerja</h1><p>Kelola Surat Perintah Kerja, estimasi biaya, persetujuan pelanggan, & penugasan mekanik.</p></div>' +
        '<button class="btn primary pill" id="btnNewSpk">' + w.ikon('plus', 17) + ' Buat SPK Baru</button></div>' +
        '<div class="toolbar"><div class="chip-row">' + statuses.map(function (st) {
          return '<button class="chip ' + (statusFilter === st ? 'active' : '') + '" data-st="' + st + '">' + (st || 'Semua') + '</button>';
        }).join('') + '</div><input class="input" id="spkCari" value="' + esc(cari) + '" placeholder="Cari nopol / SPK / nama..." style="width:240px;"></div>' +
        '<div class="spk-list">' + (rows.map(function (s) {
          return '<div class="spk-card"><div>' +
            '<div class="row"><span class="nopol-tag">' + esc(s.nopol) + '</span><b>' + esc(s.mobil || '-') + '</b><span class="badge ' + badgeCls(s.status) + '">' + esc(s.status) + '</span>' +
            (s.estimasi_disetujui ? '<span class="badge st-selesai no-dot">Estimasi Disetujui</span>' : '<span class="badge st-menunggu no-dot">Belum Setuju</span>') + '</div>' +
            '<div class="spk-card-meta"><span><b>' + esc(s.no_spk) + '</b></span><span>Kode: <b>' + esc(s.kode_unik) + '</b></span><span>• ' + esc(s.nama_pelanggan) + '</span><span>• Mekanik: ' + esc(s.nama_mekanik) + '</span></div>' +
            '<div style="font-size:13px;margin-top:5px;" class="muted">' + esc(s.keluhan) + '</div></div>' +
            '<div class="spk-card-right"><b class="tabular" style="font-size:16px;color:var(--accent);">' + rp(s.total_akhir || s.estimasi_total) + '</b>' +
            '<div class="row">' +
            (!s.estimasi_disetujui ? '<button class="btn sm success" data-app="' + s.id_spk + '">Setujui Estimasi</button>' : '') +
            '<button class="btn sm" data-edit="' + s.id_spk + '">Detail / Edit</button>' +
            (s.status === 'Selesai' ? '<a class="btn sm primary" href="#/kasir">Bayar</a>' : '') +
            '</div></div></div>';
        }).join('') || '<div class="card empty"><div class="e-ico">' + w.ikon('wrench', 24) + '</div><b>Belum Ada SPK</b><p style="margin:0;">Klik "+ Buat SPK Baru" untuk menerima kendaraan.</p></div>') + '</div>';

      ctx.el.querySelectorAll('[data-st]').forEach(function (ch) {
        ch.onclick = function () { window.location.hash = '#/spk' + (ch.getAttribute('data-st') ? '?status=' + encodeURIComponent(ch.getAttribute('data-st')) : ''); };
      });
      ctx.el.querySelector('#spkCari').onkeydown = function (e) {
        if (e.key === 'Enter') window.location.hash = '#/spk?cari=' + encodeURIComponent(e.target.value.trim());
      };
      ctx.el.querySelector('#btnNewSpk').onclick = function () { openSpkModal(null); };
      ctx.el.querySelectorAll('[data-edit]').forEach(function (b) {
        b.onclick = function () { w.T('spk.detail', { id_spk: b.getAttribute('data-edit') }).then(openSpkModal); };
      });
      ctx.el.querySelectorAll('[data-app]').forEach(function (b) {
        b.onclick = function () {
          w.T('spk.approveEstimasi', { id_spk: b.getAttribute('data-app') }).then(function () {
            toast('Estimasi disetujui & stok sparepart terpotong otomatis!'); w.Router.tampilkan();
          }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    });
  }

  function openSpkModal(existing) {
    Promise.all([w.Q('jasa.list', {}), w.Q('part.list', {}), w.Q('mekanik.list', {})]).then(function (arr) {
      var jasaList = (arr[0] && arr[0].rows) || [];
      var partList = (arr[1] && arr[1].rows) || [];
      var mekList = (arr[2] && arr[2].rows) || [];
      var items = existing && existing.items ? existing.items.slice() : [];
      var back = document.createElement('div');
      back.className = 'modal-backdrop';
      back.innerHTML = '<div class="modal-box wide"><div class="modal-head"><h3>' + (existing ? ('Detail SPK ' + esc(existing.no_spk) + ' (Kode: ' + esc(existing.kode_unik) + ')') : 'Buat SPK Baru') + '</h3><button class="icon-btn" id="spX">' + w.ikon('x', 18) + '</button></div>' +
        '<div class="grid-3">' +
        '  <div class="field"><label>Nomor Polisi *</label><input class="input" id="spNopol" value="' + esc((existing && existing.nopol) || '') + '" placeholder="B 1234 ABC" style="text-transform:uppercase;font-weight:700;"></div>' +
        '  <div class="field"><label>Merk Mobil</label><input class="input" id="spMerk" value="' + esc((existing && existing.merk) || '') + '" placeholder="Toyota"></div>' +
        '  <div class="field"><label>Model Mobil</label><input class="input" id="spModel" value="' + esc((existing && existing.model) || '') + '" placeholder="Avanza"></div>' +
        '</div>' +
        '<div class="grid-3">' +
        '  <div class="field"><label>Nama Pelanggan *</label><input class="input" id="spNama" value="' + esc((existing && existing.nama_pelanggan) || '') + '"></div>' +
        '  <div class="field"><label>No. WhatsApp *</label><input class="input" id="spWa" value="' + esc((existing && existing.no_wa) || '') + '" placeholder="0812..."></div>' +
        '  <div class="field"><label>KM Masuk</label><input class="input" type="number" id="spKm" value="' + esc((existing && existing.km_masuk) || 0) + '"></div>' +
        '</div>' +
        '<div class="grid-2">' +
        '  <div class="field"><label>Mekanik yang Ditugaskan</label><select class="select" id="spMek"><option value="">— Pilih Mekanik —</option>' + mekList.map(function (m) { return '<option value="' + m.id_user + '"' + (existing && existing.id_mekanik === m.id_user ? ' selected' : '') + '>' + esc(m.nama) + '</option>'; }).join('') + '</select></div>' +
        '  <div class="field"><label>Persetujuan Pelanggan</label><label class="switch" style="height:42px;"><input type="checkbox" id="spSetuju"' + (existing && existing.estimasi_disetujui ? ' checked' : '') + '><span class="slider"></span>Estimasi Disetujui Pelanggan</label></div>' +
        '</div>' +
        '<div class="field"><label>Keluhan Kendaraan *</label><textarea class="textarea" id="spKel">' + esc((existing && existing.keluhan) || '') + '</textarea></div>' +
        '<div class="card" style="padding:12px;background:var(--surface-2);">' +
        '  <div class="row" style="margin-bottom:8px;">' +
        '    <select class="select" id="addJasa" style="flex:1;"><option value="">+ Tambah Jasa...</option>' + jasaList.map(function (j) { return '<option value="' + j.id_jasa + '">' + esc(j.nama_jasa) + ' (' + rp(j.harga_jasa) + ')</option>'; }).join('') + '</select>' +
        '    <select class="select" id="addPart" style="flex:1;"><option value="">+ Tambah Sparepart...</option>' + partList.map(function (pt) { return '<option value="' + pt.id_sparepart + '">' + esc(pt.nama_part) + ' (Stok: ' + pt.stok + ' · ' + rp(pt.harga_jual) + ')</option>'; }).join('') + '</select>' +
        '  </div>' +
        '  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item</th><th style="width:80px;">Qty</th><th class="text-right">Harga</th><th class="text-right">Subtotal</th><th></th></tr></thead><tbody id="spItems"></tbody></table></div>' +
        '  <div class="row" style="justify-content:flex-end;margin-top:8px;"><span>Total Estimasi: <b id="spTot" style="color:var(--accent);font-size:18px;" class="tabular">Rp 0</b></span></div>' +
        '</div>' +
        '<div class="row" style="justify-content:space-between;">' +
        '  <div class="row">' +
        (existing ? '<button class="btn sm navy" id="spPrint">' + w.ikon('printer', 15) + ' Cetak SPK</button><button class="btn sm success" id="spWaBtn">' + w.ikon('send', 15) + ' Kirim WA</button>' : '') +
        '  </div>' +
        '  <button class="btn primary lg pill" id="spSave">Simpan SPK</button>' +
        '</div></div>';
      document.getElementById('modalRoot').appendChild(back);

      function renderItems() {
        var tot = 0;
        back.querySelector('#spItems').innerHTML = items.map(function (it, idx) {
          var sub = (Number(it.qty) || 1) * (Number(it.harga_satuan) || 0);
          tot += sub;
          return '<tr><td><span class="badge no-dot ' + (it.tipe_item === 'JASA' ? 'st-dikerjakan' : 'st-menunggu') + '">' + it.tipe_item + '</span> ' + esc(it.nama_item) + '</td>' +
            '<td><input class="input" type="number" min="1" style="height:34px;" data-qty="' + idx + '" value="' + it.qty + '"></td>' +
            '<td class="text-right tabular">' + rp(it.harga_satuan) + '</td><td class="text-right tabular">' + rp(sub) + '</td>' +
            '<td><button class="btn sm ghost" data-rm="' + idx + '">✕</button></td></tr>';
        }).join('') || '<tr><td colspan="5" class="muted">Belum ada item jasa / sparepart.</td></tr>';
        back.querySelector('#spTot').textContent = rp(tot);
        back.querySelectorAll('[data-qty]').forEach(function (inp) {
          inp.onchange = function () { items[Number(inp.getAttribute('data-qty'))].qty = Math.max(1, Number(inp.value) || 1); renderItems(); };
        });
        back.querySelectorAll('[data-rm]').forEach(function (b) {
          b.onclick = function () { items.splice(Number(b.getAttribute('data-rm')), 1); renderItems(); };
        });
      }
      back.querySelector('#addJasa').onchange = function (e) {
        var j = jasaList.find(function (x) { return x.id_jasa === e.target.value; });
        if (j) { items.push({ tipe_item: 'JASA', ref_id: j.id_jasa, nama_item: j.nama_jasa, satuan: 'jasa', qty: 1, harga_satuan: j.harga_jasa }); renderItems(); }
        e.target.value = '';
      };
      back.querySelector('#addPart').onchange = function (e) {
        var pt = partList.find(function (x) { return x.id_sparepart === e.target.value; });
        if (pt) {
          if (pt.stok <= 0) toast('Peringatan: stok ' + pt.nama_part + ' saat ini kosong!', 'warn');
          items.push({ tipe_item: 'PART', ref_id: pt.id_sparepart, nama_item: pt.nama_part, satuan: pt.satuan, qty: 1, harga_satuan: pt.harga_jual });
          renderItems();
        }
        e.target.value = '';
      };
      back.querySelector('#spX').onclick = function () { back.remove(); };
      if (existing) {
        back.querySelector('#spPrint').onclick = function () { w.StrukUI.pratinjau({ jenis: 'SPK', data: mapStrukSpk(existing), nomor: existing.no_spk, waNomor: existing.no_wa }); };
        back.querySelector('#spWaBtn').onclick = function () {
          w.StrukPrinter.bukaWa(existing.no_wa, 'Halo ' + existing.nama_pelanggan + ', berikut detail SPK *' + existing.no_spk + '* (' + existing.nopol + '):\nKode Cek Status: *' + existing.kode_unik + '*\nTotal Estimasi: *' + rp(existing.estimasi_total) + '*\nMohon konfirmasi persetujuannya.');
        };
      }
      back.querySelector('#spSave').onclick = function () {
        w.T('spk.save', {
          id_spk: existing ? existing.id_spk : '',
          nopol: back.querySelector('#spNopol').value.trim().toUpperCase(),
          merk: back.querySelector('#spMerk').value.trim(),
          model: back.querySelector('#spModel').value.trim(),
          nama_pelanggan: back.querySelector('#spNama').value.trim(),
          no_wa: back.querySelector('#spWa').value.trim(),
          km_masuk: Number(back.querySelector('#spKm').value) || 0,
          id_mekanik: back.querySelector('#spMek').value,
          estimasi_disetujui: back.querySelector('#spSetuju').checked,
          keluhan: back.querySelector('#spKel').value.trim(),
          items: items
        }).then(function (saved) {
          toast('SPK ' + saved.no_spk + ' tersimpan!'); back.remove(); w.Router.tampilkan();
        }).catch(function (e) { toast(e.message, 'err'); });
      };
      renderItems();
    });
  }

  /* ================= 4. TUGAS MEKANIK (MOBILE-FIRST TOMBOL 50px) ================= */
  function renderMekanik(ctx) {
    return w.Q('spk.list', {}).then(function (r) {
      if (ctx.basi()) return;
      var rows = ((r && r.rows) || []).filter(function (s) { return s.status !== 'Dibayar'; });
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Halo, ' + esc((w.Sesi.me && w.Sesi.me.nama) || 'Mekanik') + '</h1><p>Daftar tugas servis yang ditugaskan kepada Anda.</p></div></div>' +
        '<div style="display:grid;gap:14px;">' + (rows.map(function (s) {
          return '<div class="mek-card">' +
            '<div class="row" style="justify-content:space-between;"><span class="nopol-tag" style="font-size:17px;padding:5px 12px;">' + esc(s.nopol) + '</span><span class="badge ' + badgeCls(s.status) + '" style="font-size:13px;">' + esc(s.status) + '</span></div>' +
            '<div><b style="font-size:18px;">' + esc(s.mobil || 'Kendaraan') + '</b> · <small class="muted">' + esc(s.no_spk) + '</small></div>' +
            '<div style="background:var(--surface-2);padding:12px;border-radius:12px;border:1px solid var(--border);"><small class="muted">KELUHAN</small><div style="font-size:15px;font-weight:600;">' + esc(s.keluhan) + '</div></div>' +
            (!s.estimasi_disetujui ? '<div class="alert-strip warn"><span>⏳ Tunggu persetujuan estimasi dari Admin sebelum mulai mengerjakan.</span></div>' : '') +
            '<textarea class="textarea" data-cat="' + s.id_spk + '" placeholder="Tulis catatan pengerjaan / temuan mekanik...">' + esc(s.catatan_mekanik || '') + '</textarea>' +
            '<div class="mek-actions">' +
            '  <button class="btn blue" data-mst="Dikerjakan" data-id="' + s.id_spk + '"' + (!s.estimasi_disetujui ? ' disabled' : '') + '>Mulai Kerjakan</button>' +
            '  <button class="btn warn" data-mst="Menunggu Sparepart" data-id="' + s.id_spk + '">Tunggu Part</button>' +
            '  <button class="btn success" data-mst="Selesai" data-id="' + s.id_spk + '">Tandai Selesai</button>' +
            '</div></div>';
        }).join('') || '<div class="card empty"><div class="e-ico">' + w.ikon('check', 28) + '</div><b>Tidak Ada Antrean Tugas</b><p style="margin:0;">Semua pekerjaan Anda sudah beres. Kerja bagus!</p></div>') + '</div>';

      ctx.el.querySelectorAll('[data-mst]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-id');
          var cat = ctx.el.querySelector('[data-cat="' + id + '"]').value;
          w.T('spk.updateStatus', { id_spk: id, status: b.getAttribute('data-mst'), catatan_mekanik: cat })
            .then(function () { toast('Status diperbarui menjadi ' + b.getAttribute('data-mst')); w.Router.tampilkan(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    });
  }

  /* ================= 5. PELANGGAN & RIWAYAT SERVIS ================= */
  function renderPelanggan(ctx) {
    return w.Q('pelanggan.list', { cari: ctx.q.cari || '' }).then(function (r) {
      if (ctx.basi()) return;
      var rows = (r && r.rows) || [];
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Pelanggan & Kendaraan</h1><p>Pencarian cepat berdasarkan Nomor Polisi beserta riwayat servis lengkap.</p></div>' +
        '<button class="btn primary pill" id="plgAdd">' + w.ikon('plus', 16) + ' Tambah Pelanggan</button></div>' +
        '<div class="card"><div class="toolbar"><input class="input" id="plgCari" value="' + esc(ctx.q.cari || '') + '" placeholder="Cari Nopol, Nama, atau WA..." style="max-width:300px;"></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nopol</th><th>Kendaraan</th><th>Pelanggan</th><th>WhatsApp</th><th>Servis Terakhir</th><th>Berikutnya</th><th></th></tr></thead><tbody>' +
        (rows.map(function (k) {
          return '<tr><td><span class="nopol-tag">' + esc(k.nopol) + '</span></td><td>' + esc((k.merk + ' ' + k.model + ' ' + k.tahun).trim()) + '</td>' +
            '<td><b>' + esc(k.nama_pelanggan) + '</b></td><td class="tabular">' + esc(k.no_wa) + '</td>' +
            '<td>' + esc(k.tgl_servis_terakhir || '-') + ' (' + k.total_servis + 'x)</td><td>' + esc(k.tgl_servis_berikutnya || '-') + '</td>' +
            '<td><button class="btn sm" data-riw="' + k.id_kendaraan + '">Riwayat</button></td></tr>';
        }).join('') || '<tr><td colspan="7" class="muted">Belum ada data kendaraan.</td></tr>') + '</tbody></table></div></div>';

      ctx.el.querySelector('#plgCari').onkeydown = function (e) { if (e.key === 'Enter') window.location.hash = '#/pelanggan?cari=' + encodeURIComponent(e.target.value.trim()); };
      ctx.el.querySelector('#plgAdd').onclick = function () {
        var back = document.createElement('div');
        back.className = 'modal-backdrop';
        back.innerHTML = '<div class="modal-box"><div class="modal-head"><h3>Tambah Pelanggan & Mobil</h3><button class="icon-btn" id="px">' + w.ikon('x', 18) + '</button></div>' +
          '<div class="grid-2"><div class="field"><label>Nama *</label><input class="input" id="pN"></div><div class="field"><label>No. WA *</label><input class="input" id="pW"></div></div>' +
          '<div class="grid-2"><div class="field"><label>Email</label><input class="input" id="pE"></div><div class="field"><label>Nopol *</label><input class="input" id="pNp" style="text-transform:uppercase;font-weight:700;"></div></div>' +
          '<div class="grid-3"><div class="field"><label>Merk</label><input class="input" id="pM"></div><div class="field"><label>Model</label><input class="input" id="pMo"></div><div class="field"><label>Tahun</label><input class="input" id="pT"></div></div>' +
          '<button class="btn primary pill" id="pSv">Simpan</button></div>';
        document.getElementById('modalRoot').appendChild(back);
        back.querySelector('#px').onclick = function () { back.remove(); };
        back.querySelector('#pSv').onclick = function () {
          w.T('pelanggan.save', {
            nama_pelanggan: back.querySelector('#pN').value, no_wa: back.querySelector('#pW').value,
            email: back.querySelector('#pE').value, nopol: back.querySelector('#pNp').value,
            merk: back.querySelector('#pM').value, model: back.querySelector('#pMo').value, tahun: back.querySelector('#pT').value
          }).then(function () { toast('Pelanggan tersimpan'); back.remove(); w.Router.tampilkan(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      };
      ctx.el.querySelectorAll('[data-riw]').forEach(function (b) {
        b.onclick = function () {
          w.T('kendaraan.riwayat', { id_kendaraan: b.getAttribute('data-riw') }).then(function (r) {
            var back = document.createElement('div');
            back.className = 'drawer-backdrop';
            back.innerHTML = '<div class="drawer-box"><div class="modal-head"><h3>Riwayat ' + esc(r.kendaraan.nopol) + '</h3><button class="icon-btn" id="rx">' + w.ikon('x', 18) + '</button></div>' +
              '<div><b>' + esc(r.pelanggan.nama) + '</b> · ' + esc(r.kendaraan.merk + ' ' + r.kendaraan.model) + '</div>' +
              '<div class="spec-strip" style="grid-template-columns:repeat(2,1fr);"><div class="spec-tile"><small>Total Kunjungan</small><b>' + r.riwayat.length + 'x</b></div><div class="spec-tile"><small>KM Terakhir</small><b>' + Number(r.kendaraan.km_terakhir || 0).toLocaleString('id-ID') + '</b></div></div>' +
              r.riwayat.map(function (h) {
                return '<div class="card" style="padding:12px;"><div class="row" style="justify-content:space-between;"><b>' + esc(h.no_spk) + '</b><span class="badge ' + badgeCls(h.status) + '">' + esc(h.status) + '</span></div>' +
                  '<small class="muted">' + esc(h.tanggal_masuk) + ' · Mekanik: ' + esc(h.nama_mekanik) + '</small><div style="margin:6px 0;">' + esc(h.keluhan) + '</div>' +
                  '<b class="tabular" style="color:var(--accent);">' + rp(h.total_akhir || h.estimasi_total) + '</b></div>';
              }).join('') + '</div>';
            document.getElementById('modalRoot').appendChild(back);
            back.querySelector('#rx').onclick = function () { back.remove(); };
            back.addEventListener('click', function (e) { if (e.target === back) back.remove(); });
          });
        };
      });
    });
  }

  /* ================= 6. SPAREPART, STOK & MUTASI ================= */
  function renderSparepart(ctx) {
    var isOwner = w.Sesi.me && w.Sesi.me.role === 'Owner';
    return Promise.all([w.Q('part.list', {}), w.Q('part.mutasiList', {})]).then(function (arr) {
      if (ctx.basi()) return;
      var pl = arr[0] || { rows: [] };
      var ml = (arr[1] && arr[1].rows) || [];
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Sparepart & Stok</h1><p>Pemotongan stok otomatis saat estimasi SPK disetujui & peringatan stok minimum.</p></div>' +
        '<div class="row"><button class="btn sm" id="ptExp">' + w.ikon('download', 15) + ' Ekspor CSV</button><button class="btn primary pill" id="ptAdd">' + w.ikon('plus', 16) + ' Tambah Sparepart</button></div></div>' +
        '<div class="grid-3" style="margin-bottom:14px;">' +
        '  <div class="kpi-card"><span class="kpi-label">Total SKU</span><span class="kpi-val">' + pl.rows.length + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Stok Menipis</span><span class="kpi-val" style="color:var(--bad);">' + (pl.totalMenipis || 0) + '</span></div>' +
        (isOwner ? '<div class="kpi-card"><span class="kpi-label">Nilai Modal Stok</span><span class="kpi-val">' + rp(pl.totalNilaiModal) + '</span></div>' : '<div class="kpi-card"><span class="kpi-label">Mode Stok</span><span class="kpi-val" style="font-size:16px;">Auto-Potong SPK</span></div>') +
        '</div>' +
        '<div class="card" style="margin-bottom:16px;"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kode</th><th>Nama Sparepart</th><th>Kategori</th>' + (isOwner ? '<th class="text-right">Harga Beli</th>' : '') + '<th class="text-right">Harga Jual</th><th class="text-right">Stok</th><th>Aksi</th></tr></thead><tbody>' +
        pl.rows.map(function (pt) {
          return '<tr><td class="tabular"><b>' + esc(pt.kode_part) + '</b></td><td>' + esc(pt.nama_part) + '</td><td>' + esc(pt.kategori) + '</td>' +
            (isOwner ? '<td class="text-right tabular">' + rp(pt.harga_beli) + '</td>' : '') +
            '<td class="text-right tabular">' + rp(pt.harga_jual) + '</td>' +
            '<td class="text-right"><span class="badge no-dot ' + (pt.menipis ? 'st-merah' : 'st-selesai') + '">' + pt.stok + ' ' + esc(pt.satuan) + '</span></td>' +
            '<td><button class="btn sm" data-mut="' + pt.id_sparepart + '" data-nm="' + esc(pt.nama_part) + '">+ Stok / Opname</button></td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h3>Riwayat Mutasi Stok Terbaru</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Part</th><th>Tipe</th><th class="text-right">Qty</th><th class="text-right">Saldo</th><th>Ref</th><th>Oleh</th></tr></thead><tbody>' +
        ml.slice(0, 30).map(function (m) {
          return '<tr><td class="tabular">' + esc(String(m.tanggal).slice(0, 16)) + '</td><td>' + esc(m.nama_part) + '</td><td><span class="badge no-dot ' + (m.tipe === 'MASUK' ? 'st-selesai' : m.tipe === 'KELUAR_SPK' ? 'st-dikerjakan' : 'st-dibayar') + '">' + esc(m.tipe) + '</span></td><td class="text-right tabular">' + m.qty + '</td><td class="text-right tabular">' + m.stok_akhir + '</td><td>' + esc(m.ref_id) + '</td><td>' + esc(m.user) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';

      ctx.el.querySelector('#ptExp').onclick = function () {
        w.App.downloadCsv('stok_sparepart.csv', ['Kode', 'Nama', 'Kategori', 'Satuan', 'HargaJual', 'Stok', 'Min'], pl.rows.map(function (x) { return [x.kode_part, x.nama_part, x.kategori, x.satuan, x.harga_jual, x.stok, x.stok_minimum]; }));
      };
      ctx.el.querySelector('#ptAdd').onclick = function () {
        var back = document.createElement('div'); back.className = 'modal-backdrop';
        back.innerHTML = '<div class="modal-box"><div class="modal-head"><h3>Tambah Sparepart</h3><button class="icon-btn" id="px">' + w.ikon('x', 18) + '</button></div>' +
          '<div class="grid-2"><div class="field"><label>Kode Part</label><input class="input" id="mK"></div><div class="field"><label>Nama Part *</label><input class="input" id="mN"></div></div>' +
          '<div class="grid-3"><div class="field"><label>Kategori</label><input class="input" id="mKt" value="Umum"></div><div class="field"><label>Satuan</label><input class="input" id="mS" value="pcs"></div><div class="field"><label>Stok Min</label><input class="input" type="number" id="mMin" value="5"></div></div>' +
          '<div class="grid-3">' + (isOwner ? '<div class="field"><label>Harga Beli</label><input class="input" type="number" id="mHb" value="0"></div>' : '') +
          '<div class="field"><label>Harga Jual *</label><input class="input" type="number" id="mHj" value="0"></div><div class="field"><label>Stok Awal</label><input class="input" type="number" id="mSt" value="0"></div></div>' +
          '<button class="btn primary pill" id="mSv">Simpan Part</button></div>';
        document.getElementById('modalRoot').appendChild(back);
        back.querySelector('#px').onclick = function () { back.remove(); };
        back.querySelector('#mSv').onclick = function () {
          w.T('part.save', {
            kode_part: back.querySelector('#mK').value, nama_part: back.querySelector('#mN').value,
            kategori: back.querySelector('#mKt').value, satuan: back.querySelector('#mS').value,
            stok_minimum: Number(back.querySelector('#mMin').value) || 5,
            harga_beli: isOwner ? (Number(back.querySelector('#mHb').value) || 0) : 0,
            harga_jual: Number(back.querySelector('#mHj').value) || 0, stok: Number(back.querySelector('#mSt').value) || 0
          }).then(function () { toast('Sparepart tersimpan'); back.remove(); w.Router.tampilkan(); });
        };
      };
      ctx.el.querySelectorAll('[data-mut]').forEach(function (b) {
        b.onclick = function () {
          var qty = prompt('Tambah stok MASUK untuk ' + b.getAttribute('data-nm') + ' (masukkan angka jumlah):');
          if (!qty || isNaN(Number(qty))) return;
          w.T('part.mutasi', { id_sparepart: b.getAttribute('data-mut'), tipe: 'MASUK', qty: Number(qty), keterangan: 'Stok masuk manual' })
            .then(function () { toast('Stok diperbarui'); w.Router.tampilkan(); });
        };
      });
    });
  }

  /* ================= 7. KASIR, CHECKOUT & CETAK NOTA THERMAL ================= */
  function renderKasir(ctx) {
    var mode = ctx.q.mode || 'siap';
    return w.Q('kasir.list', { mode: mode }).then(function (r) {
      if (ctx.basi()) return;
      var rows = (r && r.rows) || [];
      var selected = rows[0] || null;
      var metode = 'Tunai';
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Kasir & Pembayaran</h1><p>Proses SPK selesai, hitung kembalian otomatis, & cetak nota thermal 58/80 mm ber-QR verifikasi.</p></div>' +
        '<div class="chip-row"><a class="chip ' + (mode === 'siap' ? 'active' : '') + '" href="#/kasir">Siap Bayar (Selesai)</a><a class="chip ' + (mode === 'dibayar' ? 'active' : '') + '" href="#/kasir?mode=dibayar">Riwayat Dibayar</a></div></div>' +
        '<div class="kasir-grid"><div class="spk-list" id="ksList">' + (rows.map(function (s, idx) {
          return '<div class="spk-card" style="cursor:pointer;' + (idx === 0 ? 'border-color:var(--accent);' : '') + '" data-kidx="' + idx + '">' +
            '<div><div class="row"><span class="nopol-tag">' + esc(s.nopol) + '</span><b>' + esc(s.nama_pelanggan) + '</b><span class="badge ' + badgeCls(s.status) + '">' + esc(s.status) + '</span></div>' +
            '<div class="spk-card-meta"><span>' + esc(s.no_spk) + '</span><span>• ' + esc(s.mobil) + '</span></div></div>' +
            '<b class="tabular" style="color:var(--accent);">' + rp(s.total_akhir) + '</b></div>';
        }).join('') || '<div class="card empty"><small>Belum ada SPK di kategori ini.</small></div>') + '</div><div id="ksPanel"></div></div>';

      function drawPanel() {
        var panel = ctx.el.querySelector('#ksPanel');
        if (!selected) { panel.innerHTML = '<div class="card empty"><small>Pilih SPK di sebelah kiri.</small></div>'; return; }
        if (selected.status === 'Dibayar') {
          panel.innerHTML = '<div class="card" style="display:grid;gap:12px;">' +
            '<div class="row" style="justify-content:space-between;"><h3>Nota ' + esc((selected.transaksi && selected.transaksi.no_nota) || '') + '</h3><span class="badge st-dibayar">Dibayar</span></div>' +
            '<div class="spec-strip" style="grid-template-columns:repeat(2,1fr);"><div class="spec-tile"><small>Kendaraan</small><b>' + esc(selected.nopol) + '</b></div><div class="spec-tile"><small>Total Lunas</small><b>' + rp(selected.total_akhir) + '</b></div></div>' +
            '<button class="btn primary lg pill block" id="ksReprint">' + w.ikon('printer', 18) + ' Pratinjau & Cetak Ulang Nota</button>' +
            '<button class="btn navy block pill" id="ksResi">' + w.ikon('receipt', 16) + ' Cetak Resi / Label Pengambilan</button></div>';
          panel.querySelector('#ksReprint').onclick = function () { w.StrukUI.pratinjau({ jenis: 'STRUK', data: mapStrukNota(selected), nomor: (selected.transaksi && selected.transaksi.no_nota) || selected.no_spk, waNomor: selected.no_wa }); };
          panel.querySelector('#ksResi').onclick = function () {
            w.StrukUI.pratinjau({ jenis: 'RESI', data: { TOKO_NAMA: tokoInfo().nama, RESI: (selected.transaksi && selected.transaksi.no_nota) || selected.no_spk, TANGGAL: (selected.transaksi && selected.transaksi.tanggal_bayar) || '', JAM: (selected.transaksi && selected.transaksi.jam_bayar) || '', KODE_RUTE: selected.nopol, PENGIRIM: tokoInfo().nama, PENGIRIM_HP: tokoInfo().wa, PENERIMA: selected.nama_pelanggan, PENERIMA_HP: selected.no_wa, ISI: 'Kunci & Dokumen ' + selected.nopol, TOTAL: selected.total_akhir, STATUS: 'LUNAS', URL_LACAK: w.StrukPrinter.urlVerifikasi(selected.transaksi.no_nota, selected.transaksi.kode_verifikasi) }, nomor: selected.nopol, waNomor: selected.no_wa });
          };
          return;
        }
        panel.innerHTML = '<div class="card" style="display:grid;gap:12px;">' +
          '<div class="row" style="justify-content:space-between;"><h3>Pembayaran ' + esc(selected.no_spk) + '</h3><span class="nopol-tag">' + esc(selected.nopol) + '</span></div>' +
          '<div class="tbl-wrap"><table class="tbl"><tbody>' + (selected.items || []).map(function (it) {
            return '<tr><td>' + esc(it.nama_item) + ' <small class="muted">(' + it.qty + 'x)</small></td><td class="text-right tabular">' + rp(it.subtotal) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div class="grid-2"><div class="field"><label>Diskon (Rp)</label><input class="input" type="number" id="ksDisc" value="' + (selected.diskon || 0) + '"></div>' +
          '<div class="field"><label>Total Tagihan</label><div id="ksTot" style="font-size:22px;font-weight:800;color:var(--accent);padding-top:6px;" class="tabular">' + rp(selected.total_akhir) + '</div></div></div>' +
          '<div class="field"><label>Metode Pembayaran</label><div class="method-seg"><button type="button" data-mt="Tunai" class="active">Tunai</button><button type="button" data-mt="Transfer">Transfer</button><button type="button" data-mt="QRIS">QRIS</button></div></div>' +
          '<div class="grid-2"><div class="field"><label>Jumlah Dibayar (Rp)</label><input class="input" type="number" id="ksPay" value="' + selected.total_akhir + '"></div>' +
          '<div class="field"><label>Kembalian</label><div id="ksKmb" style="font-size:19px;font-weight:800;color:var(--ok);padding-top:8px;" class="tabular">Rp 0</div></div></div>' +
          '<button class="btn success lg pill block" id="ksSubmit">' + w.ikon('check', 18) + ' Proses Pembayaran & Terbitkan Nota</button></div>';

        function calc() {
          var disc = Math.max(0, Number(panel.querySelector('#ksDisc').value) || 0);
          var tag = Math.max(0, Number(selected.estimasi_total) - disc);
          var pay = Number(panel.querySelector('#ksPay').value) || 0;
          panel.querySelector('#ksTot').textContent = rp(tag);
          panel.querySelector('#ksKmb').textContent = rp(Math.max(0, pay - tag));
        }
        panel.querySelector('#ksDisc').oninput = calc;
        panel.querySelector('#ksPay').oninput = calc;
        panel.querySelectorAll('[data-mt]').forEach(function (b) {
          b.onclick = function () { metode = b.getAttribute('data-mt'); panel.querySelectorAll('[data-mt]').forEach(function (x) { x.classList.toggle('active', x === b); }); };
        });
        panel.querySelector('#ksSubmit').onclick = function () {
          w.T('kasir.bayar', {
            id_spk: selected.id_spk,
            diskon: Number(panel.querySelector('#ksDisc').value) || 0,
            metode_bayar: metode,
            jumlah_bayar: Number(panel.querySelector('#ksPay').value) || 0
          }).then(function (res) {
            toast('Pembayaran berhasil! Nota ' + res.transaksi.no_nota + ' terbit.');
            var merged = Object.assign({}, selected, { status: 'Dibayar', transaksi: res.transaksi, total_akhir: res.transaksi.total_tagihan });
            w.StrukUI.pratinjau({ jenis: 'STRUK', data: mapStrukNota(merged), nomor: res.transaksi.no_nota, waNomor: selected.no_wa, onTutup: function () { w.Router.tampilkan(); } });
          }).catch(function (e) { toast(e.message, 'err'); });
        };
      }
      ctx.el.querySelectorAll('[data-kidx]').forEach(function (el) {
        el.onclick = function () { selected = rows[Number(el.getAttribute('data-kidx'))]; drawPanel(); };
      });
      drawPanel();
    });
  }

  /* ================= 8. PENGINGAT SERVIS BERKALA ================= */
  function renderReminder(ctx) {
    return w.Q('reminder.list', {}).then(function (r) {
      if (ctx.basi()) return;
      var rg = (r && r.ringkas) || {};
      var rows = (r && r.rows) || [];
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Pengingat Servis Otomatis</h1><p>Trigger harian pukul 08.00 WIB otomatis mengirim pengingat ke kendaraan jatuh tempo (maks. 25/batch).</p></div></div>' +
        '<div class="grid-4" style="margin-bottom:14px;">' +
        '  <div class="kpi-card"><span class="kpi-label">Terlewat / Hari Ini</span><span class="kpi-val" style="color:var(--bad);">' + (rg.terlewat || 0) + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Jatuh Tempo H-3</span><span class="kpi-val" style="color:var(--warn);">' + (rg.h3 || 0) + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Jatuh Tempo H-7</span><span class="kpi-val" style="color:var(--blue);">' + (rg.h7 || 0) + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Terkirim Bulan Ini</span><span class="kpi-val" style="color:var(--ok);">' + (rg.terkirimBulanIni || 0) + '</span></div>' +
        '</div>' +
        '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nopol</th><th>Mobil</th><th>Pelanggan</th><th>Target Servis</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        (rows.map(function (x) {
          var cls = x.urgensi === 'TERLEWAT' || x.urgensi === 'H-0' ? 'st-merah' : x.urgensi === 'AMAN' ? 'st-selesai' : 'st-menunggu';
          return '<tr><td><span class="nopol-tag">' + esc(x.nopol) + '</span></td><td>' + esc(x.merk + ' ' + x.model) + '</td><td>' + esc(x.nama_pelanggan) + '<br><small class="muted">' + esc(x.no_wa) + '</small></td>' +
            '<td>' + esc(x.tgl_servis_berikutnya) + '<br><small class="muted">' + Number(x.km_servis_berikutnya || 0).toLocaleString('id-ID') + ' KM</small></td>' +
            '<td><span class="badge ' + cls + '">' + esc(x.urgensi) + '</span></td>' +
            '<td><div class="row"><button class="btn sm success" data-wa="' + esc(x.no_wa) + '" data-msg="Halo ' + esc(x.nama_pelanggan) + ', mobil ' + esc(x.nopol) + ' mendekati jadwal servis berkala (' + esc(x.tgl_servis_berikutnya) + '). Booking online di ' + esc(window.location.origin) + '">WA 1-Klik</button>' +
            '<button class="btn sm" data-qrm="' + x.id_kendaraan + '">Antrekan</button></div></td></tr>';
        }).join('') || '<tr><td colspan="6" class="muted">Semua kendaraan masih dalam jadwal servis aman.</td></tr>') + '</tbody></table></div></div>';

      ctx.el.querySelectorAll('[data-wa]').forEach(function (b) { b.onclick = function () { w.StrukPrinter.bukaWa(b.getAttribute('data-wa'), b.getAttribute('data-msg')); }; });
      ctx.el.querySelectorAll('[data-qrm]').forEach(function (b) {
        b.onclick = function () { w.T('reminder.kirimManual', { id_kendaraan: b.getAttribute('data-qrm'), kanal: 'WA' }).then(function () { toast('Pengingat ditambahkan ke antrean'); }); };
      });
    });
  }

  /* ================= 9. KEUANGAN, HPP & LABA RUGI SEDERHANA ================= */
  function renderKeuangan(ctx) {
    var today = new Date().toISOString().slice(0, 10);
    var dari = ctx.q.dari || (today.slice(0, 7) + '-01');
    var sampai = ctx.q.sampai || today;
    return w.Q('keuangan.report', { dari: dari, sampai: sampai }).then(function (r) {
      if (ctx.basi()) return;
      var rg = r.ringkas || {};
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>Keuangan & Laba Rugi Sederhana</h1><p>Pemasukan − Modal Sparepart (HPP) − Pengeluaran Operasional = Laba Bersih.</p></div>' +
        '<div class="row no-print"><button class="btn sm" id="keExp">' + w.ikon('download', 15) + ' Ekspor CSV</button><button class="btn sm navy" id="kePrint">' + w.ikon('printer', 15) + ' Cetak PDF</button><button class="btn sm primary" id="keOut">+ Pengeluaran</button></div></div>' +
        '<div class="toolbar no-print"><div class="row"><input class="input" type="date" id="keDari" value="' + dari + '" style="width:auto;"><span>s/d</span><input class="input" type="date" id="keSampai" value="' + sampai + '" style="width:auto;"><button class="btn sm navy" id="keGo">Terapkan</button></div></div>' +
        '<div class="grid-4" style="margin-bottom:16px;">' +
        '  <div class="kpi-card"><span class="kpi-label">Pemasukan (Omzet)</span><span class="kpi-val" style="color:var(--blue);">' + rp(rg.omzet) + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">− Modal Sparepart (HPP)</span><span class="kpi-val" style="color:var(--warn);">' + rp(rg.hppPart) + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">− Pengeluaran Operasional</span><span class="kpi-val" style="color:var(--bad);">' + rp(rg.pengeluaran) + '</span></div>' +
        '  <div class="kpi-card" style="border-color:var(--ok);"><span class="kpi-label">= Laba Bersih Sederhana</span><span class="kpi-val" style="color:var(--ok);">' + rp(rg.labaBersih) + '</span><small class="muted">Setelah gaji dibayar: ' + rp(rg.labaSetelahGaji) + '</small></div>' +
        '</div>' +
        '<div class="card" style="margin-bottom:16px;"><div class="card-h"><h3>Ringkasan Transaksi Lunas</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>No. Nota</th><th>Nopol</th><th>Metode</th><th class="text-right">Jasa</th><th class="text-right">Part</th><th class="text-right">HPP</th><th class="text-right">Total</th><th class="text-right">Margin</th></tr></thead><tbody>' +
        (r.transaksi || []).map(function (t) {
          return '<tr><td class="tabular">' + esc(t.tanggal_bayar) + '</td><td><b>' + esc(t.no_nota) + '</b></td><td>' + esc(t.nopol) + '</td><td>' + esc(t.metode_bayar) + '</td>' +
            '<td class="text-right tabular">' + rp(t.total_jasa) + '</td><td class="text-right tabular">' + rp(t.total_part) + '</td><td class="text-right tabular">' + rp(t.hpp_part) + '</td>' +
            '<td class="text-right tabular"><b>' + rp(t.total_tagihan) + '</b></td><td class="text-right tabular" style="color:var(--ok);">' + rp(t.margin) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h3>Daftar Pengeluaran Operasional</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th class="text-right">Nominal</th><th>Oleh</th></tr></thead><tbody>' +
        (r.pengeluaran || []).map(function (x) { return '<tr><td>' + esc(x.tanggal) + '</td><td>' + esc(x.kategori) + '</td><td>' + esc(x.keterangan) + '</td><td class="text-right tabular">' + rp(x.nominal) + '</td><td>' + esc(x.input_by) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';

      ctx.el.querySelector('#keGo').onclick = function () { window.location.hash = '#/keuangan?dari=' + ctx.el.querySelector('#keDari').value + '&sampai=' + ctx.el.querySelector('#keSampai').value; };
      ctx.el.querySelector('#kePrint').onclick = function () { window.print(); };
      ctx.el.querySelector('#keExp').onclick = function () {
        w.App.downloadCsv('keuangan_' + dari + '_' + sampai + '.csv', ['Tanggal', 'Nota', 'Nopol', 'Metode', 'Jasa', 'Part', 'HPP', 'Total', 'Margin'], (r.transaksi || []).map(function (t) { return [t.tanggal_bayar, t.no_nota, t.nopol, t.metode_bayar, t.total_jasa, t.total_part, t.hpp_part, t.total_tagihan, t.margin]; }));
      };
      ctx.el.querySelector('#keOut').onclick = function () {
        var ket = prompt('Keterangan pengeluaran (mis. Listrik bengkel):'); if (!ket) return;
        var nom = prompt('Nominal pengeluaran (Rp):'); if (!nom || isNaN(Number(nom))) return;
        w.T('pengeluaran.save', { kategori: 'Operasional', keterangan: ket, nominal: Number(nom) }).then(function () { toast('Pengeluaran dicatat'); w.Router.tampilkan(); });
      };
    });
  }

  /* ================= 10. PENGGAJIAN & KOMISI MEKANIK ================= */
  function renderGaji(ctx) {
    var periode = ctx.q.periode || new Date().toISOString().slice(0, 7);
    var isOwner = w.Sesi.me && w.Sesi.me.role === 'Owner';
    return w.Q('gaji.list', { periode: periode }).then(function (r) {
      if (ctx.basi()) return;
      ctx.el.innerHTML =
        '<div class="page-head"><div><h1>' + (isOwner ? 'Penggajian & Komisi Mekanik' : 'Komisi & Slip Gaji Saya') + '</h1><p>Periode: <b>' + esc(periode) + '</b></p></div>' +
        '<div class="row"><input class="input" type="month" id="gjPer" value="' + esc(periode) + '" style="width:auto;">' +
        (isOwner ? '<button class="btn primary pill" id="gjGen">Hitung Ulang Gaji</button>' : '') + '</div></div>' +
        '<div class="card" style="margin-bottom:16px;"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Karyawan</th><th class="text-right">Gaji Pokok</th><th class="text-right">Komisi SPK</th><th class="text-right">Tunj/Bonus</th><th class="text-right">Pot/Kasbon</th><th class="text-right">Gaji Bersih</th><th>Status</th>' + (isOwner ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>' +
        ((r.rows || []).map(function (g) {
          var cls = g.status === 'Dibayar' ? 'st-selesai' : g.status === 'Disetujui' ? 'st-dikerjakan' : 'st-antre';
          return '<tr><td><b>' + esc(g.nama_user) + '</b><br><small class="muted">' + esc(g.role) + '</small></td>' +
            '<td class="text-right tabular">' + rp(g.gaji_pokok) + '</td><td class="text-right tabular">' + rp(g.total_komisi_spk) + '</td>' +
            '<td class="text-right tabular">' + rp(Number(g.total_tunjangan) + Number(g.total_bonus)) + '</td>' +
            '<td class="text-right tabular">' + rp(Number(g.total_potongan) + Number(g.total_kasbon)) + '</td>' +
            '<td class="text-right tabular"><b>' + rp(g.gaji_bersih) + '</b></td><td><span class="badge ' + cls + '">' + esc(g.status) + '</span></td>' +
            (isOwner ? '<td><div class="row">' + (g.status === 'Draft' ? '<button class="btn sm blue" data-gst="Disetujui" data-id="' + g.id_gaji + '">Setujui</button>' : '') + (g.status === 'Disetujui' ? '<button class="btn sm success" data-gst="Dibayar" data-id="' + g.id_gaji + '">Bayar</button>' : '') + '</div></td>' : '') + '</tr>';
        }).join('') || '<tr><td colspan="8" class="muted">Belum ada slip gaji untuk periode ini.' + (isOwner ? ' Klik "Hitung Ulang Gaji".' : '') + '</td></tr>') + '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h3>Rincian Komisi Otomatis (SPK Dibayar)</h3></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>SPK</th><th>Nopol</th><th>Mekanik</th><th>Item Jasa</th><th class="text-right">Komisi</th></tr></thead><tbody>' +
        ((r.komisiLive || []).map(function (km) { return '<tr><td>' + esc(km.no_spk) + '</td><td>' + esc(km.nopol) + '</td><td>' + esc(km.nama_user) + '</td><td>' + esc(km.nama_item) + '</td><td class="text-right tabular">' + rp(km.komisi_nominal) + '</td></tr>'; }).join('') || '<tr><td colspan="5" class="muted">Belum ada komisi SPK lunas bulan ini.</td></tr>') + '</tbody></table></div></div>';

      ctx.el.querySelector('#gjPer').onchange = function (e) { window.location.hash = '#/gaji?periode=' + e.target.value; };
      var gen = ctx.el.querySelector('#gjGen');
      if (gen) gen.onclick = function () { w.T('gaji.generate', { periode: periode }).then(function () { toast('Gaji & komisi dihitung ulang'); w.Router.tampilkan(); }); };
      ctx.el.querySelectorAll('[data-gst]').forEach(function (b) {
        b.onclick = function () { w.T('gaji.statusUpdate', { id_gaji: b.getAttribute('data-id'), status: b.getAttribute('data-gst') }).then(function () { toast('Status slip diperbarui'); w.Router.tampilkan(); }); };
      });
    });
  }

  /* ================= 11. DESAIN STRUK & PENGATURAN PRINTER ================= */
  function renderStrukAdmin(ctx) {
    ctx.el.innerHTML =
      '<div class="page-head"><div><h1>Desain Struk, SPK & Printer Thermal</h1><p>Edit tata letak struk 58/80 mm secara langsung dengan pratinjau 1:1 dan pengaturan default printer.</p></div></div>' +
      '<div class="tabs"><button class="tab-btn active" data-st="editor">Editor Model</button><button class="tab-btn" data-st="printer">Pengaturan Printer</button></div><div id="stAdminBody"></div>';
    var box = ctx.el.querySelector('#stAdminBody');
    var aksiFn = function (n, d) { return w.T(n, d); };
    var segarkanFn = function () { w.T('struk.list', {}).then(function (r) { w.StrukPrinter.pasang({ templates: r.templates, server: r.printer }); }); };
    ctx.el.querySelectorAll('[data-st]').forEach(function (b) {
      b.onclick = function () {
        ctx.el.querySelectorAll('[data-st]').forEach(function (x) { x.classList.toggle('active', x === b); });
        if (b.getAttribute('data-st') === 'editor') w.StrukUI.editor(box, { aksi: aksiFn, segarkan: segarkanFn });
        else w.StrukUI.pengaturan(box, { aksi: aksiFn });
      };
    });
    w.StrukUI.editor(box, { aksi: aksiFn, segarkan: segarkanFn });
  }

  /* ================= 12. PENGATURAN, LOGIN GMAIL, MASTER JASA, AKUN, AUDIT & MIGRASI ================= */
  function openUserModal(existing, isOwner, onSaved) {
    var back = document.createElement('div');
    back.className = 'modal-backdrop';
    var rolesOpts = isOwner
      ? ['Owner', 'Admin', 'Mekanik']
      : ['Admin', 'Mekanik'];
    var curRole = (existing && existing.role) || 'Mekanik';
    back.innerHTML =
      '<div class="modal-box"><div class="modal-head">' +
      '<h3>' + (existing ? ('Edit Pengguna — ' + esc(existing.username)) : 'Tambah Akun Pengguna') + '</h3>' +
      '<button class="icon-btn" id="umX">' + w.ikon('x', 18) + '</button></div>' +
      '<form id="umForm" style="display:grid;gap:12px;">' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>Username *</label><input class="input" id="umUser" value="' + esc((existing && existing.username) || '') + '" placeholder="huruf kecil tanpa spasi" required></div>' +
      '    <div class="field"><label>Nama Lengkap *</label><input class="input" id="umNama" value="' + esc((existing && existing.nama) || '') + '" placeholder="Nama Staf / Mekanik" required></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>Email Gmail (untuk Login Google)</label><input class="input" type="email" id="umEmail" value="' + esc((existing && existing.email) || '') + '" placeholder="nama@gmail.com"></div>' +
      '    <div class="field"><label>No. WhatsApp</label><input class="input" id="umWa" value="' + esc((existing && existing.no_wa) || '') + '" placeholder="0812xxxxxxxx" inputmode="tel"></div>' +
      '  </div>' +
      '  <div class="grid-3">' +
      '    <div class="field"><label>Peran *</label><select class="select" id="umRole">' +
      rolesOpts.map(function (rl) { return '<option value="' + rl + '"' + (curRole === rl ? ' selected' : '') + '>' + rl + '</option>'; }).join('') +
      '    </select></div>' +
      '    <div class="field"><label>Gaji Pokok (Rp)</label><input class="input" type="number" min="0" id="umGp" value="' + esc(existing ? existing.gaji_pokok : 0) + '"></div>' +
      '    <div class="field"><label>Komisi Default (%)</label><input class="input" type="number" min="0" max="100" id="umKm" value="' + esc(existing ? existing.persen_komisi_default : 0) + '"></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="field"><label>' + (existing ? 'Reset Kata Sandi (opsional, min. 6)' : 'Kata Sandi (kosong = otomatis)') + '</label><input class="input" type="password" id="umPass" placeholder="' + (existing ? 'Kosongkan bila tidak diubah' : 'Kosongkan untuk sandi acak') + '"></div>' +
      '    <div class="field"><label>Status Akun</label><label class="switch" style="height:42px;"><input type="checkbox" id="umAktif"' + (!existing || existing.aktif ? ' checked' : '') + '><span class="slider"></span>Aktif</label></div>' +
      '  </div>' +
      '  <div id="umErr" class="err-msg"></div>' +
      '  <div class="row" style="justify-content:flex-end;">' +
      '    <button type="button" class="btn" id="umCancel">Batal</button>' +
      '    <button type="submit" class="btn primary pill" id="umSave">Simpan Pengguna</button>' +
      '  </div>' +
      '</form></div>';
    document.getElementById('modalRoot').appendChild(back);
    var close = function () { back.remove(); };
    back.querySelector('#umX').onclick = close;
    back.querySelector('#umCancel').onclick = close;
    back.addEventListener('click', function (e) { if (e.target === back) close(); });

    back.querySelector('#umForm').onsubmit = function (e) {
      e.preventDefault();
      var err = back.querySelector('#umErr');
      err.textContent = '';
      var btn = back.querySelector('#umSave');
      btn.disabled = true; btn.textContent = 'Menyimpan...';
      w.T('users.save', {
        id_user: existing ? existing.id_user : '',
        username: back.querySelector('#umUser').value.trim(),
        nama: back.querySelector('#umNama').value.trim(),
        email: back.querySelector('#umEmail').value.trim(),
        no_wa: back.querySelector('#umWa').value.trim(),
        role: back.querySelector('#umRole').value,
        gaji_pokok: Number(back.querySelector('#umGp').value) || 0,
        persen_komisi_default: Number(back.querySelector('#umKm').value) || 0,
        password: back.querySelector('#umPass').value.trim(),
        aktif: back.querySelector('#umAktif').checked
      }).then(function (res) {
        if (existing) {
          toast('Akun ' + res.username + ' berhasil diperbarui!', 'ok');
        } else {
          toast('Akun dibuat! Sandi sementara: ' + (res.sandiSementara || '(sesuai input)'), 'ok');
        }
        close();
        if (onSaved) onSaved();
      }).catch(function (ex) {
        err.textContent = ex.message;
        btn.disabled = false; btn.textContent = 'Simpan Pengguna';
      });
    };
  }

  function renderPengaturan(ctx) {
    var isOwner = w.Sesi.me && w.Sesi.me.role === 'Owner';
    var defaultTab = (ctx.q && ctx.q.tab) || (isOwner ? 'profil' : 'users');
    if (!isOwner) defaultTab = 'users';

    var tabsHtml = isOwner
      ? '  <button class="tab-btn" data-pt="profil">Profil Bengkel</button>' +
        '  <button class="tab-btn" data-pt="gmail">Login Gmail (OAuth)</button>' +
        '  <button class="tab-btn" data-pt="jasa">Master Jasa</button>' +
        '  <button class="tab-btn" data-pt="users">Akun Pengguna</button>' +
        '  <button class="tab-btn" data-pt="migrasi">Migrasi Database</button>' +
        '  <button class="tab-btn" data-pt="audit">Audit Log</button>'
      : '  <button class="tab-btn" data-pt="users">Akun Pengguna</button>';

    ctx.el.innerHTML =
      '<div class="page-head"><div><h1>Pengaturan Bengkel & Sistem</h1><p>' +
      (isOwner ? 'Profil bengkel, login Gmail OAuth, tarif jasa & komisi, akun pengguna, migrasi database, & audit log.' : 'Kelola dan edit akun pengguna (Admin & Mekanik) serta tautkan email Gmail untuk login.') +
      '</p></div></div>' +
      '<div class="tabs">' + tabsHtml + '</div><div id="pgBody"></div>';
    var box = ctx.el.querySelector('#pgBody');

    function show(tab) {
      ctx.el.querySelectorAll('[data-pt]').forEach(function (x) {
        x.classList.toggle('active', x.getAttribute('data-pt') === tab);
      });
      if (tab === 'profil') {
        w.Q('pengaturan.get', {}, { paksa: true }).then(function (c) {
          box.innerHTML = '<div class="card" style="display:grid;gap:12px;max-width:720px;">' +
            '<div class="grid-2"><div class="field"><label>Nama Bengkel</label><input class="input" id="cfNm" value="' + esc(c.NAMA_BENGKEL) + '"></div><div class="field"><label>No. WA Resmi</label><input class="input" id="cfWa" value="' + esc(c.NO_WA_BENGKEL) + '"></div></div>' +
            '<div class="field"><label>Alamat</label><input class="input" id="cfAl" value="' + esc(c.ALAMAT_BENGKEL) + '"></div>' +
            '<div class="grid-2"><div class="field"><label>Jam Operasional</label><input class="input" id="cfJm" value="' + esc(c.JAM_OPERASIONAL) + '"></div><div class="field"><label>Slot Booking (pisah koma)</label><input class="input" id="cfSl" value="' + esc(c.BOOKING_SLOTS) + '"></div></div>' +
            '<div class="grid-3"><div class="field"><label>Kuota/Slot</label><input class="input" type="number" id="cfKu" value="' + esc(c.BOOKING_KUOTA_SLOT) + '"></div><div class="field"><label>Interval Servis (Bulan)</label><input class="input" type="number" id="cfIb" value="' + esc(c.INTERVAL_SERVIS_BULAN) + '"></div><div class="field"><label>Interval Servis (KM)</label><input class="input" type="number" id="cfIk" value="' + esc(c.INTERVAL_SERVIS_KM) + '"></div></div>' +
            '<div class="field"><label>Footer Nota / Struk</label><input class="input" id="cfFt" value="' + esc(c.FOOTER_NOTA) + '"></div>' +
            '<button class="btn primary" id="cfSv">Simpan Profil</button></div>';
          box.querySelector('#cfSv').onclick = function () {
            w.T('pengaturan.save', {
              NAMA_BENGKEL: box.querySelector('#cfNm').value, NO_WA_BENGKEL: box.querySelector('#cfWa').value,
              ALAMAT_BENGKEL: box.querySelector('#cfAl').value, JAM_OPERASIONAL: box.querySelector('#cfJm').value,
              BOOKING_SLOTS: box.querySelector('#cfSl').value, BOOKING_KUOTA_SLOT: box.querySelector('#cfKu').value,
              INTERVAL_SERVIS_BULAN: box.querySelector('#cfIb').value, INTERVAL_SERVIS_KM: box.querySelector('#cfIk').value,
              FOOTER_NOTA: box.querySelector('#cfFt').value
            }).then(function () { toast('Pengaturan bengkel disimpan'); });
          };
        });
      } else if (tab === 'gmail') {
        w.Q('auth.config', {}, { paksa: true }).then(function (cfg) {
          var origin = window.location.origin;
          box.innerHTML = '<div class="card" style="display:grid;gap:14px;max-width:720px;">' +
            '<h3>Pengaturan Login Gmail (Google Identity Services)</h3>' +
            '<p class="muted" style="margin:0;font-size:13.5px;">Izinkan Owner, Admin/Kasir, dan Mekanik masuk ke dashboard menggunakan akun Gmail masing-masing yang sudah didaftarkan di tab <b>Akun Pengguna</b>.</p>' +
            '<div class="field"><label>Authorized JavaScript Origin (tambahkan di Google Cloud Console)</label>' +
            '  <div class="row"><input class="input" readonly value="' + esc(origin) + '" style="flex:1;"><button type="button" class="btn sm navy" id="gmCopyOrg">Salin Origin</button></div></div>' +
            '<div class="field"><label>Google OAuth Client ID (disimpan di Script Properties)</label>' +
            '  <input class="input" id="gmCid" value="' + esc((cfg && cfg.googleClientId) || '') + '" placeholder="1234567890-abc...apps.googleusercontent.com" spellcheck="false"></div>' +
            '<div class="alert-strip info"><span>Status: ' + ((cfg && cfg.googleClientId) ? 'AKTIF — tombol Masuk dengan Gmail tampil di halaman login.' : 'Belum aktif — isi Client ID untuk menampilkan tombol Masuk dengan Gmail.') + '</span></div>' +
            '<div class="row">' +
            '  <button class="btn primary pill" id="gmSave">Simpan Client ID</button>' +
            ((cfg && cfg.googleClientId) ? '  <button class="btn danger sm" id="gmDel">Nonaktifkan Gmail</button>' : '') +
            '</div></div>';
          box.querySelector('#gmCopyOrg').onclick = function () {
            if (navigator.clipboard) navigator.clipboard.writeText(origin).then(function () { toast('Origin disalin: ' + origin, 'ok'); });
          };
          box.querySelector('#gmSave').onclick = function () {
            var cid = box.querySelector('#gmCid').value.trim();
            w.T('auth.saveGoogleClientId', { clientId: cid }).then(function () {
              toast('GOOGLE_CLIENT_ID berhasil disimpan!', 'ok');
              show('gmail');
            }).catch(function (e) { toast(e.message, 'err'); });
          };
          var btnDel = box.querySelector('#gmDel');
          if (btnDel) btnDel.onclick = function () {
            if (!confirm('Nonaktifkan login Gmail?')) return;
            w.T('auth.saveGoogleClientId', { clientId: '__HAPUS__' }).then(function () {
              toast('Login Gmail dinonaktifkan.', 'warn');
              show('gmail');
            });
          };
        });
      } else if (tab === 'jasa') {
        w.Q('jasa.list', {}, { paksa: true }).then(function (r) {
          box.innerHTML = '<div class="card"><div class="card-h"><h3>Master Jasa & Komisi Mekanik</h3><button class="btn sm primary" id="jsAdd">+ Tambah Jasa</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama Jasa</th><th>Kategori</th><th class="text-right">Tarif</th><th class="text-right">Komisi %</th></tr></thead><tbody>' +
            (r.rows || []).map(function (j) { return '<tr><td><b>' + esc(j.nama_jasa) + '</b></td><td>' + esc(j.kategori) + '</td><td class="text-right tabular">' + rp(j.harga_jasa) + '</td><td class="text-right tabular">' + j.komisi_persen + '%</td></tr>'; }).join('') + '</tbody></table></div></div>';
          box.querySelector('#jsAdd').onclick = function () {
            var nm = prompt('Nama Jasa:'); if (!nm) return;
            var hr = prompt('Harga Jasa (Rp):', '150000'); var km = prompt('Persen Komisi Mekanik (%):', '15');
            w.T('jasa.save', { nama_jasa: nm, harga_jasa: Number(hr) || 0, komisi_persen: Number(km) || 0 }).then(function () { toast('Jasa ditambahkan'); show('jasa'); });
          };
        });
      } else if (tab === 'users') {
        w.Q('users.list', {}, { paksa: true }).then(function (r) {
          var users = (r && r.rows) || [];
          box.innerHTML = '<div class="card"><div class="card-h"><div><h3>Manajemen Akun Pengguna</h3><small class="muted">Isi kolom Email Gmail agar pengguna dapat masuk menggunakan akun Gmail.</small></div><button class="btn sm primary pill" id="usAdd">' + w.ikon('plus', 15) + ' Tambah Akun</button></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Username</th><th>Nama</th><th>Email Gmail</th><th>No. WA</th><th>Peran</th><th class="text-right">Gaji Pokok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            users.map(function (u) {
              var canEdit = isOwner || u.role !== 'Owner';
              return '<tr><td><b>' + esc(u.username) + '</b></td><td>' + esc(u.nama) + '</td>' +
                '<td>' + (u.email ? esc(u.email) : '<span class="muted">-</span>') + '</td>' +
                '<td class="tabular">' + esc(u.no_wa || '-') + '</td>' +
                '<td><span class="badge no-dot ' + (u.role === 'Owner' ? 'st-dibayar' : u.role === 'Admin' ? 'st-dikerjakan' : 'st-menunggu') + '">' + esc(u.role) + '</span></td>' +
                '<td class="text-right tabular">' + rp(u.gaji_pokok) + '</td>' +
                '<td><span class="badge ' + (u.aktif ? 'st-selesai' : 'st-merah') + '">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></td>' +
                '<td>' + (canEdit ? '<button class="btn sm" data-edit-user="' + esc(u.id_user) + '">' + w.ikon('edit', 14) + ' Edit</button>' : '<span class="muted" style="font-size:12px;">Terkunci</span>') + '</td></tr>';
            }).join('') + '</tbody></table></div></div>';
          box.querySelector('#usAdd').onclick = function () {
            openUserModal(null, isOwner, function () { show('users'); });
          };
          box.querySelectorAll('[data-edit-user]').forEach(function (btn) {
            btn.onclick = function () {
              var target = users.find(function (x) { return x.id_user === btn.getAttribute('data-edit-user'); });
              if (target) openUserModal(target, isOwner, function () { show('users'); });
            };
          });
        });
      } else if (tab === 'migrasi') {
        box.innerHTML = '<div class="card" style="display:grid;gap:12px;max-width:720px;">' +
          '<h3>Migrasi & Delta-Sync Database (App Lama Tidak Disentuh)</h3>' +
          '<p class="muted" style="margin:0;font-size:13.5px;">Impor data berbasis nama header secara aman & idempoten. Selalu jalankan <b>Pindai (Dry-Run)</b> terlebih dahulu sebelum eksekusi nyata.</p>' +
          '<div class="field"><label>URL atau ID Spreadsheet Sumber (Lama)</label><input class="input" id="mgSrc" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
          '<div class="row"><button class="btn navy" id="mgDry">🔍 Pindai (Dry-Run)</button><button class="btn primary" id="mgRun">🚀 Jalankan Migrasi / Delta-Sync</button></div>' +
          '<div id="mgOut"></div></div>';
        function execMig(dry) {
          var src = box.querySelector('#mgSrc').value.trim();
          if (!src) { toast('Masukkan URL/ID Spreadsheet sumber.', 'warn'); return; }
          if (!dry && !confirm('Jalankan migrasi data nyata dari spreadsheet tersebut?')) return;
          w.T('migrasi.jalankan', { sourceId: src, dryRun: dry }).then(function (r) {
            box.querySelector('#mgOut').innerHTML = '<div class="alert-strip info" style="margin-bottom:8px;"><span>' + (r.dryRun ? 'SIMULASI (Dry-Run)' : 'SELESAI') + ' — Sumber: ' + esc(r.sumber) + '</span></div>' +
              '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Sheet</th><th>Sumber</th><th>Tambah</th><th>Perbarui</th><th>Lewati</th></tr></thead><tbody>' +
              (r.hasil || []).map(function (h) { return '<tr><td><b>' + esc(h.target) + '</b></td><td>' + h.sumber + '</td><td>' + h.inserted + '</td><td>' + h.updated + '</td><td>' + h.skipped + '</td></tr>'; }).join('') + '</tbody></table></div>';
          }).catch(function (e) { toast(e.message, 'err'); });
        }
        box.querySelector('#mgDry').onclick = function () { execMig(true); };
        box.querySelector('#mgRun').onclick = function () { execMig(false); };
      } else if (tab === 'audit') {
        w.Q('audit.list', {}, { paksa: true }).then(function (r) {
          box.innerHTML = '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>User</th><th>Aksi</th><th>Target</th><th>Ringkasan</th></tr></thead><tbody>' +
            (r.rows || []).map(function (a) { return '<tr><td class="tabular">' + esc(a.waktu) + '</td><td>' + esc(a.id_user) + '</td><td>' + esc(a.aksi) + '</td><td>' + esc(a.target_id) + '</td><td>' + esc(a.ringkasan) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
        });
      }
    }

    ctx.el.querySelectorAll('[data-pt]').forEach(function (b) {
      b.onclick = function () { show(b.getAttribute('data-pt')); };
    });
    show(defaultTab);
  }

  w.ViewsBengkel = {
    renderDashboard: renderDashboard, renderBookingAdmin: renderBookingAdmin, renderSpk: renderSpk,
    renderMekanik: renderMekanik, renderPelanggan: renderPelanggan, renderSparepart: renderSparepart,
    renderKasir: renderKasir, renderReminder: renderReminder, renderKeuangan: renderKeuangan,
    renderGaji: renderGaji, renderStrukAdmin: renderStrukAdmin, renderPengaturan: renderPengaturan
  };
})(window);
