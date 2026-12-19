/* Bakkland dekorstriper: mønstre som SVG. Hver make(o) gir en ren SVG-streng.
   o = { c1, c2, flip, len (300–2000), thick (0.3–2) } */
(function (G) {
  'use strict';
  function r(n) { return Math.round(n * 10) / 10; }
  function svg(w, h, body, o) {
    var t = o.flip ? ' transform="translate(' + w + ' 0) scale(-1 1)"' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r(w) + ' ' + r(h) + '" width="' + r(w) + '" height="' + r(h) + '"><g' + t + '>' + body + '</g></svg>';
  }
  function P(d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; }
  function R(x, y, w, h, c) { return '<rect x="' + r(x) + '" y="' + r(y) + '" width="' + r(w) + '" height="' + r(h) + '" fill="' + c + '"/>'; }

  var S = [];
  function add(id, name, fn) { S.push({ id: id, name: name, make: fn }); }

  // 1 Rallystriper: to brede striper med smal stripe på hver side (panser/tak)
  add('rally', 'Rallystriper', function (o) {
    var L = o.len, k = o.thick, w = 120 * k, gap = 30 * k, pin = 12 * k, pg = 10 * k;
    var H = 2 * w + gap + 2 * (pin + pg), b = '';
    b += R(0, 0, L, pin, o.c2) + R(0, pin + pg, L, w, o.c1) + R(0, pin + pg + w + gap, L, w, o.c1) + R(0, H - pin, L, pin, o.c2);
    return svg(L, H, b, o);
  });
  // 2 Sidestripe med pilspiss og ramme
  add('pil', 'Sidestripe med spiss', function (o) {
    var L = o.len, k = o.thick, H = 110 * k, p = 160 * k, s = 12 * k, g = 12 * k, e = s + g;
    function arrow(i) { var q = i * 2.3; return 'M0 ' + r(i) + 'H' + r(L - p - i * 0.4) + 'L' + r(L - q) + ' ' + r(H / 2) + 'L' + r(L - p - i * 0.4) + ' ' + r(H - i) + 'H0Z'; }
    var b = '<path fill-rule="evenodd" d="' + arrow(0) + arrow(s) + '" fill="' + o.c2 + '"/>';
    b += P(arrow(e), o.c1);
    return svg(L, H, b, o);
  });
  // 3 Fartsstriper: striper som blir kortere og tynnere
  add('fart', 'Fartsstriper', function (o) {
    var L = o.len, k = o.thick, b = '', y = 0, n = 6;
    for (var i = 0; i < n; i++) {
      var h = (46 - i * 6) * k, len = L * (1 - i * 0.13), sk = h * 1.2;
      b += P('M' + (L - len) + ' ' + (y + h) + 'L' + (L - len + sk) + ' ' + y + 'H' + L + 'L' + (L - sk) + ' ' + (y + h) + 'Z', i % 2 && o.c2 !== o.c1 ? o.c2 : o.c1);
      y += h + 12 * k;
    }
    return svg(L, y - 12 * k, b, o);
  });
  // 4 Flammer: tunger med S-kurve og spiss
  add('flammer', 'Flammer', function (o) {
    var L = o.len, k = o.thick, H = 300 * k, b = '';
    var T = [[0.18, 0.62, 0.16], [0.36, 0.95, 0.2], [0.54, 0.78, 0.2], [0.72, 1.0, 0.18], [0.86, 0.66, 0.14]];
    function tongues(sl, st, col, base) {
      var d = '';
      T.forEach(function (t, i) {
        var yc = t[0] * H, l = t[1] * L * sl, th = t[2] * H * st, a = H * 0.2 * (i % 2 ? -1 : 1);
        d += 'M0 ' + r(yc - th / 2) + 'C' + r(l * 0.35) + ' ' + r(yc - th / 2 - a) + ' ' + r(l * 0.62) + ' ' + r(yc + a) + ' ' + r(l) + ' ' + r(yc - a * 0.8);
        d += 'C' + r(l * 0.66) + ' ' + r(yc + a * 0.3 + th * 0.2) + ' ' + r(l * 0.38) + ' ' + r(yc + th / 2 - a) + ' 0 ' + r(yc + th / 2) + 'Z';
      });
      if (base) d += 'M0 ' + r(H * 0.08) + 'H' + r(L * 0.1) + 'V' + r(H * 0.94) + 'H0Z';
      return P(d, col);
    }
    b += tongues(1, 1.5, o.c1, true);
    if (o.c2 !== o.c1) b += tongues(0.7, 0.55, o.c2, false);
    return svg(L, H, b, o);
  });
  // 5 Swoosh / bølge
  add('swoosh', 'Swoosh', function (o) {
    var L = o.len, k = o.thick, H = Math.max(160 * k, L * 0.22), t = 46 * k, b = '';
    b += P('M0 ' + r(H) + 'C' + r(L * 0.35) + ' ' + r(H * 0.2) + ' ' + r(L * 0.7) + ' ' + r(H * 0.05) + ' ' + L + ' 0C' + r(L * 0.7) + ' ' + r(H * 0.05 + t) + ' ' + r(L * 0.35) + ' ' + r(H * 0.3 + t) + ' ' + r(L * 0.08) + ' ' + r(H) + 'Z', o.c1);
    b += P('M' + r(L * 0.12) + ' ' + r(H) + 'C' + r(L * 0.4) + ' ' + r(H * 0.45 + t) + ' ' + r(L * 0.72) + ' ' + r(H * 0.25 + t) + ' ' + r(L * 0.96) + ' ' + r(t * 1.6) + 'C' + r(L * 0.74) + ' ' + r(H * 0.32 + t * 1.2) + ' ' + r(L * 0.45) + ' ' + r(H * 0.55 + t) + ' ' + r(L * 0.17) + ' ' + r(H) + 'Z', o.c2);
    return svg(L, H, b, o);
  });
  // 6 Hockeykølle (stripe som bøyer opp bak)
  add('hockey', 'Hockeystripe', function (o) {
    var L = o.len, k = o.thick, h = 60 * k, H = 260 * k, rr = 60 * k, b = '';
    var d = 'M0 ' + (H - h) + 'H' + (L - h - rr) + 'Q' + (L - h) + ' ' + (H - h) + ' ' + (L - h) + ' ' + (H - h - rr) + 'V0H' + L + 'V' + (H - rr) + 'Q' + L + ' ' + H + ' ' + (L - rr) + ' ' + H + 'H0Z';
    b += P(d, o.c1);
    if (o.c2 !== o.c1) b += R(0, H - h / 2 - 5 * k, L - h - rr, 10 * k, o.c2);
    return svg(L, H, b, o);
  });
  // 7 Lyn: klassisk lyn lagt på siden
  add('lyn', 'Lyn', function (o) {
    var L = o.len, k = o.thick, H = 220 * k, b = '';
    var V = [[0.6, 0], [0.22, 0.36], [0.46, 0.36], [0.16, 0.7], [0.42, 0.7], [0.3, 1], [0.86, 0.58], [0.6, 0.58], [0.88, 0.28], [0.64, 0.28], [0.84, 0]];
    function bolt(dx, dy, col) { return P('M' + V.map(function (p) { return r(p[1] * L + dx) + ' ' + r((1 - p[0]) * H + dy); }).join('L') + 'Z', col); }
    if (o.c2 !== o.c1) b += bolt(10 * k, 10 * k, o.c2);
    b += bolt(0, 0, o.c1);
    return svg(L + 10 * k, H + 10 * k, b, o);
  });
  // 8 Ruteflagg som tones ut
  add('ruter', 'Ruteflagg-fade', function (o) {
    var L = o.len, k = o.thick, s = 30 * k, rows = 5, cols = Math.floor(L / s), b = '';
    for (var c = 0; c < cols; c++) {
      var keep = Math.min(1, (1 - (c + 1) / cols) * 1.7);
      for (var y = 0; y < rows; y++) {
        if ((c + y) % 2) continue;
        var hash = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(c % 4) * 4 + (y % 4)] / 16;
        if (hash >= keep) continue;
        b += R(c * s, y * s, s, s, o.c1);
      }
    }
    return svg(cols * s, rows * s, b, o);
  });
  // 9 Prikk-fade (halvtone)
  add('prikker', 'Prikker som tones ut', function (o) {
    var L = o.len, k = o.thick, s = 28 * k, rows = 6, cols = Math.floor(L / s), b = '';
    for (var c = 0; c < cols; c++) for (var y = 0; y < rows; y++) {
      var rad = s * 0.5 * (1 - c / cols) * 0.95;
      if (rad < 1.5 * k) continue;
      b += '<circle cx="' + r(c * s + s / 2 + (y % 2) * s / 2) + '" cy="' + r(y * s * 0.87 + s / 2) + '" r="' + r(rad) + '" fill="' + o.c1 + '"/>';
    }
    return svg(cols * s + s, rows * s * 0.87 + s / 2, b, o);
  });
  // 10 Sagtann
  add('sagtann', 'Sagtann', function (o) {
    var L = o.len, k = o.thick, h = 70 * k, n = Math.max(4, Math.round(L / (70 * k))), w = L / n, b = '', d = 'M0 ' + h;
    for (var i = 0; i < n; i++) d += 'L' + r(i * w + w / 2) + ' 0L' + r((i + 1) * w) + ' ' + h;
    b += P(d + 'V' + (h + 20 * k) + 'H0Z', o.c1);
    if (o.c2 !== o.c1) b += R(0, h + 30 * k, L, 12 * k, o.c2);
    return svg(L, h + 42 * k, b, o);
  });
  // 11 Klor
  add('klor', 'Klor', function (o) {
    var k = o.thick, L = o.len * 0.5, H = L * 0.9, b = '';
    for (var i = 0; i < 4; i++) {
      var x = L * (0.12 + i * 0.24), w = L * 0.09;
      b += P('M' + r(x) + ' ' + r(H * 0.02) + 'C' + r(x + w * 1.4) + ' ' + r(H * 0.3) + ' ' + r(x + w * 1.6) + ' ' + r(H * 0.7) + ' ' + r(x + w * 0.4) + ' ' + r(H) + 'C' + r(x + w * 0.6) + ' ' + r(H * 0.65) + ' ' + r(x + w * 0.2) + ' ' + r(H * 0.35) + ' ' + r(x - w * 0.4) + ' ' + r(H * 0.1) + 'Z', o.c1);
    }
    return svg(L, H, b, o);
  });
  // 12 Tynne dobbeltstriper (pinstripe)
  add('pinstripe', 'Tynne dobbeltstriper', function (o) {
    var L = o.len, k = o.thick, a = 14 * k, g = 10 * k, b2 = 6 * k;
    return svg(L, a + g + b2, R(0, 0, L, a, o.c1) + R(0, a + g, L, b2, o.c2), o);
  });
  // 13 Tre skrå striper (retro)
  add('retro', 'Retrostriper', function (o) {
    var L = o.len, k = o.thick, h = 34 * k, g = 10 * k, H = 3 * h + 2 * g, cols = [o.c1, o.c2, o.c1], b = '';
    for (var i = 0; i < 3; i++) {
      var y = i * (h + g), end = L - i * (h + g) * 1.4;
      b += P('M0 ' + r(y) + 'H' + r(end) + 'L' + r(end - h * 1.4) + ' ' + r(y + h) + 'H0Z', cols[i]);
    }
    return svg(L, H, b, o);
  });
  // 14 Splitt (stripe som deler seg i fragmenter)
  add('splitt', 'Stripe som brytes opp', function (o) {
    var L = o.len, k = o.thick, h = 60 * k, b = R(0, 0, L * 0.45, h, o.c1), x = L * 0.45, w = L * 0.12, i = 0;
    while (x < L && w > 6 * k) { b += P('M' + r(x + 12 * k) + ' 0H' + r(x + 12 * k + w) + 'L' + r(x + w) + ' ' + h + 'H' + r(x) + 'Z', i % 2 && o.c2 !== o.c1 ? o.c2 : o.c1); x += w + 16 * k; w *= 0.7; i++; }
    return svg(L, h, b, o);
  });

  G.BKStripes = S;
})(typeof window !== 'undefined' ? window : globalThis);
