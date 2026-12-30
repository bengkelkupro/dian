/**
 * struk-engine.js — Mesin Template & Encoder Thermal 58/80 mm (ESC/POS + HTML + PNG + QR + Code128)
 * Satu hasil render dipakai bersama untuk Pratinjau, Dialog Cetak, Bluetooth, RawBT, PNG & WhatsApp.
 */
(function (w) {
  'use strict';
  var CFG = {
    rp: function (n) { return 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    angka: function (n) { return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    tgl: function (v) {
      var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!m) return String(v || '');
      var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      return Number(m[3]) + ' ' + bln[Number(m[2]) - 1] + ' ' + m[1];
    }
  };
  function atur(o) { Object.assign(CFG, o || {}); }

  function kolomUntuk(mm, lebarModel) {
    var def = Number(mm) === 80 ? 48 : 32;
    var lm = Number(lebarModel) || def;
    if (Number(mm) === 80) return Math.max(40, Math.min(64, lm >= 40 ? lm : 48));
    return Math.max(24, Math.min(36, lm <= 36 ? lm : 32));
  }

  function terbilang(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (n === 0) return 'nol';
    var sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    if (n < 12) return sat[n];
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e6) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    if (n < 1e9) return terbilang(Math.floor(n / 1e6)) + ' juta' + (n % 1e6 ? ' ' + terbilang(n % 1e6) : '');
    return terbilang(Math.floor(n / 1e9)) + ' miliar' + (n % 1e9 ? ' ' + terbilang(n % 1e9) : '');
  }

  function ubah(val, modStr) {
    var mods = String(modStr || '').split('|').filter(Boolean);
    var v = val;
    mods.forEach(function (m) {
      var idx = m.indexOf(':');
      var cmd = idx === -1 ? m : m.slice(0, idx);
      var arg = idx === -1 ? '' : m.slice(idx + 1);
      if (cmd === 'rp') v = (v === '' || v == null) ? '' : CFG.rp(v);
      else if (cmd === 'angka') v = (v === '' || v == null) ? '' : CFG.angka(v);
      else if (cmd === 'kosong0') v = (!Number(v) ? '' : v);
      else if (cmd === 'bawaan') v = (v === '' || v == null) ? arg : v;
      else if (cmd === 'awal') v = (v === '' || v == null) ? '' : arg + v;
      else if (cmd === 'akhir') v = (v === '' || v == null) ? '' : v + arg;
      else if (cmd === 'kapital') v = String(v == null ? '' : v).toUpperCase();
      else if (cmd === 'kecil') v = String(v == null ? '' : v).toLowerCase();
      else if (cmd === 'judul') v = String(v == null ? '' : v).replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      else if (cmd === 'tgl') v = CFG.tgl(v);
      else if (cmd === 'terbilang') v = terbilang(v) + (arg === 'rupiah' ? ' rupiah' : '');
      else if (cmd === 'potong') v = String(v == null ? '' : v).slice(0, Number(arg) || 20);
    });
    return v == null ? '' : String(v);
  }

  function ambilVal(data, key) {
    var kUp = String(key || '').trim().toUpperCase();
    var keys = Object.keys(data || {});
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toUpperCase() === kUp) return data[keys[i]];
    }
    if (kUp.indexOf('.') !== -1) {
      var p = kUp.split('.');
      var parent = ambilVal(data, p[0]);
      if (parent && typeof parent === 'object') return ambilVal(parent, p.slice(1).join('.'));
    }
    return '';
  }

  function kosongVal(v) {
    if (v === null || v === undefined || v === '' || v === 0 || v === '0') return true;
    if (Array.isArray(v) && !v.length) return true;
    return false;
  }

  function expandText(str, data) {
    var hadToken = false;
    var nonEmpty = false;
    /* Inline conditional {{?KEY}}...{{/KEY}} */
    str = str.replace(/\{\{\?([A-Za-z0-9_.]+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (_, k, inner) {
      hadToken = true;
      var v = ambilVal(data, k);
      if (kosongVal(v)) return '';
      nonEmpty = true;
      return expandText(inner, data);
    });
    str = str.replace(/\{\{([A-Za-z0-9_.]+)(?:\|([^}]+))?\}\}/g, function (_, k, mods) {
      hadToken = true;
      var out = ubah(ambilVal(data, k), mods);
      if (out !== '') nonEmpty = true;
      return out;
    });
    return { text: str, drop: hadToken && !nonEmpty };
  }

  function wrapText(text, width) {
    var words = String(text || '').split(/\s+/);
    var out = [];
    var cur = '';
    words.forEach(function (wd) {
      if (!wd) return;
      while (wd.length > width) {
        if (cur) { out.push(cur); cur = ''; }
        out.push(wd.slice(0, width));
        wd = wd.slice(width);
      }
      if (!cur) cur = wd;
      else if (cur.length + 1 + wd.length <= width) cur += ' ' + wd;
      else { out.push(cur); cur = wd; }
    });
    if (cur || !out.length) out.push(cur);
    return out;
  }

  function ascii(s) {
    return String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[•·]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/[^\x20-\x7E]/g, '');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* QR Data URL memakai qrcode-generator bila tersedia, fallback bersih bila offline */
  function qrDataUrl(text, sizePx) {
    if (!text) return '';
    sizePx = sizePx || 168;
    try {
      if (typeof w.qrcode === 'function') {
        var qr = w.qrcode(0, 'M');
        qr.addData(String(text));
        qr.make();
        var count = qr.getModuleCount();
        var cell = Math.max(2, Math.floor(sizePx / (count + 4)));
        var dim = cell * (count + 4);
        var cv = document.createElement('canvas');
        cv.width = dim; cv.height = dim;
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, dim, dim);
        ctx.fillStyle = '#000000';
        for (var r = 0; r < count; r++) {
          for (var c = 0; c < count; c++) {
            if (qr.isDark(r, c)) ctx.fillRect((c + 2) * cell, (r + 2) * cell, cell, cell);
          }
        }
        return cv.toDataURL('image/png');
      }
    } catch (e) {}
    return '';
  }

  /* Code 128B Ringkas untuk Barcode Resi */
  var C128_PAT = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];
  function code128(text) {
    var s = ascii(text);
    if (!s) return [];
    var vals = [104]; /* Start B */
    var sum = 104;
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i) - 32;
      if (code < 0 || code > 94) code = 0;
      vals.push(code);
      sum += code * (i + 1);
    }
    vals.push(sum % 103);
    vals.push(106); /* Stop */
    var bits = [];
    vals.forEach(function (v) {
      var pat = C128_PAT[v];
      for (var j = 0; j < pat.length; j++) {
        var dark = (j % 2 === 0);
        for (var k = 0; k < Number(pat[j]); k++) bits.push(dark ? 1 : 0);
      }
    });
    return bits;
  }

  function barcodeDataUrl(text, maxW) {
    var bits = code128(text);
    if (!bits.length) return '';
    maxW = maxW || 320;
    var scale = Math.max(1, Math.min(3, Math.floor((maxW - 16) / bits.length)));
    var wPx = bits.length * scale + 16;
    var hPx = 56;
    var cv = document.createElement('canvas');
    cv.width = wPx; cv.height = hPx;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, wPx, hPx);
    ctx.fillStyle = '#000000';
    for (var i = 0; i < bits.length; i++) {
      if (bits[i]) ctx.fillRect(8 + i * scale, 4, scale, hPx - 8);
    }
    return cv.toDataURL('image/png');
  }

  function renderLines(rawLines, data, kolom, opts, out) {
    var i = 0;
    while (i < rawLines.length) {
      var line = rawLines[i].replace(/\r$/, '');
      var trim = line.trim();
      if (trim.indexOf('//') === 0) { i++; continue; }

      /* Blok pengulangan {{#ITEM}} ... {{/ITEM}} */
      var loopM = trim.match(/^\{\{#([A-Za-z0-9_]+)\}\}$/);
      if (loopM) {
        var key = loopM[1];
        var endTag = '{{/' + key + '}}';
        var inner = [];
        i++;
        while (i < rawLines.length && rawLines[i].trim() !== endTag) { inner.push(rawLines[i]); i++; }
        var arr = ambilVal(data, key);
        if (Array.isArray(arr)) {
          arr.forEach(function (it, idx) {
            var scope = Object.assign({}, data);
            var sub = Object.assign({}, it, { NO: idx + 1 });
            scope[key] = sub;
            scope[key.toUpperCase()] = sub;
            renderLines(inner, scope, kolom, opts, out);
          });
        }
        i++; continue;
      }

      /* Blok bersyarat multi-baris {{?KEY}} ... {{/KEY}} */
      var condM = trim.match(/^\{\{\?([A-Za-z0-9_.]+)\}\}$/);
      if (condM) {
        var ck = condM[1];
        var cEnd = '{{/' + ck + '}}';
        var cInner = [];
        i++;
        while (i < rawLines.length && rawLines[i].trim() !== cEnd) { cInner.push(rawLines[i]); i++; }
        if (!kosongVal(ambilVal(data, ck))) renderLines(cInner, data, kolom, opts, out);
        i++; continue;
      }

      /* Parse direktif di awal baris */
      var align = 'L', bold = false, dbl = false, tall = false, box = false;
      var rest = line;
      var dm;
      while ((dm = rest.match(/^\[(C|R|L|B|2|H|BOX|LR|-|=|QR|BAR|LOGO|FEED|CUT)\]/))) {
        var d = dm[1];
        rest = rest.slice(dm[0].length);
        if (d === 'C' || d === 'R' || d === 'L') align = d;
        else if (d === 'B') bold = true;
        else if (d === '2') dbl = true;
        else if (d === 'H') tall = true;
        else if (d === 'BOX') box = true;
        else if (d === '-') { out.push({ type: 'text', text: '-'.repeat(kolom), align: 'L' }); rest = null; break; }
        else if (d === '=') { out.push({ type: 'text', text: '='.repeat(kolom), align: 'L' }); rest = null; break; }
        else if (d === 'FEED') { out.push({ type: 'feed' }); rest = null; break; }
        else if (d === 'CUT') { out.push({ type: 'cut' }); rest = null; break; }
        else if (d === 'LOGO') { if (opts.logo && opts.logoUrl) out.push({ type: 'logo', url: opts.logoUrl }); rest = null; break; }
        else if (d === 'QR') {
          var qVal = rest.trim() ? expandText(rest.trim(), data).text : String(ambilVal(data, 'URL_VERIFIKASI') || '');
          if (opts.qr && qVal) out.push({ type: 'qr', value: qVal, img: qrDataUrl(qVal, 160) });
          rest = null; break;
        } else if (d === 'BAR') {
          var bVal = expandText(rest.trim(), data).text;
          if (opts.barcode !== false && bVal) out.push({ type: 'bar', value: bVal, img: barcodeDataUrl(bVal, kolom === 48 ? 360 : 250) });
          rest = null; break;
        } else if (d === 'LR') {
          var lrParts = rest.split('||');
          var L = expandText(lrParts[0] || '', data);
          var R = expandText(lrParts[1] || '', data);
          if (!(L.drop && R.drop)) {
            var effK = dbl ? Math.floor(kolom / 2) : kolom;
            var rTxt = R.text;
            var maxL = Math.max(4, effK - rTxt.length - 1);
            var wrappedL = wrapText(L.text, maxL);
            wrappedL.forEach(function (wl, idx) {
              var right = (idx === wrappedL.length - 1) ? rTxt : '';
              var gap = Math.max(1, effK - wl.length - right.length);
              out.push({ type: 'text', text: wl + (right ? ' '.repeat(gap) + right : ''), align: 'L', bold: bold, dbl: dbl, tall: tall, box: box });
            });
          }
          rest = null; break;
        }
      }

      if (rest !== null) {
        var exp = expandText(rest, data);
        if (!exp.drop && (exp.text.trim() !== '' || trim === '')) {
          var eK = dbl ? Math.floor(kolom / 2) : kolom;
          if (exp.text === '') out.push({ type: 'feed' });
          else wrapText(exp.text, eK).forEach(function (wLine) {
            out.push({ type: 'text', text: wLine, align: align, bold: bold, dbl: dbl, tall: tall, box: box });
          });
        }
      }
      i++;
    }
  }

  function render(isi, data, kolom, opts) {
    kolom = kolom || 32;
    opts = opts || {};
    var out = [];
    renderLines(String(isi || '').split('\n'), data || {}, kolom, opts, out);
    return { lines: out, kolom: kolom, logo: opts.logo ? opts.logoUrl : '' };
  }

  function html(h) {
    var clsPaper = 'paper ' + (h.kolom >= 40 ? 'mm80' : 'mm58');
    var inner = (h.lines || []).map(function (ln) {
      if (ln.type === 'feed') return '<div class="sk-line">&nbsp;</div>';
      if (ln.type === 'cut') return '<div class="sk-cut">✂ POTONG KERTAS</div>';
      if (ln.type === 'logo') return '<div class="sk-logo"><img src="' + esc(ln.url) + '" alt="Logo"></div>';
      if (ln.type === 'qr') return ln.img
        ? '<div class="sk-qr"><img src="' + ln.img + '" alt="QR"></div>'
        : '<div class="sk-c" style="font-size:10px;border:1px dashed #333;padding:6px;margin:4px 0;">QR: ' + esc(ln.value.slice(0, 34)) + '</div>';
      if (ln.type === 'bar') return ln.img ? '<div class="sk-bar"><img src="' + ln.img + '" alt="Barcode"></div>' : '';
      var cls = ['sk-line'];
      if (ln.align === 'C') cls.push('sk-c');
      if (ln.align === 'R') cls.push('sk-r');
      if (ln.bold) cls.push('sk-b');
      if (ln.dbl) cls.push('sk-2');
      else if (ln.tall) cls.push('sk-h');
      if (ln.box) cls.push('sk-box');
      return '<div class="' + cls.join(' ') + '">' + esc(ln.text) + '</div>';
    }).join('');
    return '<div class="' + clsPaper + '">' + inner + '</div>';
  }

  function teks(h) {
    return (h.lines || []).map(function (ln) {
      if (ln.type === 'feed') return '';
      if (ln.type === 'cut') return '-'.repeat(h.kolom);
      if (ln.type === 'qr') return '[QR] ' + ln.value;
      if (ln.type === 'bar') return '[BAR] ' + ln.value;
      if (ln.type === 'logo') return '';
      if (ln.align === 'C') {
        var pad = Math.max(0, Math.floor((h.kolom - ln.text.length) / 2));
        return ' '.repeat(pad) + ln.text;
      }
      if (ln.align === 'R') {
        var pR = Math.max(0, h.kolom - ln.text.length);
        return ' '.repeat(pR) + ln.text;
      }
      return ln.text;
    }).join('\n');
  }

  /* Ekspor PNG via Canvas */
  function png(h) {
    return new Promise(function (resolve) {
      var W = h.kolom >= 40 ? 460 : 320;
      var lineH = 19;
      var estH = 36;
      (h.lines || []).forEach(function (ln) {
        if (ln.type === 'qr') estH += 160;
        else if (ln.type === 'bar') estH += 66;
        else if (ln.type === 'dbl') estH += 26;
        else estH += ln.dbl ? 26 : lineH;
      });
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = estH;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, estH);
      ctx.fillStyle = '#000000';
      var y = 26;
      var imgs = [];
      (h.lines || []).forEach(function (ln) {
        if (ln.type === 'feed') { y += lineH; return; }
        if (ln.type === 'cut') {
          ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(14, y - 6); ctx.lineTo(W - 14, y - 6); ctx.stroke(); ctx.setLineDash([]);
          y += lineH; return;
        }
        if ((ln.type === 'qr' || ln.type === 'bar') && ln.img) {
          imgs.push({ y: y, src: ln.img, h: ln.type === 'qr' ? 140 : 52 });
          y += ln.type === 'qr' ? 156 : 64; return;
        }
        if (ln.type !== 'text') return;
        var fs = ln.dbl ? 18 : 13;
        ctx.font = (ln.bold || ln.dbl ? 'bold ' : '') + fs + 'px "Courier New", monospace';
        var tx = 14;
        if (ln.box) {
          ctx.fillStyle = '#000'; ctx.fillRect(14, y - fs + 2, W - 28, fs + 8);
          ctx.fillStyle = '#FFF';
          ctx.textAlign = 'center'; ctx.fillText(ln.text, W / 2, y + 3);
          ctx.fillStyle = '#000'; y += fs + 12; return;
        }
        if (ln.align === 'C') { ctx.textAlign = 'center'; tx = W / 2; }
        else if (ln.align === 'R') { ctx.textAlign = 'right'; tx = W - 14; }
        else ctx.textAlign = 'left';
        ctx.fillText(ln.text, tx, y);
        y += ln.dbl ? 26 : lineH;
      });
      if (!imgs.length) return resolve(cv.toDataURL('image/png'));
      var left = imgs.length;
      imgs.forEach(function (im) {
        var el = new Image();
        el.onload = function () {
          var dw = el.width * (im.h / el.height);
          ctx.drawImage(el, (W - dw) / 2, im.y - 6, dw, im.h);
          if (--left === 0) resolve(cv.toDataURL('image/png'));
        };
        el.onerror = function () { if (--left === 0) resolve(cv.toDataURL('image/png')); };
        el.src = im.src;
      });
    });
  }

  /* Generator Byte ESC/POS Standar Thermal 58/80mm */
  function escpos(h, opts) {
    opts = opts || {};
    var bytes = [];
    var push = function (arr) { for (var i = 0; i < arr.length; i++) bytes.push(arr[i]); };
    var pushText = function (t) { var a = ascii(t); for (var i = 0; i < a.length; i++) bytes.push(a.charCodeAt(i)); };
    push([0x1B, 0x40]); /* ESC @ Reset */
    if (opts.beep) push([0x1B, 0x42, 0x02, 0x02]);
    (h.lines || []).forEach(function (ln) {
      if (ln.type === 'feed') { bytes.push(0x0A); return; }
      if (ln.type === 'cut') { push([0x1B, 0x64, 0x03]); if (opts.autoCut !== false) push([0x1D, 0x56, 0x42, 0x00]); return; }
      if (ln.type === 'text') {
        var al = ln.align === 'C' ? 1 : ln.align === 'R' ? 2 : 0;
        push([0x1B, 0x61, al]);
        push([0x1B, 0x45, ln.bold ? 1 : 0]);
        push([0x1D, 0x21, ln.dbl ? 0x11 : (ln.tall ? 0x01 : 0x00)]);
        push([0x1D, 0x42, ln.box ? 1 : 0]);
        pushText(ln.text);
        bytes.push(0x0A);
        push([0x1D, 0x42, 0, 0x1D, 0x21, 0, 0x1B, 0x45, 0]);
      } else if (ln.type === 'qr' && ln.value) {
        var q = ascii(ln.value);
        var len = q.length + 3;
        push([0x1B, 0x61, 0x01]);
        push([0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]); /* model 2 */
        push([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x06]);       /* size */
        push([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x31]);       /* ECC M */
        push([0x1D, 0x28, 0x6B, len & 0xFF, (len >> 8) & 0xFF, 0x31, 0x50, 0x30]);
        pushText(q);
        push([0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30]);
        bytes.push(0x0A);
      }
    });
    push([0x1B, 0x64, 0x03]);
    if (opts.autoCut !== false) push([0x1D, 0x56, 0x42, 0x00]);
    return Promise.resolve(new Uint8Array(bytes));
  }

  w.StrukEngine = {
    atur: atur, kolomUntuk: kolomUntuk, terbilang: terbilang, ubah: ubah,
    render: render, html: html, teks: teks, png: png, escpos: escpos,
    qrDataUrl: qrDataUrl, barcodeDataUrl: barcodeDataUrl, code128: code128,
    ascii: ascii, esc: esc
  };
})(window);
