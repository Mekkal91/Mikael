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

  /* Hjelpere for de nye mønstrene */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function poly(pts) { return 'M' + pts.map(function (q) { return r(q[0]) + ' ' + r(q[1]); }).join('L') + 'Z'; }
  // Bånd langs en midtlinje med bredde per punkt (spisse ender når bredden er 0)
  function band(pts, ws) {
    var L1 = [], R1 = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
      var nx = -dy / m, ny = dx / m, w = (typeof ws === 'function' ? ws(i / (n - 1)) : ws) / 2;
      L1.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R1.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return poly(L1.concat(R1.reverse()));
  }
  // Uregelmessig klatt rundt et punkt (glatt kant med kvadratiske kurver)
  function blob(cx, cy, rad, rnd, n, spike, sy, box) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rr = rad * (0.7 + rnd() * 0.5) * (spike && i % 2 ? spike : 1); var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * (sy || 1); if (box) { px = Math.max(box[0], Math.min(box[2], px)); py = Math.max(box[1], Math.min(box[3], py)); } pts.push([px, py]); }
    var mid = function (p, q) { return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, m0 = mid(pts[n - 1], pts[0]), d = 'M' + r(m0[0]) + ' ' + r(m0[1]);
    for (var j = 0; j < n; j++) { var m = mid(pts[j], pts[(j + 1) % n]); d += 'Q' + r(pts[j][0]) + ' ' + r(pts[j][1]) + ' ' + r(m[0]) + ' ' + r(m[1]); }
    return d + 'Z';
  }

  // 15 Panserstriper: to brede striper med spiss foran og kantlinje rundt
  add('panser', 'Panserstriper', function (o) {
    var L = o.len, k = o.thick, w = 110 * k, gap = 50 * k, e = 9 * k, g = 7 * k, tip = 90 * k, H = 2 * w + gap + 2 * (e + g), b1 = '', b2 = '';
    function st(y0, ww, x0, x1, t) { return poly([[x0, y0], [x1 - t, y0], [x1, y0 + ww / 2], [x1 - t, y0 + ww], [x0, y0 + ww]]); }
    [0, w + gap].forEach(function (dy) {
      var y = e + g + dy, outer = st(y - g - e, w + 2 * (g + e), 0, L, tip + (g + e) * 0.6), inner = st(y - g, w + 2 * g, 0, L - e * 1.2, tip + g * 0.6);
      b2 += outer + inner; b1 += st(y, w, 0, L - (e + g) * 1.4, tip);
    });
    return svg(L, H, '<path fill-rule="evenodd" d="' + b2 + '" fill="' + o.c2 + '"/>' + P(b1, o.c1), o);
  });
  // 16 Sidestripe nederst: smal stripe langs dørene som sveiper opp bak
  add('nedre', 'Sidestripe nederst', function (o) {
    var L = o.len, k = o.thick, t = 34 * k, H = 260 * k, R0 = 200 * k, pts = [], pts2 = [], N = 60;
    for (var i = 0; i <= N; i++) {
      var f = i / N, x = f * L, y = H - t / 2, rise = Math.max(0, (x - (L - R0 * 1.6)) / (R0 * 1.6));
      y -= (H - t) * Math.pow(rise, 2.2); pts.push([x - Math.pow(rise, 3) * R0 * 0.25, y]);
      pts2.push([x * 0.985, y + t * 0.95]);
    }
    var b = P(band(pts, function (f) { return t * (f > 0.97 ? 1 - (f - 0.97) / 0.03 * 0.6 : 1); }), o.c1);
    if (o.c2 !== o.c1) b += P(band(pts2.slice(0, Math.round(N * 0.86)), function (f) { return 10 * k * (f > 0.9 ? (1 - f) / 0.1 : 1); }), o.c2);
    return svg(L, H + t, b, o);
  });
  // 17 Halvtone-ruter: ruter (diamanter) som blir mindre bakover
  add('halvtone', 'Halvtone-ruter', function (o) {
    var L = o.len, k = o.thick, s = 34 * k, rows = 7, cols = Math.floor(L / s), d = '';
    for (var c = 0; c < cols; c++) for (var y = 0; y < rows; y++) {
      var h = s * 0.42 * Math.pow(1 - c / cols, 1.1); if (h < 2 * k) continue;
      var cx = c * s + s / 2 + (y % 2) * s / 2, cy = y * s / 2 + s / 2;
      d += poly([[cx, cy - h], [cx + h, cy], [cx, cy + h], [cx - h, cy]]);
    }
    return svg(cols * s + s, rows * s / 2 + s / 2, P(d, o.c1), o);
  });
  // 18 Kamuflasje: felt med klatter i to farger
  add('kamo', 'Kamuflasje', function (o) {
    var L = o.len, k = o.thick, H = 360 * k, rnd = rng(7), d1 = '', d2 = '', s = 120 * k;
    for (var x = s * 0.3; x < L; x += s * 0.75) for (var y = s * 0.2; y < H + s * 0.3; y += s * 0.7) {
      var cx = x + (rnd() - 0.5) * s * 0.6, cy = y + (rnd() - 0.5) * s * 0.5, rx = s * (0.45 + rnd() * 0.35), ry = rx * (0.45 + rnd() * 0.3);
      if (rnd() < 0.3) continue;
      var dd = blob(cx, cy, rx, rnd, 10, null, ry / rx, [0, 0, L, H]); if (rnd() < 0.5) d1 += dd; else d2 += dd;
    }
    return svg(L, H, P(d1, o.c1) + P(d2, o.c2 !== o.c1 ? o.c2 : o.c1), o);
  });
  // 19 Tribal: buet hovedform med spisse torner som sveiper bakover
  add('tribal', 'Tribal', function (o) {
    var L = o.len, k = o.thick, H = 320 * k, mid = H * 0.55, d = '', sp = '', N = 50, main = [];
    for (var i = 0; i <= N; i++) { var f = i / N; main.push([f * L, mid - Math.sin(f * Math.PI * 1.5) * H * 0.12]); }
    d += band(main, function (f) { return H * 0.26 * Math.sin(Math.PI * Math.pow(f, 0.8)) + 2 * k; });
    for (var j = 0; j < 7; j++) {
      var f0 = 0.12 + j * 0.12, p0 = main[Math.round(f0 * N)], up = j % 2 ? 1 : -1, len = L * (0.16 - j * 0.012), pts = [];
      for (var m = 0; m <= 20; m++) { var t = m / 20; pts.push([p0[0] + t * len, p0[1] + up * (H * 0.4) * Math.sin(t * Math.PI * 0.6) * (1 - j * 0.04)]); }
      sp += P(band(pts, function (t) { return H * 0.1 * Math.pow(1 - t, 1.1); }), o.c1);
    }
    var b = P(d, o.c1) + sp;
    if (o.c2 !== o.c1) b += P(band(main.slice(4, N - 4), function (f) { return 9 * k * Math.sin(Math.PI * f); }), o.c2);
    return svg(L, H, b, o);
  });
  // 20 Knust glass: tett felt foran som brytes opp i trekanter bakover
  add('knust', 'Knust glass', function (o) {
    var L = o.len, k = o.thick, H = 220 * k, rnd = rng(11), solid = L * 0.25, s = 55 * k, d = '', rows = Math.round(H / s), sh = H / rows;
    d += poly([[0, 0], [solid, 0], [solid - sh * 0.4, H], [0, H]]);
    for (var x = solid - sh * 0.4; x < L - s * 0.5; x += s) for (var y = 0; y < rows; y++) {
      var f = (x - solid) / (L - solid), keep = 1 - f * 1.05;
      var a = [x, y * sh], b = [x + s, y * sh], c = [x + s, (y + 1) * sh], e = [x, (y + 1) * sh], j = function (q) { return [q[0] + (rnd() - 0.5) * s * 0.25, Math.min(H, Math.max(0, q[1] + (rnd() - 0.5) * sh * 0.25))]; };
      [[a, b, e], [b, c, e]].forEach(function (tri) {
        if (rnd() > keep) return;
        var T = tri.map(j), cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cy = (T[0][1] + T[1][1] + T[2][1]) / 3, sc = 0.85 - f * 0.35;
        d += poly(T.map(function (q) { return [cx + (q[0] - cx) * sc, cy + (q[1] - cy) * sc]; }));
      });
    }
    return svg(L, H, P(d, o.c1), o);
  });
  // 21 Malingsprut: store klatter, dråper og sprut
  add('splatter', 'Malingsprut', function (o) {
    var L = o.len, k = o.thick, H = L * 0.55, rnd = rng(5), d1 = '', d2 = '', sp = '', c = [L * 0.4, H * 0.5];
    d1 += blob(c[0], c[1], H * 0.3, rnd, 30, 1.45) + blob(c[0] - H * 0.12, c[1] + H * 0.06, H * 0.2, rnd, 14) + blob(c[0] + H * 0.1, c[1] - H * 0.08, H * 0.18, rnd, 14);
    for (var i = 0; i < 40; i++) {
      var a = rnd() * Math.PI * 2, dist = H * (0.3 + rnd() * 0.45), rad = H * (0.015 + rnd() * 0.05) * (1.25 - dist / H);
      var x = c[0] + Math.cos(a) * dist * 1.5, y = c[1] + Math.sin(a) * dist * 0.62;
      if (x < rad || x > L - rad || y < rad || y > H - rad) continue;
      var dd = blob(x, y, rad, rnd, 7); if (i % 3 === 2) d2 += dd; else d1 += dd;
    }
    for (var s = 0; s < 3; s++) { var x0 = c[0] + H * 0.12 + s * H * 0.06, y0 = c[1] + (s - 1) * H * 0.1; sp += P(band([[x0, y0], [x0 + H * 0.35, y0 + (s - 1) * H * 0.05], [x0 + H * 0.6 - s * H * 0.08, y0 + (s - 1) * H * 0.09]], function (f) { return H * 0.05 * (1 - f) + 1; }), o.c1); }
    return svg(L, H, P(d1, o.c1) + sp + (d2 ? P(d2, o.c2) : ''), o);
  });
  // 22 Startnummer-rundel: rund plate med ring, til racingnummer
  add('startnr', 'Startnummer-rundel', function (o) {
    var D = o.len, R0 = D / 2, ring = D * 0.07;
    function circ(rr) { return 'M' + r(R0 - rr) + ' ' + r(R0) + 'a' + r(rr) + ' ' + r(rr) + ' 0 1 0 ' + r(2 * rr) + ' 0a' + r(rr) + ' ' + r(rr) + ' 0 1 0 ' + r(-2 * rr) + ' 0Z'; }
    var b = '<path fill-rule="evenodd" d="' + circ(R0) + circ(R0 - ring) + '" fill="' + o.c2 + '"/>' + P(circ(R0 - ring * 1.5), o.c1);
    return svg(D, D, b, o);
  });
  // 23 Flaggstripe i norske farger, med bølge og skrå ende
  add('flagg', 'Flaggstripe (Norge)', function (o) {
    var L = o.len, k = o.thick, unit = 14 * k, Hb = 16 * unit, amp = 18 * k, N = 60, bands = [[0, 6, '#b0000d'], [6, 7, '#e6e9ee'], [7, 9, '#1b2e5d'], [9, 10, '#e6e9ee'], [10, 16, '#b0000d']], b = '';
    var yOf = function (x, u) { return amp + u * unit + amp * Math.sin(x / L * Math.PI * 3); }, cut = Hb * 0.9;
    bands.forEach(function (bd) {
      var top = [], bot = [];
      var xt = L - cut * (1 - bd[0] / 16), xb = L - cut * (1 - bd[1] / 16);
      for (var i = 0; i <= N; i++) { top.push([i / N * xt, yOf(i / N * xt, bd[0])]); bot.push([i / N * xb, yOf(i / N * xb, bd[1])]); }
      b += P(poly(top.concat(bot.reverse())), bd[2]);
    });
    return svg(L, Hb + 2 * amp, b, o);
  });
  // 24 Fjellsilhuett med snø på toppene og linje under
  add('fjell', 'Fjellsilhuett', function (o) {
    var L = o.len, k = o.thick, H = Math.max(180 * k, L * 0.1), base = H - 14 * k, rnd = rng(3), pts = [[0, base]], snow = '', x = 0;
    while (x < L) {
      var w = H * (0.6 + rnd() * 0.9), h = base * (0.35 + rnd() * 0.6), px = Math.min(L, x + w / 2), py = base - h;
      pts.push([px, py]); x = Math.min(L, x + w); pts.push([x, base - h * (0.1 + rnd() * 0.3)]);
      var sw = w * 0.16, sy = py + h * 0.22; snow += poly([[px, py], [px + sw, sy], [px + sw * 0.4, sy - h * 0.04], [px, sy + h * 0.03], [px - sw * 0.5, sy - h * 0.05], [px - sw, sy]]);
    }
    pts.push([L, base]);
    var b = P(poly(pts), o.c1) + R(0, base + 4 * k, L, 10 * k, o.c2);
    if (o.c2 !== o.c1) b += P(snow, o.c2);
    return svg(L, H, b, o);
  });

  // Glatter en polylinje (Catmull-Rom) og gir tette punkter, mål i andeler × (W, H)
  function smooth(pts, W, H, per) {
    var out = [], P0 = pts.map(function (q) { return [q[0] * W, q[1] * H]; });
    for (var i = 0; i < P0.length - 1; i++) {
      var a = P0[Math.max(0, i - 1)], b = P0[i], c = P0[i + 1], d = P0[Math.min(P0.length - 1, i + 2)];
      for (var t = 0; t < 1; t += 1 / (per || 8)) {
        var t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (j) { return 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3); }));
      }
    }
    out.push(P0[P0.length - 1]); return out;
  }
  // Penselstrøk: tykkest på midten, spiss i endene
  function brush(pts, W, H, w, pw) { return band(smooth(pts, W, H), function (f) { return w * Math.pow(Math.sin(Math.PI * f), pw || 0.45) + 0.5; }); }

  // 25 Fjell, penselstrøk: to fjellrygger tegnet med tykke, spisse strøk og skygge under toppene
  add('fjellpensel', 'Fjell, penselstrøk', function (o) {
    var W = o.len, H = W * 0.36, k = o.thick, w = 30 * k * W / 1500, d = '';
    d += brush([[0.01, 0.98], [0.12, 0.8], [0.22, 0.52], [0.3, 0.25], [0.36, 0.07], [0.41, 0.06], [0.47, 0.3], [0.55, 0.62], [0.63, 0.97]], W, H, w);
    d += brush([[0.5, 0.75], [0.58, 0.48], [0.66, 0.2], [0.7, 0.3], [0.73, 0.26], [0.79, 0.22], [0.85, 0.5], [0.92, 0.8], [0.99, 0.98]], W, H, w * 0.9);
    d += brush([[0.4, 0.09], [0.42, 0.25], [0.46, 0.38], [0.45, 0.5]], W, H, w * 1.3, 0.8);
    d += brush([[0.79, 0.24], [0.8, 0.42], [0.85, 0.62], [0.9, 0.8]], W, H, w * 0.8, 0.8);
    d += brush([[0.14, 0.78], [0.18, 0.8], [0.2, 0.9]], W, H, w * 0.8, 0.8);
    return svg(W, H, P(d, o.c1), o);
  });
  // 26 Fjell med skog: fjellkontur, trerekke og bakke-strøk
  add('fjellskog', 'Fjell med skog', function (o) {
    var W = o.len, H = W * 0.36, k = o.thick, w = 24 * k * W / 1500, d = '', rnd = rng(9);
    d += brush([[0.08, 0.7], [0.2, 0.55], [0.28, 0.42], [0.33, 0.35], [0.38, 0.43], [0.43, 0.36], [0.5, 0.18], [0.55, 0.08], [0.6, 0.16], [0.66, 0.32], [0.72, 0.4], [0.78, 0.36], [0.84, 0.48], [0.94, 0.68]], W, H, w, 0.3);
    d += brush([[0.55, 0.1], [0.53, 0.28], [0.5, 0.4], [0.46, 0.55]], W, H, w * 1.2, 0.7);
    d += brush([[0.6, 0.18], [0.63, 0.35], [0.68, 0.5], [0.7, 0.62]], W, H, w * 0.9, 0.7);
    d += brush([[0.33, 0.37], [0.35, 0.48], [0.31, 0.58]], W, H, w * 0.8, 0.7);
    d += brush([[0.79, 0.38], [0.81, 0.5], [0.86, 0.6]], W, H, w * 0.8, 0.7);
    // trær i grupper
    [[0.24, 0.4, 9], [0.47, 0.64, 10], [0.7, 0.8, 7]].forEach(function (g) {
      for (var i = 0; i < g[2]; i++) {
        var x = W * (g[0] + (g[1] - g[0]) * (i + rnd() * 0.5) / g[2]), th = H * (0.07 + rnd() * 0.08) * (1 - Math.abs(i / g[2] - 0.5)), tw = th * 0.32, y = H * 0.8;
        d += poly([[x, y - th], [x + tw * 0.5, y - th * 0.45], [x + tw * 0.3, y - th * 0.45], [x + tw * 0.65, y], [x - tw * 0.65, y], [x - tw * 0.3, y - th * 0.45], [x - tw * 0.5, y - th * 0.45]]);
      }
    });
    d += brush([[0.02, 0.86], [0.3, 0.81], [0.6, 0.8], [0.92, 0.84]], W, H, w * 1.3, 0.35);
    d += brush([[0.08, 0.92], [0.35, 0.88], [0.62, 0.9]], W, H, w, 0.4);
    d += brush([[0.42, 0.96], [0.66, 0.93], [0.88, 0.95]], W, H, w * 0.8, 0.4);
    return svg(W, H, P(d, o.c1), o);
  });
  // 27 Fjelltopper: tre spisse topper, fylt, med lyse snøfelt skåret ut
  add('fjelltopper', 'Fjelltopper', function (o) {
    var W = o.len, H = W * 0.3, rnd = rng(21), peaks = [[0.24, 0.22, 0.22], [0.48, 0.02, 0.26], [0.74, 0.15, 0.24]], sky = [], N = 240, holes = '';
    for (var i = 0; i <= N; i++) {
      var f = i / N, y = 1;
      peaks.forEach(function (pk) { var dx = Math.abs(f - pk[0]) / pk[2]; if (dx < 1) y = Math.min(y, pk[1] + (1 - pk[1]) * dx); });
      sky.push([f * W, y * H]);
    }
    var outline = poly(sky.concat([[W, H], [0, H]]));
    peaks.forEach(function (pk) {
      var tx = pk[0] * W, ty = pk[1] * H, h = (1 - pk[1]) * H, hw = pk[2] * W, pts = [[tx + hw * 0.02, ty + h * 0.05]];
      // snø på venstre side: tagget kant nedover
      for (var j = 1; j <= 6; j++) { var f = j / 6; pts.push([tx - hw * f * 0.42 + (j % 2 ? hw * 0.06 : 0), ty + h * (0.05 + f * 0.48) + (j % 2 ? -h * 0.04 : 0)]); }
      for (var m = 5; m >= 1; m--) { var g = m / 6; pts.push([tx - hw * g * 0.12 + (m % 2 ? hw * 0.05 : -hw * 0.03) * rnd(), ty + h * (0.1 + g * 0.5)]); }
      holes += poly(pts);
      var p2 = [[tx + hw * 0.06, ty + h * 0.12]];
      for (var q = 1; q <= 5; q++) { var e = q / 5; p2.push([tx + hw * (0.06 + e * 0.32) + (q % 2 ? hw * 0.05 : 0), ty + h * (0.12 + e * 0.55)]); }
      p2.push([tx + hw * 0.16, ty + h * 0.5], [tx + hw * 0.1, ty + h * 0.3]);
      holes += poly(p2);
    });
    return svg(W, H, '<path fill-rule="evenodd" d="' + outline + holes + '" fill="' + o.c1 + '"/>', o);
  });
  // 28 Sidestripe med fade: smal linje øverst og skrå blokker som blir smalere fremover
  add('mfade', 'Sidestripe med fade', function (o) {
    var L = o.len, k = o.thick, top = 10 * k, g = 8 * k, h = 52 * k, H = top + g + h, sk = h * 0.45, d = R(0, 0, L, top, o.c1), x = L, w = L * 0.36, gap = 9 * k, b = '';
    b += poly([[x - w, top + g], [x, top + g], [x - sk, H], [x - w - sk, H]]); x -= w + gap; w = L * 0.075;
    while (x > sk + 4 * k && w > 3 * k) { b += poly([[x - w, top + g], [x, top + g], [x - sk, H], [x - w - sk, H]]); x -= w + gap * (0.6 + w / (L * 0.075) * 0.4); w *= 0.8; }
    return svg(L, H, d + P(b, o.c1), o);
  });
  // 29 Sidestripe med skråkutt: bred stripe med skrå hakk som stikker opp bak, og smal linje under
  add('mkutt', 'Sidestripe med skråkutt', function (o) {
    var L = o.len, k = o.thick, t = 26 * k, h = 50 * k, g = 10 * k, line = 12 * k, H = t + h + g + line, sk = (t + h) * 0.7, n = 5, seg = L * 0.05, gap = 16 * k, x0 = L * 0.6, d = '';
    d += poly([[0, t], [L - sk * 0.6, t], [L - sk * 0.6 - h * 0.7, t + h], [0, t + h]]);
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (seg + gap), w = seg * (1 - i * 0.1);
      d += poly([[x + sk * 0.4, 0], [x + sk * 0.4 + w, 0], [x + w, t + 2 * k], [x, t + 2 * k]]);
    }
    d += poly([[0, t + h + g], [L - line, t + h + g], [L - line * 2.2, H], [0, H]]);
    return svg(L, H, P(d, o.c1), o);
  });
  // 30 Racing-splinter: skarpe, skrå splinter i lag (passer bak på dørene)
  add('splinter', 'Racing-splinter', function (o) {
    var L = o.len, H = L * 0.3, rnd = rng(17), a = -0.22, ca = Math.cos(a), sa = Math.sin(a), d1 = '', d2 = '', d3 = '';
    function rot(x, y, ox, oy) { return [ox + x * ca - y * sa, oy + x * sa + y * ca]; }
    function shard(ox, oy, len, w) {
      var n = 3 + Math.floor(rnd() * 3), top = [[0, 0]], bot = [];
      for (var i = 1; i <= n; i++) { var f = i / n; top.push([len * (f - 0.08), -w * (0.6 + 0.4 * Math.sin(f * 3)) * (1 - f * 0.7)]); top.push([len * f, -w * 0.25 * (1 - f)]); }
      for (var j = n; j >= 1; j--) { var e = j / n; bot.push([len * e * 0.9 - len * 0.05, w * 0.35 * (1 - e) + (j % 2 ? w * 0.15 : 0)]); }
      return poly(top.concat(bot).map(function (q) { return rot(q[0], q[1], ox, oy); }));
    }
    // stort hovedfelt fra venstre som spisser seg ut
    d1 += poly([[0, H * 0.62], [L * 0.3, H * 0.3], [L * 0.55, H * 0.08], [L * 0.42, H * 0.3], [L * 0.68, H * 0.2], [L * 0.4, H * 0.48], [L * 0.22, H * 0.7], [0, H * 0.98]]);
    for (var i = 0; i < 9; i++) d1 += shard(L * (0.25 + rnd() * 0.45), H * (0.55 + rnd() * 0.4), L * (0.25 + rnd() * 0.3), H * (0.05 + rnd() * 0.06));
    for (var j = 0; j < 6; j++) d2 += shard(L * (0.2 + rnd() * 0.5), H * (0.6 + rnd() * 0.35), L * (0.2 + rnd() * 0.3), H * (0.03 + rnd() * 0.05));
    for (var m = 0; m < 5; m++) d3 += shard(L * (0.35 + rnd() * 0.4), H * (0.5 + rnd() * 0.4), L * (0.15 + rnd() * 0.25), H * (0.02 + rnd() * 0.03));
    return svg(L, H, P(d1, o.c1) + P(d2, o.c2) + P(d3, '#4b4c4c'), o);
  });

  G.BKStripes = S;
})(typeof window !== 'undefined' ? window : globalThis);
