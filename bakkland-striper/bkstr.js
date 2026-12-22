/* Bakkland dekorstriper: knapp «Striper» i designverktøyet. Lager stripen som SVG (mål i mm)
   og legger den inn gjennom designverktøyets egen filopplasting (#dc-file), så farger,
   flytting, speilvending og bestilling virker som for andre motiver.
   Forhåndsvisningen viser stripen i riktig størrelse på kundens eget bakgrunnsbilde
   (bilen), eller på en tegnet bil når det ikke er lagt inn noe bilde. */
(function () {
  'use strict';
  var S = window.BKStripes;
  if (!S || window.BKSTR_UI) return;
  window.BKSTR_UI = true;
  var NS = 'http://www.w3.org/2000/svg';
  var COLORS = [
    ['070G Black', '#0d0e11'], ['010G White', '#e6e9ee'], ['031G Red', '#b0000d'], ['030G Dark red', '#900e16'],
    ['047G Orange red', '#d33100'], ['036G Light orange', '#ea6700'], ['021G Yellow', '#fec500'], ['020G Golden yellow', '#fbaa00'],
    ['050G Dark blue', '#1b2e5d'], ['052G Azure blue', '#005dab'], ['053G Light blue', '#0089c3'], ['062G Light green', '#00873c'],
    ['613G Forest green', '#005236'], ['073G Dark grey', '#4b4c4c'], ['090G Silver grey', '#9da3a9'], ['091G Gold', '#b99a55']
  ];
  var st = { id: S[0].id, c1: '#0d0e11', c2: '#b0000d', len: 150, thick: 1, flip: false };
  var pos = null; // stripens øvre venstre hjørne i forhåndsvisningen (cm), null = standardplass
  // Vis bare på bilen: finner lakken rundt et punkt på bildet (cm) og skjuler resten av stripen
  var clip = { on: true };
  // Felles for forhåndsvisningen og lerretet: punktet på objektet (andel av bildet) og følsomheten
  var OBJ_KEY = 'bkstr-objekt';
  var obj = (function () { try { return JSON.parse(localStorage.getItem(OBJ_KEY)) || {}; } catch (e) { return {}; } })();
  obj = { on: !!obj.on, seeds: obj.seeds || (obj.seed ? [obj.seed] : []), tol: obj.tol || 30 };
  function saveObj() { try { localStorage.setItem(OBJ_KEY, JSON.stringify({ on: obj.on, seeds: obj.seeds, tol: obj.tol })); } catch (e) {} }
  var DEF_SEED = { fx: 0.5, fy: 0.56 };
  function seedsOf() { return obj.seeds.length ? obj.seeds : [DEF_SEED]; }
  function skey(ss) { return ss.map(function (z) { return z.fx.toFixed(3) + ',' + z.fy.toFixed(3); }).join(';'); }
  function q(s, r) { return (r || document).querySelector(s); }
  function opts(o) { return { c1: o.c1, c2: o.c2, len: o.len * 10, thick: o.thick, flip: o.flip }; }
  function shape(id) { for (var i = 0; i < S.length; i++) if (S[i].id === id) return S[i]; return S[0]; }
  function sizeOf(svg) { var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg); return m ? { w: +m[1] / 10, h: +m[2] / 10 } : null; }
  // Mål slik designverktøyet ser dem (det legger litt luft rundt figuren)
  function realSize(svg) {
    try { var p = window.BakklandVectorColors && window.BakklandVectorColors.parse(svg); if (p && p.w > 0) return { w: p.w / 10, h: p.h / 10 }; } catch (e) {}
    return sizeOf(svg);
  }
  function cm(n) { return (Math.round(n * 10) / 10).toLocaleString('nb-NO') + ' cm'; }
  function inner(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }

  /* Kundens bakgrunnsbilde i designverktøyet: <image data-backdrop> i #dc-canvas, mål i cm */
  function backdrop() {
    var img = q('#dc-canvas [data-backdrop]');
    if (!img) return null;
    var href = img.getAttribute('href') || img.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
    var b = { href: href, x: +img.getAttribute('x'), y: +img.getAttribute('y'), w: +img.getAttribute('width'), h: +img.getAttribute('height') };
    return href && b.w > 0 && b.h > 0 ? b : null;
  }

  /* Tegnet bil sett fra siden, 450 × 150 cm (front til venstre) */
  // Designverktøyet tar maks 300 cm, og legger ~2 % luft rundt figuren
  var MAXCM = 294;
  var CAR = { w: 450, h: 150, stripeY: 96 };
  var CAR_SVG =
    '<path d="M5 118Q5 92 30 88L95 80Q130 50 175 40L300 38Q340 40 370 62L425 70Q445 74 445 95L445 118Q445 126 437 126L395 126A38 38 0 0 0 319 126L131 126A38 38 0 0 0 55 126L13 126Q5 126 5 118Z" fill="#dfe4e8" stroke="#7c8a95" stroke-width="1.5"/>' +
    '<path d="M138 78Q158 52 186 48L252 46L252 77Z" fill="#3a4651"/><path d="M262 46L302 45Q332 48 354 70L262 76Z" fill="#3a4651"/>' +
    '<path d="M257 46V124" stroke="#9aa6af" stroke-width="1.2"/><path d="M134 80V124" stroke="#9aa6af" stroke-width="1.2"/><path d="M360 72V124" stroke="#9aa6af" stroke-width="1.2"/>' +
    '<circle cx="93" cy="126" r="30" fill="#22272b"/><circle cx="93" cy="126" r="15" fill="#a9b2b9"/>' +
    '<circle cx="357" cy="126" r="30" fill="#22272b"/><circle cx="357" cy="126" r="15" fill="#a9b2b9"/>' +
    '<path d="M0 156H450" stroke="#c3ccd3" stroke-width="2"/>';

  /* Finner objektet (bilen) i bakgrunnsbildet: fyller utover fra et punkt så lenge fargen ligner,
     tetter små hull (refleksjoner, håndtak) og tar med alt som er helt omsluttet (vinduer, logoer).
     Kunden kan rette på resultatet med pensel («Tegn til» / «Visk ut»), som i tracingen i 3D-verktøyet.
     Endringene ligger i egne lag og beholdes når punktet eller følsomheten endres. */
  var detCache = {};
  function loadImg(href) {
    return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = bad; i.src = href; });
  }
  function photo(href) { // bildet i arbeidsstørrelse (maks 480 px bredt), med et fingeravtrykk som kjenner det igjen
    var key = 'p' + href.length + href.slice(-60);
    if (detCache[key]) return detCache[key];
    return (detCache[key] = loadImg(href).then(function (img) {
      var W = Math.min(480, img.naturalWidth || 480), H = Math.max(8, Math.round(W * (img.naturalHeight || 200) / (img.naturalWidth || 480)));
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var g = cv.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, W, H);
      var rgb = g.getImageData(0, 0, W, H).data;
      g.filter = 'blur(1px)'; g.drawImage(img, 0, 0, W, H); g.filter = 'none';
      var px = g.getImageData(0, 0, W, H).data, sum = 0;
      for (var k = 0; k < rgb.length; k += 97) sum = (sum * 31 + rgb[k]) % 1000000007;
      return { W: W, H: H, rgb: rgb, px: px, sig: W + 'x' + H + ':' + sum };
    }));
  }
  function colorFill(ph, fx, fy, tol) {
    var key = 'c' + ph.sig + ':' + fx.toFixed(3) + ':' + fy.toFixed(3) + ':' + tol;
    if (detCache[key]) return detCache[key];
    var W = ph.W, H = ph.H, px = ph.px, N = W * H, m = new Uint8Array(N);
    var sx = Math.min(W - 3, Math.max(2, Math.round(fx * W))), sy = Math.min(H - 3, Math.max(2, Math.round(fy * H)));
    var r = 0, gg = 0, b = 0, n = 0;
    for (var yy = sy - 2; yy <= sy + 2; yy++) for (var xx = sx - 2; xx <= sx + 2; xx++) { var k = (yy * W + xx) * 4; r += px[k]; gg += px[k + 1]; b += px[k + 2]; n++; }
    r /= n; gg /= n; b /= n;
    var far = tol * tol * 4.4, near = tol * tol * 0.25;
    function d2(i, R, G, B) { var k = i * 4, a = px[k] - R, c = px[k + 1] - G, e = px[k + 2] - B; return a * a + c * c + e * e; }
    var qu = new Int32Array(N), h = 0, t = 0, s0 = sy * W + sx;
    m[s0] = 1; qu[t++] = s0;
    while (h < t) {
      var i = qu[h++], x = i % W, k4 = i * 4, R = px[k4], G = px[k4 + 1], B = px[k4 + 2];
      var nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W];
      for (var j = 0; j < 4; j++) {
        var o = nb[j];
        if (o < 0 || o >= N || m[o]) continue;
        if (d2(o, R, G, B) < near && d2(o, r, gg, b) < far) { m[o] = 1; qu[t++] = o; }
      }
    }
    // Tett små hull: utvid og krymp igjen (kvadratisk, radius ca. 1 % av bredden)
    var rad = Math.max(2, Math.round(W / 90));
    function grow(src, val) {
      var a = new Uint8Array(N), c = new Uint8Array(N), x, y, j2;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var hit = !val; for (j2 = -rad; j2 <= rad; j2++) { var xx2 = x + j2; if (xx2 >= 0 && xx2 < W && src[y * W + xx2] === val) { hit = val; break; } }
        a[y * W + x] = hit ? 1 : 0;
      }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var hit2 = !val; for (j2 = -rad; j2 <= rad; j2++) { var yy2 = y + j2; if (yy2 >= 0 && yy2 < H && a[yy2 * W + x] === val) { hit2 = val; break; } }
        c[y * W + x] = hit2 ? 1 : 0;
      }
      return c;
    }
    m = grow(grow(m, 1), 0);
    // Fyll alt som ikke henger sammen med kanten av bildet (vinduer, merker, håndtak)
    var out = new Uint8Array(N); h = 0; t = 0;
    for (var e = 0; e < W; e++) { [e, (H - 1) * W + e].forEach(function (z) { if (!m[z] && !out[z]) { out[z] = 1; qu[t++] = z; } }); }
    for (var f = 0; f < H; f++) { [f * W, f * W + W - 1].forEach(function (z) { if (!m[z] && !out[z]) { out[z] = 1; qu[t++] = z; } }); }
    while (h < t) {
      var i2 = qu[h++], x2 = i2 % W, nb2 = [x2 > 0 ? i2 - 1 : -1, x2 < W - 1 ? i2 + 1 : -1, i2 - W, i2 + W];
      for (var j3 = 0; j3 < 4; j3++) { var o2 = nb2[j3]; if (o2 >= 0 && o2 < N && !m[o2] && !out[o2]) { out[o2] = 1; qu[t++] = o2; } }
    }
    var res = new Uint8Array(N), inside = 0;
    for (var p = 0; p < N; p++) if (!out[p]) { res[p] = 1; inside++; }
    // Lekker fyllingen ut over hele bildet, er det ikke noe objekt å bruke
    if (inside / N > 0.92) res = new Uint8Array(N);
    return (detCache[key] = res);
  }

  /* Bakgrunnen: fylles innover fra bildekantene så lenge fargen glir jevnt (fotobakgrunn, vegg, himmel).
     Det som er igjen, er kandidater til objektet. Høy følsomhet = strengere bakgrunn = mer objekt. */
  function background(ph, tol) {
    var key = 'b' + ph.sig + ':' + tol;
    if (detCache[key]) return detCache[key];
    var W = ph.W, H = ph.H, px = ph.px, N = W * H, bg = new Uint8Array(N), root = new Int32Array(N), qu = new Int32Array(N), h = 0, t = 0;
    var bt = Math.max(10, 78 - tol), near = (bt * 0.22) * (bt * 0.22), far = (bt * 1.1) * (bt * 1.1);
    function d2(a, b) { var i = a * 4, j = b * 4, x = px[i] - px[j], y = px[i + 1] - px[j + 1], z = px[i + 2] - px[j + 2]; return x * x + y * y + z * z; }
    function seed(z) { if (!bg[z]) { bg[z] = 1; root[z] = z; qu[t++] = z; } }
    for (var x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
    for (var y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
    while (h < t) {
      var i = qu[h++], cx = i % W, nb = [cx > 0 ? i - 1 : -1, cx < W - 1 ? i + 1 : -1, i - W, i + W];
      for (var k = 0; k < 4; k++) {
        var o = nb[k];
        if (o < 0 || o >= N || bg[o]) continue;
        if (d2(o, i) < near && d2(o, root[i]) < far) { bg[o] = 1; root[o] = root[i]; qu[t++] = o; }
      }
    }
    // Bare til hjelp når bakgrunnen er rolig og ensartet (fotovegg, garasjevegg, himmel)
    var n = 0, sr = 0, sg = 0, sb = 0, qq = 0;
    for (var p = 0; p < N; p += 3) if (bg[p]) { var j = p * 4; sr += px[j]; sg += px[j + 1]; sb += px[j + 2]; qq += px[j] * px[j] + px[j + 1] * px[j + 1] + px[j + 2] * px[j + 2]; n++; }
    var sd = n ? Math.sqrt(Math.max(0, qq / n - (sr * sr + sg * sg + sb * sb) / (n * n))) : 999;
    bg.calm = n * 3 / N > 0.3 && sd < 30;
    return (detCache[key] = bg);
  }
  // Den sammenhengende delen som ikke er bakgrunn, rundt punktet, med hull fylt
  function bgObject(ph, fx, fy, tol) {
    var key = 'o' + ph.sig + ':' + fx.toFixed(3) + ':' + fy.toFixed(3) + ':' + tol;
    if (detCache[key] !== undefined) return detCache[key];
    var W = ph.W, H = ph.H, N = W * H, bg = background(ph, tol);
    var sx = Math.min(W - 1, Math.max(0, Math.round(fx * W))), sy = Math.min(H - 1, Math.max(0, Math.round(fy * H))), s0 = sy * W + sx;
    if (!bg.calm || bg[s0]) return (detCache[key] = null);
    var m = new Uint8Array(N), qu = new Int32Array(N), h = 0, t = 0;
    m[s0] = 1; qu[t++] = s0;
    while (h < t) {
      var i = qu[h++], cx = i % W, nb = [cx > 0 ? i - 1 : -1, cx < W - 1 ? i + 1 : -1, i - W, i + W];
      for (var k = 0; k < 4; k++) { var o = nb[k]; if (o >= 0 && o < N && !bg[o] && !m[o]) { m[o] = 1; qu[t++] = o; } }
    }
    // Rører delen store deler av bildekanten, er bakgrunnen for urolig til at dette er til hjelp
    // (kantpikslene selv er alltid bakgrunn, så sjekk en ring litt inn i bildet)
    var edge = 0, R = 3;
    for (var x = 0; x < W; x++) edge += m[R * W + x] + m[(H - 1 - R) * W + x];
    for (var y = 0; y < H; y++) edge += m[y * W + R] + m[y * W + W - 1 - R];
    if (t / N > 0.8 || edge > (W + H) * 0.12) return (detCache[key] = null);
    // Fyll hull (alt som ikke når bildekanten uten å krysse delen)
    var out = new Uint8Array(N); h = 0; t = 0;
    function s2(z) { if (!m[z] && !out[z]) { out[z] = 1; qu[t++] = z; } }
    for (x = 0; x < W; x++) { s2(x); s2((H - 1) * W + x); }
    for (y = 0; y < H; y++) { s2(y * W); s2(y * W + W - 1); }
    while (h < t) {
      var i2 = qu[h++], c2 = i2 % W, nb2 = [c2 > 0 ? i2 - 1 : -1, c2 < W - 1 ? i2 + 1 : -1, i2 - W, i2 + W];
      for (var k2 = 0; k2 < 4; k2++) { var o2 = nb2[k2]; if (o2 >= 0 && o2 < N && !m[o2] && !out[o2]) { out[o2] = 1; qu[t++] = o2; } }
    }
    var res = new Uint8Array(N);
    for (var p = 0; p < N; p++) res[p] = out[p] ? 0 : 1;
    return (detCache[key] = res);
  }
  // Objektet: for hvert punkt både fargefyllingen fra lakken og delen som skiller seg fra bakgrunnen
  function autoMask(ph, seeds, tol) {
    var key = 'a' + ph.sig + ':' + skey(seeds) + ':' + tol;
    if (detCache[key]) return detCache[key];
    var N = ph.W * ph.H, m = new Uint8Array(N);
    seeds.forEach(function (z) {
      var a = colorFill(ph, z.fx, z.fy, tol), b = bgObject(ph, z.fx, z.fy, tol);
      for (var i = 0; i < N; i++) if (a[i] || (b && b[i])) m[i] = 1;
    });
    return (detCache[key] = m);
  }

  /* Penselendringer: 1 = tegnet til, 2 = visket ut. Lagres per bilde (fingeravtrykk). */
  var ED_KEY = 'bkstr-objekt-pensel', edits = null;
  function loadEdits(ph) {
    if (edits && edits.sig === ph.sig) return edits;
    edits = { sig: ph.sig, e: new Uint8Array(ph.W * ph.H), ver: 0 };
    try {
      var sv = JSON.parse(localStorage.getItem(ED_KEY));
      if (sv && sv.sig === ph.sig) { // lengdekodet: verdi,antall,verdi,antall …
        var a = sv.rle, at = 0;
        for (var k = 0; k < a.length; k += 2) { edits.e.fill(a[k], at, at + a[k + 1]); at += a[k + 1]; }
      }
    } catch (err) {}
    return edits;
  }
  function saveEdits() {
    if (!edits) return;
    var e = edits.e, rle = [], k = 0;
    while (k < e.length) { var v = e[k], n = 1; while (k + n < e.length && e[k + n] === v) n++; rle.push(v, n); k += n; }
    try { localStorage.setItem(ED_KEY, JSON.stringify({ sig: edits.sig, rle: rle })); } catch (err) {}
  }
  function finalMask(ph, auto) {
    var ed = loadEdits(ph), N = ph.W * ph.H, m = new Uint8Array(N);
    for (var i = 0; i < N; i++) m[i] = ed.e[i] === 2 ? 0 : (ed.e[i] === 1 || auto[i]) ? 1 : 0;
    return m;
  }
  function tolOf(sens) { return 6 + sens * 6; }       // følsomhet 1–10
  function sensOf(tol) { return Math.max(1, Math.min(10, Math.round((tol - 6) / 6))); }
  // Svar: maskebilder (hvitt på objektet / hvitt utenfor), eller null når det ikke er noe objekt
  var maskCache = {};
  function findCar(href, seeds, tol) {
    return photo(href).then(function (ph) {
      var ed = loadEdits(ph), key = ph.sig + ':' + skey(seeds) + ':' + tol + ':' + ed.ver;
      if (maskCache[key]) return maskCache[key];
      var m = finalMask(ph, autoMask(ph, seeds, tol)), N = ph.W * ph.H, inside = 0;
      var cv = document.createElement('canvas'); cv.width = ph.W; cv.height = ph.H;
      var g = cv.getContext('2d'), id = g.createImageData(ph.W, ph.H), d = id.data;
      for (var p = 0; p < N; p++) { var v = m[p] ? 255 : 0; if (v) inside++; d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; d[p * 4 + 3] = 255; }
      if (inside / N < 0.005 || inside / N > 0.98) return (maskCache[key] = null);
      g.putImageData(id, 0, 0);
      var res = { href: cv.toDataURL('image/png'), share: inside / N };
      for (p = 0; p < N * 4; p += 4) { d[p] = d[p + 1] = d[p + 2] = 255 - d[p]; }
      g.putImageData(id, 0, 0);
      res.inv = cv.toDataURL('image/png');
      return (maskCache[key] = res);
    }).catch(function () { return null; });
  }

  /* Vinduet «Juster objektet»: bildet med det valgte området i blått. Trykk på objektet for å velge det,
     tegn til eller visk ut med fingeren, stor/liten pensel, følsomhet, angre og nullstill. */
  var ed = { dlg: null, mode: 'pick', big: false, zoom: 1, undo: [], done: null, ph: null, href: null, seed: null, tol: 30 };
  function openEditor(done) {
    var bd = backdrop();
    if (!bd) return;
    if (!ed.dlg) buildEditor();
    ed.done = done || null; ed.href = bd.href; ed.seeds = obj.seeds.slice(); ed.tol = obj.tol; ed.undo = []; ed.zoom = 1; ed.mode = obj.seeds.length ? null : 'pick';
    ed.ph = null; edRender();
    ed.dlg.showModal();
    photo(bd.href).then(function (ph) { ed.ph = ph; ed.orig = loadEdits(ph).e.slice(); edRender(); });
  }
  function buildEditor() {
    var d = ed.dlg = document.createElement('dialog');
    d.className = 'bkobj-ed'; d.setAttribute('aria-label', 'Juster objektet');
    d.innerHTML = '<div class="bkobj-ed-head"><button type="button" data-e="cancel">Avbryt</button><h3>Juster objektet</h3><button type="button" data-e="ok" class="on">Ferdig</button></div>' +
      '<div class="bkobj-ed-stage"><canvas></canvas></div>' +
      '<p class="bkobj-ed-msg" role="status"></p>' +
      '<div class="bkobj-ed-tools">' +
      '<div class="bkobj-ed-row"><button type="button" data-m="pick">👆 Velg objekt</button><button type="button" data-m="add">✏️ Tegn til</button><button type="button" data-m="del">🧽 Visk ut</button><button type="button" data-e="size">Pensel: liten</button><button type="button" data-e="zoom">🔍 1×</button></div>' +
      '<div class="bkobj-ed-row"><button type="button" data-e="undo">↶ Angre</button><button type="button" data-e="reset">Nullstill</button>' +
      '<label>Følsomhet <input type="range" min="1" max="10" step="1"> <span></span></label></div></div>';
    document.body.appendChild(d);
    var cv = q('canvas', d), sens = q('input', d);
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) ed.mode = ed.mode === b.dataset.m ? null : b.dataset.m;
      var a = b.dataset.e;
      if (a === 'size') ed.big = !ed.big;
      if (a === 'zoom') { var st0 = q('.bkobj-ed-stage', d), cx = (st0.scrollLeft + st0.clientWidth / 2) / ed.zoom, cy = (st0.scrollTop + st0.clientHeight / 2) / ed.zoom;
        ed.zoom = ed.zoom >= 3 ? 1 : ed.zoom + 1; edRender(); st0.scrollLeft = cx * ed.zoom - st0.clientWidth / 2; st0.scrollTop = cy * ed.zoom - st0.clientHeight / 2; return; }
      if (a === 'undo' && ed.undo.length) { var u = ed.undo.pop(); edits.e = u.e; ed.seeds = u.seeds; ed.tol = u.tol; edits.ver++; }
      if (a === 'reset' && edits) { pushUndo(); edits.e = new Uint8Array(edits.e.length); ed.seeds = []; ed.tol = 30; ed.mode = 'pick'; edits.ver++; }
      if (a === 'cancel') { d.close(); return; }
      if (a === 'ok') {
        obj.seeds = ed.seeds.length ? ed.seeds : [DEF_SEED]; obj.tol = ed.tol; obj.on = true; saveObj(); saveEdits(); ed.saved = true; d.close();
        cover = null; paintCover(); if (ed.done) ed.done(); return;
      }
      edRender();
    });
    sens.addEventListener('input', function () { q('label span', d).textContent = sens.value; });
    sens.addEventListener('change', function () { pushUndo(); ed.tol = tolOf(+sens.value); edRender(); });
    function pt(e) { var r = cv.getBoundingClientRect(); return { fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height }; }
    var painting = false, raf = 0;
    var last = null;
    function dab(cx, cy, rr, v) {
      var W = ed.ph.W, H = ed.ph.H;
      for (var y = Math.max(0, Math.floor(cy - rr)); y <= Math.min(H - 1, Math.ceil(cy + rr)); y++)
        for (var x = Math.max(0, Math.floor(cx - rr)); x <= Math.min(W - 1, Math.ceil(cx + rr)); x++)
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rr * rr) edits.e[y * W + x] = v;
    }
    function paint(e, first) {
      if (!ed.ph) return;
      var p = pt(e), W = ed.ph.W, H = ed.ph.H, cx = p.fx * W, cy = p.fy * H, rr = W * (ed.big ? 0.035 : 0.012), v = ed.mode === 'add' ? 1 : 2;
      // Fyll inn mellom punktene, så raske strøk blir sammenhengende
      if (!first && last) { var dx = cx - last.x, dy = cy - last.y, n = Math.ceil(Math.hypot(dx, dy) / Math.max(1, rr / 2)); for (var k = 1; k < n; k++) dab(last.x + dx * k / n, last.y + dy * k / n, rr, v); }
      dab(cx, cy, rr, v); last = { x: cx, y: cy };
      edits.ver++;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; edRender(); });
    }
    // Én finger tegner (eller flytter bildet når ingen pensel er valgt), to fingre flytter alltid bildet
    var fingers = {}, pan = null, stage = q('.bkobj-ed-stage', d);
    function count() { return Object.keys(fingers).length; }
    function mid() { var x = 0, y = 0, n = 0; for (var k in fingers) { x += fingers[k].x; y += fingers[k].y; n++; } return { x: x / n, y: y / n }; }
    cv.addEventListener('pointerdown', function (e) {
      if (!ed.ph) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (count() >= 2 || !ed.mode) {
        if (painting) { painting = false; var u = ed.undo.pop(); if (u) { edits.e = u.e; edits.ver++; edRender(); } }
        pan = { m: mid(), l: stage.scrollLeft, t: stage.scrollTop }; return;
      }
      if (ed.mode === 'pick') { pushUndo(); ed.seeds = ed.seeds.concat([pt(e)]); edRender(); return; }
      painting = true; pushUndo(); paint(e, true);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!fingers[e.pointerId]) return;
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pan) { var m = mid(); stage.scrollLeft = pan.l - (m.x - pan.m.x); stage.scrollTop = pan.t - (m.y - pan.m.y); return; }
      if (painting) paint(e);
    });
    function end(e) {
      delete fingers[e.pointerId];
      if (pan && count() === 0) pan = null; else if (pan) pan = { m: mid(), l: stage.scrollLeft, t: stage.scrollTop };
      if (painting) { painting = false; edRender(); }
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    // Avbryt (knapp eller Esc): tilbake til slik det var da vinduet ble åpnet
    d.addEventListener('close', function () { if (!ed.saved && ed.orig && edits) { edits.e = ed.orig; edits.ver++; } ed.saved = false; });
  }
  // Bildet så stort som plassen tillater (også større enn arbeidsstørrelsen), uten å endre formen
  function fitCanvas() {
    var cv = q('canvas', ed.dlg), st = q('.bkobj-ed-stage', ed.dlg);
    if (!cv.width) return;
    var maxW = st.clientWidth - 16, maxH = window.innerHeight * (window.innerWidth < 700 ? 0.5 : 0.62);
    var k = Math.min(maxW / cv.width, maxH / cv.height) * ed.zoom;
    // Når man zoomer, beholder bildeflaten høyden den hadde, så knappene ikke flytter seg
    if (ed.zoom === 1) { st.style.height = ''; st.style.flex = ''; ed.stageH = st.clientHeight; }
    else { st.style.height = (ed.stageH || Math.ceil(Math.min(maxH, cv.height * k / ed.zoom) + 16)) + 'px'; st.style.flex = 'none'; }
    cv.style.width = Math.floor(cv.width * k) + 'px'; cv.style.height = Math.floor(cv.height * k) + 'px';
  }
  window.addEventListener('resize', function () { if (ed.dlg && ed.dlg.open) fitCanvas(); });
  function pushUndo() { if (!edits) return; ed.undo.push({ e: edits.e.slice(), seeds: ed.seeds.slice(), tol: ed.tol }); if (ed.undo.length > 30) ed.undo.splice(1, 1); }
  function edRender() {
    var d = ed.dlg, cv = q('canvas', d), msg = q('.bkobj-ed-msg', d);
    [].forEach.call(d.querySelectorAll('[data-m]'), function (b) { b.setAttribute('aria-pressed', String(ed.mode === b.dataset.m)); });
    q('[data-e=size]', d).textContent = 'Pensel: ' + (ed.big ? 'stor' : 'liten');
    q('[data-e=undo]', d).disabled = !ed.undo.length;
    var sens = q('input', d); sens.value = sensOf(ed.tol); q('label span', d).textContent = sens.value;
    cv.style.touchAction = 'none'; cv.style.cursor = ed.mode ? 'crosshair' : 'grab';
    q('[data-e=zoom]', d).textContent = '🔍 ' + ed.zoom + '×';
    var ph = ed.ph;
    if (!ph) { msg.textContent = 'Leser bildet …'; return; }
    var seeds = ed.seeds.length ? ed.seeds : [DEF_SEED], auto = autoMask(ph, seeds, ed.tol), m = finalMask(ph, auto), W = ph.W, H = ph.H, N = W * H, rgb = ph.rgb;
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), id = g.createImageData(W, H), px = id.data, inside = 0;
    for (var i = 0; i < N; i++) {
      var r = rgb[i * 4], gg = rgb[i * 4 + 1], b = rgb[i * 4 + 2];
      if (m[i]) {
        inside++;
        var x = i % W, edge = (x > 0 && !m[i - 1]) || (x < W - 1 && !m[i + 1]) || (i >= W && !m[i - W]) || (i < N - W && !m[i + W]);
        if (edge) { r = 10; gg = 80; b = 220; } else { r = r * 0.55 + 31 * 0.45; gg = gg * 0.55 + 111 * 0.45; b = b * 0.55 + 235 * 0.45; }
      } else { r *= 0.75; gg *= 0.75; b *= 0.75; }
      px[i * 4] = r; px[i * 4 + 1] = gg; px[i * 4 + 2] = b; px[i * 4 + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    fitCanvas();
    // Punktet som er valgt
    if (ed.seeds.length) ed.seeds.forEach(function (z) { g.beginPath(); g.arc(z.fx * W, z.fy * H, Math.max(4, W / 80), 0, 7); g.lineWidth = 2; g.strokeStyle = '#fff'; g.fillStyle = '#f59e0b'; g.fill(); g.stroke(); });
    var hint = ed.mode === 'pick' ? (ed.seeds.length ? 'Mangler en del? Trykk der også. «Angre» fjerner siste trykk, «Nullstill» starter på nytt.' : 'Trykk på objektet (for eksempel lakken på bilen).') : ed.mode === 'add' ? 'Mal over det som mangler.' : ed.mode === 'del' ? 'Mal over det som ikke hører med.' :
      'Det blå er objektet. Mangler noe? Skru opp følsomheten eller bruk «Tegn til». Er noe med som ikke skal? Bruk «Visk ut».';
    if (ed.zoom > 1) hint += ed.mode ? ' Flytt bildet med to fingre.' : ' Dra for å flytte bildet.';
    msg.textContent = (inside / N < 0.005 ? 'Ingenting er valgt ennå. ' : '') + hint;
  }

  var dlg = null, prev = null, layer = null, drag = null;
  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'bkstr';
    dlg.setAttribute('aria-label', 'Dekorstriper');
    var sw = function (key) {
      return '<div class="bkstr-colors" role="radiogroup" data-key="' + key + '">' + COLORS.map(function (c) {
        return '<button type="button" role="radio" data-hex="' + c[1] + '" title="Oracal 651 ' + c[0] + '" aria-label="' + c[0] + '"><i style="background:' + c[1] + '"></i></button>';
      }).join('') + '</div>';
    };
    dlg.innerHTML = '<div class="bkstr-head"><h3>Dekorstriper</h3><button type="button" class="bkstr-x" aria-label="Lukk">×</button></div>' +
      '<div class="bkstr-body">' +
      '<div class="bkstr-stage"><svg class="bkstr-prev" xmlns="' + NS + '" role="img" aria-label="Forhåndsvisning på bilen"></svg>' +
      '<p class="bkstr-note" role="status"></p>' +
      '<div class="bkstr-clip" hidden><label class="bkstr-chk"><input type="checkbox" data-c="on"> Vis bare på bilen</label>' +
      '<button type="button" class="bkstr-pickbtn">Juster bilen …</button></div></div>' +
      '<div class="bkstr-pick"><p class="bkstr-lbl">1. Velg stripe</p><div class="bkstr-grid" role="radiogroup" aria-label="Velg stripe"></div></div>' +
      '<div class="bkstr-side"><p class="bkstr-lbl">2. Tilpass</p>' +
      '<label>Lengde <output data-o="len"></output><input type="range" min="20" max="290" step="5" data-f="len"></label>' +
      '<label>Kraftighet <output data-o="thick"></output><input type="range" min="0.4" max="2" step="0.05" data-f="thick"></label>' +
      '<label class="bkstr-chk"><input type="checkbox" data-f="flip"> Speilvend (pek andre veien)</label>' +
      '<p class="bkstr-lbl">Farge 1</p>' + sw('c1') + '<p class="bkstr-lbl">Farge 2 <small>(velg samme farge for én farge)</small></p>' + sw('c2') +
      '</div></div><div class="bkstr-foot"><p class="bkstr-size"></p><button type="button" class="bkstr-cancel">Avbryt</button><button type="button" class="bkstr-add">Legg til i designet</button></div>';
    document.body.appendChild(dlg);
    prev = q('.bkstr-prev', dlg);
    var grid = q('.bkstr-grid', dlg);
    S.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.id = s.id; b.setAttribute('role', 'radio'); b.title = s.name;
      b.innerHTML = '<span class="bkstr-th"></span><span class="bkstr-nm">' + s.name + '</span>';
      grid.appendChild(b);
    });
    grid.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st.id = b.dataset.id; render(); } });
    dlg.addEventListener('click', function (e) {
      var c = e.target.closest('.bkstr-colors button');
      if (c) { st[c.parentNode.dataset.key] = c.dataset.hex; render(true); }
      if (e.target.closest('.bkstr-x,.bkstr-cancel')) dlg.close();
      if (e.target.closest('.bkstr-add')) add();
      if (e.target.closest('.bkstr-pickbtn')) { clip.on = true; openEditor(function () { render(); }); }
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('change', function (e) {
      var c = e.target.dataset.c; if (!c) return;
      if (c === 'on') clip.on = e.target.checked;
      render();
    });
    dlg.addEventListener('input', function (e) {
      var f = e.target.dataset.f; if (!f) return;
      st[f] = f === 'flip' ? e.target.checked : Number(e.target.value);
      render();
    });
    // Dra stripen rundt på bilen i forhåndsvisningen
    function pt(e) { var p = prev.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(prev.getScreenCTM().inverse()); }
    prev.addEventListener('pointerdown', function (e) {
      if (!layer || !e.target.closest('.bkstr-stripe')) return;
      var p = pt(e), cur = layer.dataset;
      drag = { dx: p.x - +cur.x, dy: p.y - +cur.y };
      prev.setPointerCapture(e.pointerId); e.preventDefault();
    });
    prev.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var p = pt(e);
      pos = { x: p.x - drag.dx, y: p.y - drag.dy };
      place();
    });
    function end() { drag = null; }
    prev.addEventListener('pointerup', end); prev.addEventListener('pointercancel', end);
  }

  // Plasser stripen i forhåndsvisningen (mål i cm)
  var view = null;
  function place() {
    if (!layer || !view) return;
    var x = pos ? pos.x : view.x + (view.w - view.sw) / 2, y = pos ? pos.y : view.defY - view.sh / 2;
    layer.dataset.x = x; layer.dataset.y = y;
    [].forEach.call(prev.querySelectorAll('.bkstr-stripe'), function (l) { l.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(0.1)'); });
  }

  function render(thumbs) {
    var o = opts(st);
    [].forEach.call(dlg.querySelectorAll('.bkstr-grid button'), function (b) {
      b.setAttribute('aria-checked', String(b.dataset.id === st.id));
      // Kortere og kraftigere variant i kortet, så formen synes tydelig
      if (thumbs || !b.dataset.done) { q('.bkstr-th', b).innerHTML = shape(b.dataset.id).make({ c1: st.c1, c2: st.c2, len: 560, thick: 1.15, flip: false }); b.dataset.done = 1; }
    });
    [].forEach.call(dlg.querySelectorAll('.bkstr-colors button'), function (b) { b.setAttribute('aria-checked', String(st[b.parentNode.dataset.key] === b.dataset.hex)); });
    q('[data-f=len]', dlg).value = st.len; q('[data-f=thick]', dlg).value = st.thick; q('[data-f=flip]', dlg).checked = st.flip;
    q('[data-o=len]', dlg).textContent = st.len + ' cm';
    q('[data-o=thick]', dlg).textContent = Math.round(st.thick * 100) + ' %';
    var svg = shape(st.id).make(o), sz = sizeOf(svg), bd = backdrop();

    // Forhåndsvisning: kundens bilde eller den tegnede bilen, med stripen i riktig målestokk
    var bg, note;
    if (bd) {
      var pad = Math.max(bd.w, sz.w) * 0.02;
      view = { x: bd.x - pad, y: bd.y - pad, w: bd.w + 2 * pad, h: bd.h + 2 * pad, defY: bd.y + bd.h * 0.62 };
      bg = '<image href="' + bd.href.replace(/"/g, '&quot;') + '" x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '" preserveAspectRatio="none"/>';
      note = 'Vist på bildet ditt i riktig størrelse. Dra stripen dit du vil ha den, så havner den der i designet.';
    } else {
      var extra = Math.max(0, sz.w - CAR.w) / 2 + 15;
      view = { x: -extra, y: -10, w: CAR.w + 2 * extra, h: CAR.h + 20, defY: CAR.stripeY };
      bg = CAR_SVG;
      note = 'Vist på en bil på 4,5 m. Last opp bilde av din egen bil under «Bakgrunnsbilde» for å se stripen på den.';
    }
    view.sw = sz.w; view.sh = sz.h;
    if (pos && (pos.x > view.x + view.w || pos.y > view.y + view.h || pos.x + sz.w < view.x || pos.y + sz.h < view.y)) pos = null;
    prev.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h);
    var body = inner(svg), box = q('.bkstr-clip', dlg);
    box.hidden = !bd;
    q('[data-c=on]', dlg).checked = clip.on;
    if (bd && clip.on) {
      // Stripen svakt over alt, og helt synlig bare der bilen er
      prev.innerHTML = bg + '<defs><mask id="bkstr-m" maskUnits="userSpaceOnUse" x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '"><rect x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '" fill="#fff"/></mask></defs>' +
        '<g class="bkstr-stripe bkstr-ghost" opacity="0.35">' + body + '</g><g mask="url(#bkstr-m)"><g class="bkstr-stripe">' + body + '</g></g>';
      var seeds = seedsOf(), want = bd.href + skey(seeds) + obj.tol + ':' + (edits ? edits.ver : 0);
      prev.dataset.want = want;
      findCar(bd.href, seeds, obj.tol).then(function (res) {
        if (prev.dataset.want !== want) return;
        var mk = q('#bkstr-m', prev);
        if (res && mk) mk.innerHTML = '<image href="' + res.href + '" x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '" preserveAspectRatio="none"/>';
        q('.bkstr-note', dlg).textContent = res ? 'Stripen vises bare på bilen. Er feil del valgt, trykk «Juster bilen».'
          : 'Fant ikke bilen tydelig i bildet. Trykk «Juster bilen» og velg den.';
      });
    } else {
      prev.innerHTML = bg + '<g class="bkstr-stripe">' + body + '</g>';
    }
    layer = prev.querySelectorAll('.bkstr-stripe');
    layer = layer[layer.length - 1];
    [].forEach.call(prev.querySelectorAll('.bkstr-stripe'), function (l) { l.style.cursor = 'move'; });
    place();
    q('.bkstr-note', dlg).textContent = note;
    q('.bkstr-size', dlg).textContent = sz ? 'Ferdig mål: ' + cm(sz.w) + ' × ' + cm(sz.h) + (sz.w > MAXCM || sz.h > MAXCM ? ' – for stort, gjør stripen kortere' : '') : '';
    q('.bkstr-add', dlg).disabled = !!(sz && (sz.w > MAXCM || sz.h > MAXCM));
  }
  function setNum(inp, v) {
    var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(inp, String(Math.round(v * 10) / 10));
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function add() {
    var s = shape(st.id), svg = s.make(opts(st)), sz = sizeOf(svg), real = realSize(svg), inp = document.getElementById('dc-file');
    if (!inp) { alert('Fant ikke designverktøyet. Last siden på nytt og prøv igjen.'); return; }
    if (real.w > 300) { var k = 300 / real.w; real = { w: 300, h: real.h * k }; }
    var bd = backdrop(), at = bd && layer ? { x: +layer.dataset.x, y: +layer.dataset.y } : null;
    var file = new File([svg], s.name + '.svg', { type: 'image/svg+xml' }), dt = new DataTransfer();
    dt.items.add(file); inp.files = dt.files;
    dlg.close();
    var status = document.getElementById('dc-status');
    if (status) status.textContent = '';
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    // Når verktøyet melder «Elementet er lagt til»: sett riktig bredde (nye elementer starter på 6 cm)
    // og flytt stripen dit kunden la den på bilen i forhåndsvisningen.
    var tries = 0;
    (function wait() {
      var t = status ? status.textContent : '', w = document.getElementById('dc-width'), lock = document.getElementById('dc-proportions');
      if (!/lagt til/i.test(t) || !w) { if (tries++ < 80 && (!t || /Leser|kontroll/i.test(t))) setTimeout(wait, 150); return; }
      if (lock && !lock.checked) { lock.checked = true; lock.dispatchEvent(new Event('change', { bubbles: true })); }
      // Panelet tegnes på nytt etter hver endring, så feltene hentes på nytt mellom hvert steg
      var el = function (id) { return document.getElementById(id); };
      var steps = [function () { setNum(el('dc-width'), real.w); }];
      if (at) steps.push(function () { setNum(el('dc-x'), at.x - (real.w - sz.w) / 2); }, function () { setNum(el('dc-y'), at.y - (real.h - sz.h) / 2); });
      steps.push(function () {
        var wi = el('dc-width');
        if (wi && Math.abs(parseFloat(String(wi.value).replace(',', '.')) - real.w) > 0.5) setNum(wi, real.w);
        if (status) status.textContent = s.name + ' er lagt til, ' + cm(sz.w) + ' lang. Flytt den på plass, eller dra i hjørnene for å endre størrelsen.';
      });
      (function next() { var f = steps.shift(); if (!f) return; try { f(); } catch (e) {} setTimeout(next, 120); })();
    })();
  }
  function open() { if (!dlg) build(); pos = null; if (obj.on) clip.on = true; render(true); dlg.showModal(); }
  window.BakklandStripes = { open: open };

  /* «Design bare på objektet»: et valg under Bakgrunnsbilde. Legger en kopi av bakgrunnsbildet over
     designet, men bare utenfor objektet, så tekst, motiver og striper ser ut til å ligge bare på
     objektet. Endrer ingenting i selve designet eller bestillingen; det er bare visningen. */
  var cover = null; // { key, res }
  function bar() { return q('#designComposer .dc-backdrop-bar'); }
  function objStatus(t) { var el = q('.bkobj-status'); if (el) el.textContent = t || ''; }
  function syncBar() {
    var b = bar(); if (!b) return;
    var on = q('[data-bkobj=on]', b);
    if (!on) return;
    on.checked = obj.on;
    q('.bkobj-more', b).hidden = !obj.on;
  }
  function injectBar() {
    var b = bar(); if (!b || q('[data-bkobj=on]', b)) return;
    var w = document.createElement('div'); w.className = 'bkobj';
    w.innerHTML = '<label class="bkobj-chk"><input type="checkbox" data-bkobj="on"> Vis designet bare på objektet</label>' +
      '<span class="bkobj-more"><button type="button" data-bkobj="edit">Juster objektet …</button></span>' +
      '<span class="bkobj-status" role="status"></span>';
    var hint = q('.dc-bd-hint', b); hint ? b.insertBefore(w, hint) : b.appendChild(w);
    w.addEventListener('change', function (e) {
      if (e.target.dataset.bkobj !== 'on') return;
      obj.on = e.target.checked; saveObj(); syncBar(); paintCover();
      if (obj.on && !obj.seeds.length) openEditor(function () { syncBar(); toast('Designet vises nå bare på objektet.'); });
    });
    w.addEventListener('click', function (e) {
      if (!e.target.closest('[data-bkobj=edit]')) return;
      openEditor(function () { syncBar(); toast('Designet vises nå bare på objektet.'); });
    });
    syncBar();
  }
  // Nytt bilde: start med standardpunktet igjen
  document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('[data-bd-file]')) { obj.seeds = []; saveObj(); } }, true);
  function toast(t) {
    var host = q('#designComposer'); if (!host) return;
    var b = document.createElement('div'); b.className = 'bkobj-banner'; b.setAttribute('role', 'status'); b.textContent = t;
    host.appendChild(b); setTimeout(function () { b.remove(); }, 2800);
  }
  function placeCover() {
    var cv = q('#dc-canvas'); if (!cv) return;
    var old = q('[data-bkobj-cover]', cv);
    var img = obj.on && cover && cover.res && q('[data-backdrop]', cv);
    if (!img) { if (old) old.remove(); return; }
    var href = img.getAttribute('href'), a = ['x', 'y', 'width', 'height'].map(function (k) { return img.getAttribute(k); });
    var key = href.length + href.slice(-40) + a.join(',');
    if (old && old.dataset.key === key + cover.key) {
      // Hold dekket rett over det siste elementet, under markeringen
      var els = cv.querySelectorAll('[data-element]'), last = els[els.length - 1];
      if (last && old.previousElementSibling !== last) last.after(old);
      return;
    }
    if (old) old.remove();
    var g = placeCover.node && placeCover.node.dataset.key === key + cover.key ? placeCover.node : null;
    if (!g) {
    g = placeCover.node = document.createElementNS(NS, 'g');
    g.setAttribute('data-workspace-ui', 'true'); g.setAttribute('pointer-events', 'none'); g.setAttribute('data-bkobj-cover', '');
    g.dataset.key = key + cover.key;
    var at = 'x="' + a[0] + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '" preserveAspectRatio="none"';
    g.innerHTML = '<defs><mask id="bkobj-m" maskUnits="userSpaceOnUse" ' + at.replace(' preserveAspectRatio="none"', '') + '><image href="' + cover.res.inv + '" ' + at + '/></mask></defs>' +
      '<image href="' + href.replace(/"/g, '&quot;') + '" ' + at + ' mask="url(#bkobj-m)"/>';
    }
    var els2 = cv.querySelectorAll('[data-element]'), last2 = els2[els2.length - 1];
    if (last2) last2.after(g); else { var bdn = q('[data-backdrop]', cv); bdn.after(g); }
  }
  function paintCover() {
    var bd = backdrop();
    if (!obj.on || !bd) { cover = null; placeCover(); objStatus(''); return; }
    var sd = seedsOf(), key = bd.href.length + bd.href.slice(-40) + skey(sd) + obj.tol + ':' + (edits ? edits.ver : 0);
    if (cover && cover.key === key) { placeCover(); return; }
    cover = { key: key, res: null };
    findCar(bd.href, sd, obj.tol).then(function (res) {
      if (!cover || cover.key !== key) return;
      cover.res = res; placeCover();
      objStatus(res ? 'Designet vises bare på objektet. Er noe feil, trykk «Juster objektet».' : 'Fant ikke objektet tydelig. Trykk «Juster objektet» og velg det.');
    });
  }

  // Knappene: «Legg til»-panelet på PC (.dc-pro-add) og «Legg til»-menyen på telefon (#dc-add-menu .dc-tools)
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 16 9 8h12l-6 8z"/><path d="M3 20h18"/></svg>';
  function inject() {
    var pro = q('#designComposer .dc-pro-add');
    if (pro && !q('[data-pro-add=stripes]', pro)) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'dc-pro-tile'; t.dataset.proAdd = 'stripes';
      t.innerHTML = ICON + '<span>Striper</span>';
      t.addEventListener('click', function (e) { e.stopPropagation(); openStripeLibrary(q('[data-pro-add=library]', pro)); });
      var lib = q('[data-pro-add=library]', pro); lib ? lib.after(t) : pro.appendChild(t);
    }
    var tools = q('#dc-add-menu .dc-tools');
    if (tools && !q('[data-dc=stripes]', tools)) {
      var m = document.createElement('button');
      m.type = 'button'; m.dataset.dc = 'stripes'; m.setAttribute('aria-label', 'Dekorstriper');
      m.innerHTML = ICON + '<span><strong>Dekorstriper</strong><small>Rallystriper, flammer, fartsstriper og mer</small></span><span class="dc-choice-arrow" aria-hidden="true">›</span>';
      m.addEventListener('click', function (e) { e.stopPropagation(); openStripeLibrary(q('[data-dc=library]', tools)); });
      var lb = q('[data-dc=library]', tools); lb ? lb.after(m) : tools.appendChild(m);
    }
  }
  /* Stripene i motivbiblioteket: egen kategori «Dekorstriper», valgt og lagt til akkurat som motiver.
     Designverktøyet henter motivene fra window.BakklandMotifLibrary.items hver gang biblioteket åpnes. */
  var CAT = 'Dekorstriper', LENS = { klor: 60, prikker: 100, ruter: 100, hockey: 120, lyn: 120, pinstripe: 200 };
  var TAGS = 'stripe striper dekor bil racing rally';
  function stripeItems() {
    return S.map(function (sh) {
      var len = LENS[sh.id] || 150;
      return { id: 'bkstripe-' + sh.id, name: sh.name, category: CAT, tags: TAGS + ' ' + sh.id, source: sh.make({ c1: '#0d0e11', c2: '#b0000d', len: len * 10, thick: 1, flip: false }), bkLen: len };
    });
  }
  function addStripes(lib) {
    if (!lib || !Array.isArray(lib.items) || lib.items.some(function (m) { return m.category === CAT; })) return;
    lib.items.push.apply(lib.items, stripeItems());
  }
  (function () {
    var cur = window.BakklandMotifLibrary;
    if (cur) { addStripes(cur); return; }
    try {
      Object.defineProperty(window, 'BakklandMotifLibrary', {
        configurable: true, enumerable: true,
        get: function () { return cur; },
        set: function (v) { cur = v; addStripes(v); }
      });
    } catch (e) {}
  })();
  // «Striper»-knappen: åpne motivbiblioteket med bare Dekorstriper valgt
  function openStripeLibrary(libBtn) {
    if (!libBtn) return;
    libBtn.click();
    var tries = 0;
    (function pick() {
      var panel = q('#dc-library'), chip = panel && q('.dc-cat-chips [data-key="c:' + CAT + '"]', panel);
      if (!panel || panel.hidden || !chip) { if (tries++ < 60) setTimeout(pick, 100); return; }
      [].forEach.call(panel.querySelectorAll('.dc-cat-chips .dc-chip[aria-pressed=true]'), function (c) { if (c !== chip) c.click(); });
      if (chip.getAttribute('aria-pressed') !== 'true') q('.dc-cat-chips [data-key="c:' + CAT + '"]', panel).click();
    })();
  }
  // Riktig lengde: verktøyet legger nye motiver inn 6 cm brede; sett bredden til stripens lengde
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#dc-library button[data-motif-id^="bkstripe-"]');
    if (!b) return;
    var id = b.dataset.motifId.slice(9), sh = shape(id), len = LENS[id] || 150;
    var svg = sh.make({ c1: '#0d0e11', c2: '#b0000d', len: len * 10, thick: 1, flip: false }), real = realSize(svg);
    if (real.w > 300) real = { w: 300, h: real.h * 300 / real.w };
    var before = document.querySelectorAll('#dc-canvas [data-element]').length, tries = 0;
    (function wait() {
      var n = document.querySelectorAll('#dc-canvas [data-element]').length, w = document.getElementById('dc-width');
      if (n <= before || !w) { if (tries++ < 100) setTimeout(wait, 120); return; }
      var lock = document.getElementById('dc-proportions');
      if (lock && !lock.checked) { lock.checked = true; lock.dispatchEvent(new Event('change', { bubbles: true })); }
      setTimeout(function () {
        var wi = document.getElementById('dc-width'); if (wi) setNum(wi, real.w);
        var st = document.getElementById('dc-status');
        if (st) setTimeout(function () { st.textContent = sh.name + ' er lagt til, ' + cm(sizeOf(svg).w) + ' lang. Flytt den på plass, dra i hjørnene for å endre størrelsen, og velg farger som for andre motiver.'; }, 150);
      }, 120);
    })();
  }, true);
  // Kategorien først i filterlisten, rett etter «Former og piler»
  new MutationObserver(function () {
    var chips = q('#dc-library .dc-cat-chips'), c = chips && q('[data-key="c:' + CAT + '"]', chips);
    if (c && chips.firstElementChild !== c) { var f = q('[data-key="c:Former og piler"]', chips); if (f !== c.previousElementSibling) { if (f) f.after(c); else chips.prepend(c); } }
  }).observe(document.documentElement, { childList: true, subtree: true });

  inject(); injectBar();
  var watched = null;
  function watchCanvas() {
    var cv = q('#dc-canvas'); if (!cv || cv === watched) return;
    watched = cv;
    new MutationObserver(function () { if (obj.on) { if (cover && cover.res) placeCover(); else paintCover(); } }).observe(cv, { childList: true });
    if (obj.on) paintCover();
  }
  watchCanvas();
  var queued = false;
  new MutationObserver(function () {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; if (q('#designComposer') && (!q('[data-pro-add=stripes]') || !q('[data-dc=stripes]'))) inject(); injectBar(); watchCanvas(); });
  })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
