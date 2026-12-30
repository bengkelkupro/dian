/**
 * views-notif-crm.js — Modul Lengkap WhatsApp & Notifikasi (Fonnte + Email) + CRM Kontak
 * Mematuhi gas-notifikasi-wa-crm (3 tab WA + CRM dengan KPI, segmen, duplikat, merge, import CSV, timeline)
 */
(function (w) {
  'use strict';
  var esc = function (s) { return w.StrukEngine.esc(s); };
  var toast = function (m, t) { if (w.App && w.App.toast) w.App.toast(m, t || 'ok'); };

  /* ================= MENU WHATSAPP & NOTIFIKASI (3 TAB) ================= */
  function renderNotif(ctx, tabInit) {
    var tab = tabInit || 'blast';
    var state = { audience: [], selected: {}, blastTimer: null, blastAuto: false };
    ctx.el.innerHTML =
      '<div class="page-head"><div><h1>WhatsApp & Notifikasi</h1><p>Blast massal aman per batch 10/20/50, deteksi nomor WA Fonnte, antrean, & matriks event otomatis.</p></div></div>' +
      '<div class="tabs">' +
      '  <button class="tab-btn ' + (tab === 'blast' ? 'active' : '') + '" data-tab="blast">📣 Blast WhatsApp</button>' +
      '  <button class="tab-btn ' + (tab === 'antrean' ? 'active' : '') + '" data-tab="antrean">📬 Antrean & Riwayat</button>' +
      (w.Sesi.me && w.Sesi.me.role === 'Owner' ? '  <button class="tab-btn ' + (tab === 'config' ? 'active' : '') + '" data-tab="config">⚙️ Konfigurasi & Matriks</button>' : '') +
      '</div><div id="ntBody"></div>';

    var body = ctx.el.querySelector('#ntBody');
    ctx.el.querySelectorAll('.tab-btn').forEach(function (b) {
      b.onclick = function () {
        if (state.blastTimer) { clearInterval(state.blastTimer); state.blastTimer = null; }
        tab = b.getAttribute('data-tab');
        ctx.el.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        draw();
      };
    });

    function draw() {
      if (tab === 'blast') drawBlast();
      else if (tab === 'antrean') drawQueue();
      else drawConfig();
    }

    function drawBlast() {
      var batch = 20;
      body.innerHTML =
        '<div class="grid-2" style="align-items:start;">' +
        '  <div class="card" style="display:grid;gap:12px;">' +
        '    <h3>1. Pilih Sasaran Penerima</h3>' +
        '    <div class="grid-2">' +
        '      <div class="field"><label>Sumber Data</label><select class="select" id="blSrc"><option value="crm">CRM Kontak</option><option value="manual">Input Manual</option></select></div>' +
        '      <div class="field" id="blSegWrap"><label>Segmen</label><select class="select" id="blSeg"><option value="">Semua Segmen</option><option>Pelanggan</option><option>Staf</option><option>Prospek</option></select></div>' +
        '    </div>' +
        '    <div class="field" id="blManWrap" style="display:none;"><label>Daftar Manual (0812xxx|Nama per baris)</label><textarea class="textarea" id="blMan" placeholder="081234567890|Budi&#10;081398765432|Sinta"></textarea></div>' +
        '    <div class="row">' +
        '      <button class="btn navy sm" id="blLoad">' + w.ikon('users', 15) + ' Muat Penerima</button>' +
        '      <button class="btn sm" id="blValidate">' + w.ikon('check', 15) + ' Deteksi Nomor WA</button>' +
        '    </div>' +
        '    <div id="blRingkas" class="muted" style="font-size:12.5px;"></div>' +
        '    <label class="switch"><input type="checkbox" id="blOnlyWA"><span class="slider"></span>Hanya kirim ke nomor terdeteksi WhatsApp</label>' +
        '    <div class="tbl-wrap" style="max-height:280px;overflow-y:auto;"><table class="tbl"><thead><tr><th></th><th>Nama</th><th>Nomor WA</th><th>Status</th></tr></thead><tbody id="blRows"><tr><td colspan="4" class="muted">Klik "Muat Penerima".</td></tr></tbody></table></div>' +
        '  </div>' +
        '  <div class="card" style="display:grid;gap:12px;">' +
        '    <h3>2. Tulis Pesan & Pratinjau</h3>' +
        '    <div class="field"><label>Judul Internal Blast</label><input class="input" id="blJudul" placeholder="Promo Servis Akhir Tahun"></div>' +
        '    <div><small class="muted">Sisip variabel: </small>' +
        '      <span class="sk-tag-chip" data-var="{nama}">{nama}</span><span class="sk-tag-chip" data-var="{institusi}">{institusi}</span><span class="sk-tag-chip" data-var="{link}">{link}</span></div>' +
        '    <textarea class="textarea" id="blPesan" style="min-height:110px;" placeholder="Halo {nama}, yuk servis berkala di {institusi}! Booking: {link}">Halo {nama},\nKami mengundang Anda untuk servis berkala di {institusi}. Booking online tanpa antre di {link}.\n\nBalas STOP untuk berhenti menerima promo.</textarea>' +
        '    <div class="wa-preview" id="blPrev"></div>' +
        '    <h3>3. Ukuran Batch & Jeda Anti-Banned</h3>' +
        '    <div class="row" style="justify-content:space-between;">' +
        '      <div class="seg-batch"><button type="button" data-b="10">10</button><button type="button" data-b="20" class="active">20</button><button type="button" data-b="50">50</button></div>' +
        '      <div class="field" style="width:120px;"><label>Jeda (detik)</label><input class="input" id="blJeda" value="3-8"></div>' +
        '    </div>' +
        '    <button class="btn primary lg pill block" id="blStart">' + w.ikon('send', 16) + ' Mulai Blast</button>' +
        '  </div>' +
        '</div>' +
        '<div class="card" style="margin-top:16px;"><div class="card-h"><h3>Riwayat & Progres Blast</h3><button class="btn sm" id="blRefList">Segarkan</button></div><div id="blListBox">Memuat...</div></div>';

      body.querySelector('#blSrc').onchange = function (e) {
        var man = e.target.value === 'manual';
        body.querySelector('#blManWrap').style.display = man ? '' : 'none';
        body.querySelector('#blSegWrap').style.display = man ? 'none' : '';
      };
      body.querySelectorAll('[data-b]').forEach(function (b) {
        b.onclick = function () { batch = Number(b.getAttribute('data-b')); body.querySelectorAll('[data-b]').forEach(function (x) { x.classList.toggle('active', x === b); }); };
      });
      body.querySelectorAll('[data-var]').forEach(function (c) {
        c.onclick = function () { var ta = body.querySelector('#blPesan'); ta.value += ' ' + c.getAttribute('data-var'); updPrev(); };
      });
      function updPrev() {
        var sample = state.audience[0] || { nama: 'Bapak Hendra' };
        var txt = body.querySelector('#blPesan').value
          .replace(/\{nama\}/g, sample.nama)
          .replace(/\{institusi\}/g, (w.App && w.App.branding && w.App.branding.NAMA_BENGKEL) || 'BengkelKu Pro')
          .replace(/\{link\}/g, window.location.origin);
        body.querySelector('#blPrev').textContent = txt;
      }
      body.querySelector('#blPesan').oninput = updPrev; updPrev();

      function renderAud() {
        var tb = body.querySelector('#blRows');
        tb.innerHTML = state.audience.map(function (r, idx) {
          var badge = r.statusWA === 'Terdaftar' ? '<span class="wa-badge ya">✓ WA</span>'
            : r.statusWA === 'Tidak Terdaftar' ? '<span class="wa-badge tidak">✕</span>'
            : '<span class="wa-badge belum">?</span>';
          var dim = (!r.valid || r.ganda || r.optOut) ? 'opacity:0.45;' : '';
          var chk = (r.valid && !r.ganda && !r.optOut) ? ' checked' : '';
          return '<tr style="' + dim + '"><td><input type="checkbox" data-idx="' + idx + '"' + chk + '></td><td>' + esc(r.nama) + (r.optOut ? ' <span class="badge st-merah no-dot">Opt-out</span>' : '') + '</td><td class="tabular">' + esc(r.hp) + '</td><td>' + badge + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="muted">Tidak ada penerima cocok.</td></tr>';
      }

      body.querySelector('#blLoad').onclick = function () {
        var ids = (w.App && w.App._blastIds) || null;
        if (ids) delete w.App._blastIds;
        w.T('wa.audience', {
          sumber: body.querySelector('#blSrc').value,
          segmen: body.querySelector('#blSeg').value,
          manualText: body.querySelector('#blMan').value,
          ids: ids
        }).then(function (r) {
          state.audience = r.rows || [];
          var rg = r.ringkas || {};
          body.querySelector('#blRingkas').textContent = 'Total: ' + rg.total + ' · Valid: ' + rg.valid + ' · Tidak valid: ' + rg.tidakValid + ' · Ganda: ' + rg.ganda + ' · Opt-out: ' + rg.optOut + ' · WA Terdaftar: ' + rg.terdaftarWA;
          renderAud(); updPrev();
        }).catch(function (e) { toast(e.message, 'err'); });
      };

      body.querySelector('#blValidate').onclick = function () {
        var nums = state.audience.filter(function (x) { return x.valid && !x.statusWA; }).slice(0, 50).map(function (x) { return x.hp; });
        if (!nums.length) { toast('Tidak ada nomor baru yang perlu dicek.', 'warn'); return; }
        w.T('wa.validate', { nomor: nums }).then(function (r) {
          if (!r.ok) { toast(r.pesan || 'Deteksi WA gagal.', 'warn'); return; }
          state.audience.forEach(function (x) { if (r.hasil[x.hp]) x.statusWA = r.hasil[x.hp]; });
          renderAud();
          toast('Dicek ' + r.dicek + ' nomor (' + r.terdaftar + ' terdaftar WA).', 'ok');
        }).catch(function (e) { toast(e.message, 'err'); });
      };

      body.querySelector('#blStart').onclick = function () {
        var chosen = [];
        body.querySelectorAll('#blRows input[type=checkbox]:checked').forEach(function (cb) {
          var row = state.audience[Number(cb.getAttribute('data-idx'))];
          if (row) chosen.push(row);
        });
        w.T('wa.blastCreate', {
          judul: body.querySelector('#blJudul').value.trim() || 'Blast WA',
          pesan: body.querySelector('#blPesan').value,
          ukuranBatch: batch,
          jeda: body.querySelector('#blJeda').value,
          sasaran: body.querySelector('#blSrc').value === 'manual' ? 'Manual' : (body.querySelector('#blSeg').value || 'Semua CRM'),
          hanyaTerdaftarWA: body.querySelector('#blOnlyWA').checked,
          penerima: chosen
        }).then(function (r) {
          toast('Blast ' + r.BlastID + ' dibuat (' + r.total + ' nomor, batch ' + r.ukuranBatch + ').', 'ok');
          loadBlastList();
        }).catch(function (e) { toast(e.message, 'err'); });
      };

      function loadBlastList() {
        w.Q('wa.blastList', {}, { paksa: true }).then(function (r) {
          var rows = r.rows || [];
          var box = body.querySelector('#blListBox');
          if (!box) return;
          box.innerHTML = rows.length ? rows.map(function (b) {
            return '<div style="border-bottom:1px solid var(--border);padding:12px 0;display:grid;gap:8px;">' +
              '<div class="row" style="justify-content:space-between;"><div><b>' + esc(b.Judul) + '</b> <small class="muted">(' + esc(b.BlastID) + ' · batch ' + b.UkuranBatch + ' · jeda ' + b.JedaDetik + 's)</small></div>' +
              '<span class="badge ' + (b.Status === 'Selesai' ? 'st-selesai' : b.Status === 'Berjalan' ? 'st-dikerjakan' : 'st-antre') + '">' + esc(b.Status) + '</span></div>' +
              '<div class="wa-bar"><i style="width:' + b.persen + '%;"></i></div>' +
              '<div class="row" style="justify-content:space-between;font-size:12.5px;">' +
              '  <span class="muted">Terkirim: <b>' + b.Terkirim + '</b> · Gagal: <b>' + b.Gagal + '</b> · Sisa: <b>' + b.sisa + '</b> / ' + b.Total + '</span>' +
              (b.Status === 'Berjalan' ? '<div class="row"><button class="btn sm primary" data-run="' + b.BlastID + '">▶ Kirim Batch Berikutnya</button><button class="btn sm danger" data-stop="' + b.BlastID + '">⏹ Hentikan</button></div>' : '') +
              '</div></div>';
          }).join('') : '<div class="empty"><small>Belum ada riwayat blast WA.</small></div>';
          box.querySelectorAll('[data-run]').forEach(function (btn) {
            btn.onclick = function () {
              w.T('wa.blastProcess', { blastId: btn.getAttribute('data-run') }).then(function (rs) {
                toast('Batch diproses: ' + (rs.terkirim || 0) + ' terkirim, ' + (rs.gagal || 0) + ' gagal.', 'ok');
                loadBlastList();
              }).catch(function (e) { toast(e.message, 'err'); });
            };
          });
          box.querySelectorAll('[data-stop]').forEach(function (btn) {
            btn.onclick = function () {
              w.T('wa.blastStop', { blastId: btn.getAttribute('data-stop') }).then(function () {
                toast('Blast dihentikan.', 'warn'); loadBlastList();
              }).catch(function (e) { toast(e.message, 'err'); });
            };
          });
        });
      }
      body.querySelector('#blRefList').onclick = loadBlastList;
      loadBlastList();
      if (w.App && w.App._blastIds) body.querySelector('#blLoad').click();
    }

    function drawQueue() {
      body.innerHTML = '<div id="qKpi" class="grid-4" style="margin-bottom:14px;"></div>' +
        '<div class="card"><div class="toolbar">' +
        '  <div class="row"><select class="select" id="qSt" style="width:auto;"><option value="">Semua Status</option><option>Antri</option><option>Terkirim</option><option>Gagal</option><option>Batal</option></select>' +
        '  <select class="select" id="qKn" style="width:auto;"><option value="">Semua Kanal</option><option>WA</option><option>EMAIL</option></select></div>' +
        '  <div class="row"><button class="btn sm primary" id="qNow">Proses Sekarang</button>' +
        (w.Sesi.me && w.Sesi.me.role === 'Owner' ? '<button class="btn sm" id="qRetry">Ulangi yang Gagal</button>' : '') + '</div>' +
        '</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Event</th><th>Pesan</th><th>Status</th></tr></thead><tbody id="qBody"></tbody></table></div></div>';

      function loadQ() {
        w.Q('notif.queue', { status: body.querySelector('#qSt').value, kanal: body.querySelector('#qKn').value }, { paksa: true }).then(function (r) {
          var rg = r.ringkas || {};
          body.querySelector('#qKpi').innerHTML =
            '<div class="kpi-card"><span class="kpi-label">Menunggu</span><span class="kpi-val">' + (rg.antri || 0) + '</span></div>' +
            '<div class="kpi-card"><span class="kpi-label">Terkirim</span><span class="kpi-val" style="color:var(--ok);">' + (rg.terkirim || 0) + '</span></div>' +
            '<div class="kpi-card"><span class="kpi-label">Gagal</span><span class="kpi-val" style="color:var(--bad);">' + (rg.gagal || 0) + '</span></div>' +
            '<div class="kpi-card"><span class="kpi-label">Dibatalkan</span><span class="kpi-val">' + (rg.batal || 0) + '</span></div>';
          body.querySelector('#qBody').innerHTML = (r.rows || []).map(function (a) {
            return '<tr><td class="tabular" style="white-space:nowrap;">' + esc(String(a.DibuatPada).slice(5, 16)) + '</td>' +
              '<td><span class="badge no-dot ' + (a.Kanal === 'WA' ? 'st-selesai' : 'st-dikerjakan') + '">' + esc(a.Kanal) + '</span></td>' +
              '<td class="tabular">' + esc(a.Tujuan) + '</td><td>' + esc(a.Event) + '</td>' +
              '<td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(a.Pesan) + '</td>' +
              '<td><span class="badge ' + (a.Status === 'Terkirim' ? 'st-selesai' : a.Status === 'Gagal' ? 'st-merah' : 'st-menunggu') + '">' + esc(a.Status) + '</span></td></tr>';
          }).join('') || '<tr><td colspan="6" class="muted">Antrean kosong.</td></tr>';
        });
      }
      body.querySelector('#qSt').onchange = loadQ;
      body.querySelector('#qKn').onchange = loadQ;
      body.querySelector('#qNow').onclick = function () { w.T('notif.processNow', {}).then(function (r) { toast('Terkirim: ' + (r.terkirim || 0), 'ok'); loadQ(); }).catch(function (e) { toast(e.message, 'err'); }); };
      var rt = body.querySelector('#qRetry');
      if (rt) rt.onclick = function () { w.T('notif.retry', {}).then(function (r) { toast(r.diulangi + ' pesan gagal diantrekan ulang.', 'ok'); loadQ(); }); };
      loadQ();
    }

    function drawConfig() {
      body.innerHTML = '<div class="skel" style="height:240px;"></div>';
      w.Q('notif.config', {}, { paksa: true }).then(function (c) {
        var rowsMat = Object.keys(c.matriks || {}).map(function (k) {
          var m = c.matriks[k];
          return '<tr><td><b>' + esc(m.label) + '</b><br><small class="muted">' + esc(k) + '</small></td>' +
            '<td><label class="switch"><input type="checkbox" data-ev="' + k + '" data-ch="wa"' + (m.wa ? ' checked' : '') + '><span class="slider"></span></label></td>' +
            '<td><label class="switch"><input type="checkbox" data-ev="' + k + '" data-ch="email"' + (m.email ? ' checked' : '') + '><span class="slider"></span></label></td>' +
            '<td><textarea class="textarea" style="min-height:56px;font-size:12px;" data-tpl="' + k + '">' + esc(m.pesan) + '</textarea></td></tr>';
        }).join('');

        body.innerHTML =
          '<div class="grid-2" style="margin-bottom:16px;">' +
          '  <div class="card" style="display:grid;gap:12px;">' +
          '    <div class="row" style="justify-content:space-between;"><h3>WhatsApp Gateway (Fonnte)</h3>' +
          '    <label class="switch"><input type="checkbox" id="cfWaOn"' + (c.waAktif ? ' checked' : '') + '><span class="slider"></span>' + (c.waAktif ? 'AKTIF' : 'NONAKTIF') + '</label></div>' +
          '    <div class="field"><label>Token Fonnte (tersimpan aman di Script Properties)</label><input class="input" type="password" id="cfTok" placeholder="' + (c.tokenAda ? 'Tersimpan: ' + esc(c.tokenMask) + ' (kosongkan jika tetap)' : 'Tempel Token Fonnte') + '"></div>' +
          '    <div class="grid-2">' +
          '      <div class="field"><label>Batch Default</label><select class="select" id="cfBatch"><option value="10"' + (c.batchDefault === 10 ? ' selected' : '') + '>10</option><option value="20"' + (c.batchDefault === 20 ? ' selected' : '') + '>20</option><option value="50"' + (c.batchDefault === 50 ? ' selected' : '') + '>50</option></select></div>' +
          '      <div class="field"><label>Jeda Detik</label><input class="input" id="cfJeda" value="' + esc(c.jeda) + '"></div>' +
          '    </div>' +
          '    <label class="switch"><input type="checkbox" id="cfAutoDet"' + (c.deteksiOtomatis ? ' checked' : '') + '><span class="slider"></span>Deteksi otomatis nomor WA kontak baru</label>' +
          '    <div class="row"><button class="btn sm navy" id="cfDev">📡 Cek Perangkat</button><button class="btn sm" id="cfTestWa">Kirim Tes WA</button></div>' +
          '    <div id="cfDevInfo" class="muted" style="font-size:12.5px;"></div>' +
          '  </div>' +
          '  <div class="card" style="display:grid;gap:12px;">' +
          '    <div class="row" style="justify-content:space-between;"><h3>Email Notifikasi</h3>' +
          '    <label class="switch"><input type="checkbox" id="cfEmOn"' + (c.emailAktif ? ' checked' : '') + '><span class="slider"></span>' + (c.emailAktif ? 'AKTIF' : 'NONAKTIF') + '</label></div>' +
          '    <div class="spec-strip" style="grid-template-columns:repeat(2,1fr);"><div class="spec-tile"><small>Sisa Kuota Hari Ini</small><b>' + (c.sisaKuotaEmail || 0) + '</b></div><div class="spec-tile"><small>Trigger Otomatis</small><b>' + (c.triggerAktif ? 'Aktif (1 mnt)' : 'Belum Aktif') + '</b></div></div>' +
          '    <div class="field"><label>Nama Pengirim Email</label><input class="input" id="cfEmName" value="' + esc(c.namaPengirim) + '"></div>' +
          '    <div class="field"><label>URL Frontend (untuk {link} & QR verifikasi)</label><input class="input" id="cfAppUrl" value="' + esc(c.appUrl) + '" placeholder="https://username.github.io/bengkelku-pro/"></div>' +
          '    <div class="row"><button class="btn sm" id="cfTestEm">Kirim Tes Email</button></div>' +
          '  </div>' +
          '</div>' +
          '<div class="card" style="display:grid;gap:12px;">' +
          '  <div class="card-h"><h3>Matriks Event Notifikasi Otomatis</h3><button class="btn primary" id="cfSave">💾 Simpan Konfigurasi</button></div>' +
          '  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kejadian (Event)</th><th>WA</th><th>Email</th><th>Template Pesan</th></tr></thead><tbody>' + rowsMat + '</tbody></table></div>' +
          '</div>';

        body.querySelector('#cfDev').onclick = function () {
          w.T('wa.device', {}).then(function (r) {
            body.querySelector('#cfDevInfo').textContent = r.device_status ? ('Device: ' + r.device + ' · Status: ' + r.device_status + ' · Kuota: ' + (r.quota || '-')) : ('Info: ' + (r.reason || 'Tidak terhubung'));
          }).catch(function (e) { toast(e.message, 'err'); });
        };
        body.querySelector('#cfTestWa').onclick = function () {
          var no = prompt('Masukkan nomor WA tujuan tes (08...):');
          if (!no) return;
          w.T('wa.test', { nomor: no }).then(function (r) { toast(r.status ? 'Tes WA terkirim!' : ('Gagal: ' + r.reason), r.status ? 'ok' : 'err'); });
        };
        body.querySelector('#cfTestEm').onclick = function () {
          var em = prompt('Masukkan alamat email tujuan tes:');
          if (!em) return;
          w.T('email.test', { email: em }).then(function () { toast('Tes Email terkirim!', 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
        };
        body.querySelector('#cfSave').onclick = function () {
          var matriks = {};
          Object.keys(c.matriks || {}).forEach(function (k) {
            matriks[k] = {
              wa: body.querySelector('[data-ev="' + k + '"][data-ch="wa"]').checked,
              email: body.querySelector('[data-ev="' + k + '"][data-ch="email"]').checked,
              pesan: body.querySelector('[data-tpl="' + k + '"]').value
            };
          });
          w.T('notif.configSave', {
            waAktif: body.querySelector('#cfWaOn').checked,
            emailAktif: body.querySelector('#cfEmOn').checked,
            token: body.querySelector('#cfTok').value.trim(),
            batchDefault: Number(body.querySelector('#cfBatch').value),
            jeda: body.querySelector('#cfJeda').value.trim(),
            deteksiOtomatis: body.querySelector('#cfAutoDet').checked,
            namaPengirim: body.querySelector('#cfEmName').value.trim(),
            appUrl: body.querySelector('#cfAppUrl').value.trim(),
            matriks: matriks
          }).then(function () { toast('Konfigurasi notifikasi tersimpan!', 'ok'); drawConfig(); }).catch(function (e) { toast(e.message, 'err'); });
        };
      });
    }
    draw();
  }

  /* ================= MENU CRM KONTAK ================= */
  function renderCrm(ctx) {
    var filter = { cari: '', segmen: '', statusWA: '', optOut: '', duplikat: false, halaman: 1 };
    var checked = {};
    ctx.el.innerHTML =
      '<div class="page-head"><div><h1>CRM Kontak</h1><p>Pusat database kontak Nama · Email · WhatsApp terpadu dari pelanggan, staf, & impor CSV.</p></div>' +
      '<div class="row"><button class="btn sm" id="crmSync">' + w.ikon('refresh', 15) + ' Sinkron Sekarang</button>' +
      '<button class="btn sm" id="crmDup">⧉ Periksa Duplikat</button>' +
      '<button class="btn sm primary" id="crmImp">⬆ Import CSV</button></div></div>' +
      '<div id="crmKpi" class="grid-kpi" style="grid-template-columns:repeat(6,minmax(0,1fr));"></div>' +
      '<div class="card">' +
      '  <div class="toolbar">' +
      '    <div class="row"><input class="input" id="crmCari" placeholder="Cari nama, email, nomor WA, tag..." style="width:260px;">' +
      '    <select class="select" id="crmSeg" style="width:auto;"><option value="">Semua Segmen</option><option>Pelanggan</option><option>Staf</option><option>Prospek</option></select>' +
      '    <select class="select" id="crmWA" style="width:auto;"><option value="">Semua Status WA</option><option value="Terdaftar">Terdaftar WA</option><option value="Tidak Terdaftar">Tidak Terdaftar</option><option value="BELUM">Belum Dicek</option></select></div>' +
      '    <div class="row" id="crmBulkBar" style="display:none;">' +
      '      <button class="btn sm primary" id="blkBlast">📣 Blast ke Terpilih</button>' +
      '      <button class="btn sm" id="blkTag">🏷 Beri Tag</button>' +
      '      <button class="btn sm danger" id="blkOpt">⛔ Opt-out</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Nama & Segmen</th><th>Email</th><th>WhatsApp</th><th>Tag</th><th>Pesan</th><th>Aksi</th></tr></thead><tbody id="crmBody"></tbody></table></div>' +
      '</div>';

    function loadAll() {
      Promise.all([w.Q('crm.stats', {}), w.Q('crm.list', filter, { paksa: true })]).then(function (arr) {
        var st = arr[0] || {};
        var ls = arr[1] || { rows: [] };
        ctx.el.querySelector('#crmKpi').innerHTML =
          '<div class="kpi-card"><span class="kpi-label">Total Kontak</span><span class="kpi-val">' + (st.total || 0) + '</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">WA Terverifikasi</span><span class="kpi-val" style="color:var(--ok);">' + (st.waTerdaftar || 0) + '</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Email Valid</span><span class="kpi-val" style="color:var(--blue);">' + (st.emailValid || 0) + '</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Belum Dicek WA</span><span class="kpi-val">' + (st.waBelumCek || 0) + '</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Opt-out</span><span class="kpi-val" style="color:var(--bad);">' + (st.optOut || 0) + '</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">Duplikat</span><span class="kpi-val" style="color:var(--warn);">' + (st.duplikat || 0) + '</span></div>';

        ctx.el.querySelector('#crmBody').innerHTML = (ls.rows || []).map(function (k) {
          var wb = k.StatusWA === 'Terdaftar' ? '<span class="wa-badge ya">✓ WA</span>' : k.StatusWA === 'Tidak Terdaftar' ? '<span class="wa-badge tidak">✕</span>' : '<span class="wa-badge belum">?</span>';
          return '<tr><td><input type="checkbox" class="crmChk" data-id="' + k.KontakID + '"' + (checked[k.KontakID] ? ' checked' : '') + '></td>' +
            '<td><b>' + esc(k.Nama) + '</b>' + (k.isDuplikat ? ' <span class="badge st-menunggu no-dot">Duplikat</span>' : '') + '<br><small class="muted">' + esc(k.Segmen) + '</small></td>' +
            '<td>' + esc(k.Email || '-') + '</td>' +
            '<td class="tabular">' + esc(k.NoWA || '-') + ' ' + wb + '</td>' +
            '<td>' + esc(k.Tag || '-') + (k.OptOut === 'YA' ? ' <span class="badge st-merah no-dot">Opt-out</span>' : '') + '</td>' +
            '<td class="tabular">' + (k.JumlahPesan || 0) + '</td>' +
            '<td><button class="btn sm" data-detail="' + k.KontakID + '">Detail</button></td></tr>';
        }).join('') || '<tr><td colspan="7" class="muted">Belum ada kontak CRM. Klik "Sinkron Sekarang".</td></tr>';

        ctx.el.querySelectorAll('.crmChk').forEach(function (cb) {
          cb.onchange = function () {
            var id = cb.getAttribute('data-id');
            if (cb.checked) checked[id] = true; else delete checked[id];
            ctx.el.querySelector('#crmBulkBar').style.display = Object.keys(checked).length ? 'flex' : 'none';
          };
        });
        ctx.el.querySelectorAll('[data-detail]').forEach(function (b) {
          b.onclick = function () { openDrawer(b.getAttribute('data-detail')); };
        });
      });
    }

    function openDrawer(id) {
      w.T('crm.detail', { kontakId: id }).then(function (r) {
        var k = r.kontak;
        var back = document.createElement('div');
        back.className = 'drawer-backdrop';
        back.innerHTML = '<div class="drawer-box">' +
          '<div class="modal-head"><h3>' + esc(k.Nama) + '</h3><button class="icon-btn" id="drX">' + w.ikon('x', 18) + '</button></div>' +
          '<div class="spec-strip" style="grid-template-columns:repeat(2,1fr);"><div class="spec-tile"><small>Segmen</small><b>' + esc(k.Segmen) + '</b></div><div class="spec-tile"><small>Total Pesan</small><b>' + (k.JumlahPesan || 0) + '</b></div></div>' +
          '<div class="field"><label>No. WhatsApp</label><input class="input" id="drWa" value="' + esc(k.NoWA) + '"></div>' +
          '<div class="field"><label>Email</label><input class="input" id="drEm" value="' + esc(k.Email) + '"></div>' +
          '<div class="field"><label>Tag (pisah koma)</label><input class="input" id="drTag" value="' + esc(k.Tag) + '"></div>' +
          '<label class="switch"><input type="checkbox" id="drOpt"' + (k.OptOut === 'YA' ? ' checked' : '') + '><span class="slider"></span>Opt-out (jangan kirim blast promo)</label>' +
          '<div class="field"><label>Catatan CRM</label><textarea class="textarea" id="drCat">' + esc(k.Catatan) + '</textarea></div>' +
          '<div class="row"><button class="btn primary" id="drSave">Simpan Kontak</button><button class="btn success" id="drOpenWa">Chat WA</button></div>' +
          '<div style="border-top:1px solid var(--border);padding-top:12px;"><h4>Catat Interaksi Baru</h4><div class="row" style="margin-top:8px;"><input class="input" id="drIntTxt" placeholder="Telepon / follow-up servis..." style="flex:1;"><button class="btn sm navy" id="drIntAdd">Catat</button></div></div>' +
          '<div><h4>Timeline Interaksi & Pesan</h4><div style="display:grid;gap:6px;font-size:12.5px;">' +
          (r.interaksi || []).map(function (it) { return '<div style="padding:8px;background:var(--surface-2);border-radius:8px;"><b>' + esc(it.Kanal) + '</b> · ' + esc(it.Tanggal) + '<br>' + esc(it.Ringkasan) + '</div>'; }).join('') +
          (r.pesan || []).slice(0, 10).map(function (ps) { return '<div style="padding:8px;background:var(--surface-2);border-radius:8px;"><span class="badge no-dot st-dikerjakan">' + esc(ps.Kanal) + '</span> ' + esc(ps.Event) + ' · ' + esc(ps.Status) + '</div>'; }).join('') +
          '</div></div></div>';
        document.getElementById('modalRoot').appendChild(back);
        var close = function () { back.remove(); };
        back.querySelector('#drX').onclick = close;
        back.addEventListener('click', function (e) { if (e.target === back) close(); });
        back.querySelector('#drOpenWa').onclick = function () { w.StrukPrinter.bukaWa(k.NoWA, 'Halo ' + k.Nama + ', '); };
        back.querySelector('#drSave').onclick = function () {
          w.T('crm.save', { kontakId: k.KontakID, noWA: back.querySelector('#drWa').value, email: back.querySelector('#drEm').value, tag: back.querySelector('#drTag').value, optOut: back.querySelector('#drOpt').checked, catatan: back.querySelector('#drCat').value })
            .then(function () { toast('Kontak diperbarui', 'ok'); close(); loadAll(); }).catch(function (e) { toast(e.message, 'err'); });
        };
        back.querySelector('#drIntAdd').onclick = function () {
          var txt = back.querySelector('#drIntTxt').value.trim();
          if (!txt) return;
          w.T('crm.interaksi', { kontakId: k.KontakID, kanal: 'WA Manual', ringkasan: txt }).then(function () { toast('Interaksi tercatat', 'ok'); close(); openDrawer(k.KontakID); });
        };
      });
    }

    ctx.el.querySelector('#crmCari').oninput = w.debounce(function (e) { filter.cari = e.target.value; loadAll(); }, 350);
    ctx.el.querySelector('#crmSeg').onchange = function (e) { filter.segmen = e.target.value; loadAll(); };
    ctx.el.querySelector('#crmWA').onchange = function (e) { filter.statusWA = e.target.value; loadAll(); };
    ctx.el.querySelector('#crmSync').onclick = function () {
      w.T('crm.sync', {}).then(function (r) { toast('Sinkron CRM: +' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui.', 'ok'); loadAll(); }).catch(function (e) { toast(e.message, 'err'); });
    };
    ctx.el.querySelector('#crmDup').onclick = function () { filter.duplikat = !filter.duplikat; toast(filter.duplikat ? 'Menampilkan kontak duplikat' : 'Menampilkan semua kontak', 'info'); loadAll(); };
    ctx.el.querySelector('#crmImp').onclick = function () {
      var raw = prompt('Tempel baris kontak (format: Nama|0812xxx|email|Segmen per baris):');
      if (!raw) return;
      var rows = raw.split(/\n/).map(function (ln) { var p = ln.split('|'); return { nama: p[0], wa: p[1], email: p[2], segmen: p[3] || 'Prospek' }; });
      w.T('crm.import', { rows: rows }).then(function (r) { toast('Impor selesai: +' + r.ditambah + ' kontak (' + r.dilewati + ' dilewati).', 'ok'); loadAll(); });
    };
    ctx.el.querySelector('#blkBlast').onclick = function () {
      w.App._blastIds = Object.keys(checked);
      window.location.hash = '#/notif';
    };
    ctx.el.querySelector('#blkTag').onclick = function () {
      var tag = prompt('Masukkan nama tag:'); if (!tag) return;
      w.T('crm.bulk', { ids: Object.keys(checked), aksi: 'tag', nilai: tag }).then(function () { toast('Tag ditambahkan', 'ok'); checked = {}; loadAll(); });
    };
    ctx.el.querySelector('#blkOpt').onclick = function () {
      w.T('crm.bulk', { ids: Object.keys(checked), aksi: 'optout' }).then(function () { toast('Ditandai Opt-out', 'warn'); checked = {}; loadAll(); });
    };
    loadAll();
  }

  w.ViewsNotifCrm = { renderNotif: renderNotif, renderCrm: renderCrm };
})(window);
