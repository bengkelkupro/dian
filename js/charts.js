/**
 * charts.js — Grafik SVG Murni Tanpa CDN (Theme-Aware Mode Terang & Gelap)
 * Omzet Harian/Bulanan • Jasa/Sparepart Terlaris • Pekerjaan per Mekanik • Laba Rugi
 */
(function (w) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtSingkat(n) {
    n = Number(n) || 0;
    if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'jt';
    if (n >= 1e3) return Math.round(n / 1e3) + 'rb';
    return String(Math.round(n));
  }

  /* Grafik batang vertikal + garis tren (Omzet Harian / Bulanan) */
  function barVertical(data, opts) {
    opts = opts || {};
    if (!data || !data.length) return '<div class="empty"><small>Belum ada data grafik untuk periode ini.</small></div>';
    var W = 560, H = 220, padL = 48, padR = 14, padT = 18, padB = 34;
    var cw = W - padL - padR, ch = H - padT - padB;
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.nilai) || 0; }).concat([1]));
    var bw = cw / data.length;
    var color = opts.color || '#F97316';
    var gradId = 'g_' + Math.random().toString(36).slice(2, 7);

    var grid = [0, 0.5, 1].map(function (p) {
      var y = padT + ch * (1 - p);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--border)" stroke-dasharray="3,3"/>' +
        '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="chart-bar-lbl">' + fmtSingkat(max * p) + '</text>';
    }).join('');

    var bars = data.map(function (d, i) {
      var val = Number(d.nilai) || 0;
      var bh = Math.max(val > 0 ? 4 : 0, (val / max) * ch);
      var x = padL + i * bw + bw * 0.18;
      var y = padT + ch - bh;
      var wBar = Math.max(4, bw * 0.64);
      var showLbl = data.length <= 10 || i % 2 === 0 || i === data.length - 1;
      return '<g>' +
        '<title>' + esc(d.label) + ': ' + (opts.rp ? 'Rp ' + val.toLocaleString('id-ID') : val) + '</title>' +
        '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + wBar.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="5" fill="url(#' + gradId + ')"/>' +
        (showLbl ? '<text x="' + (x + wBar / 2).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" class="chart-bar-lbl">' + esc(d.label) + '</text>' : '') +
      '</g>';
    }).join('');

    return '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img">' +
      '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + color + '"/><stop offset="100%" stop-color="' + (opts.color2 || '#2563EB') + '" stop-opacity="0.72"/>' +
      '</linearGradient></defs>' + grid + bars + '</svg>';
  }

  /* Grafik batang horizontal (Jasa/Sparepart Terlaris & Pekerjaan per Mekanik) */
  function barHorizontal(data, opts) {
    opts = opts || {};
    if (!data || !data.length) return '<div class="empty"><small>Belum ada data untuk ditampilkan.</small></div>';
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.nilai) || 0; }).concat([1]));
    var color = opts.color || '#3B82F6';
    var suffix = opts.suffix || '';
    return '<div style="display:grid;gap:11px;">' + data.map(function (d) {
      var val = Number(d.nilai) || 0;
      var pct = Math.max(4, Math.round((val / max) * 100));
      return '<div>' +
        '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-bottom:4px;">' +
        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">' + esc(d.label) + '</span>' +
        '<b class="tabular" style="white-space:nowrap;">' + (opts.rp ? 'Rp ' + val.toLocaleString('id-ID') : val + suffix) + '</b>' +
        '</div>' +
        '<div style="height:9px;border-radius:99px;background:var(--surface-2);overflow:hidden;border:1px solid var(--border);">' +
        '<div style="height:100%;width:' + pct + '%;border-radius:99px;background:' + color + ';"></div>' +
        '</div></div>';
    }).join('') + '</div>';
  }

  w.Charts = { barVertical: barVertical, barHorizontal: barHorizontal, fmtSingkat: fmtSingkat };
})(window);
