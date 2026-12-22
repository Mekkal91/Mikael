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
  var clip = { on: true, pick: false };
  // Felles for forhåndsvisningen og lerretet: punktet på objektet (andel av bildet) og følsomheten
  var OBJ_KEY = 'bkstr-objekt';
  var obj = (function () { try { return JSON.parse(localStorage.getItem(OBJ_KEY)) || {}; } catch (e) { return {}; } })();
  obj = { on: !!obj.on, seed: obj.seed || null, tol: obj.tol || 30, pick: false };
  function saveObj() { try { localStorage.setItem(OBJ_KEY, JSON.stringify({ on: obj.on, seed: obj.seed, tol: obj.tol })); } catch (e) {} }
  function seedOf() { return obj.seed || { fx: 0.5, fy: 0.56 }; }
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

  /* Finner bilen i bakgrunnsbildet: fyller utover fra et punkt på lakken så lenge fargen ligner,
     tetter små hull (refleksjoner, håndtak) og tar med alt som er helt omsluttet (vinduer, logoer).
     Svaret er et svart/hvitt maskebilde i samme størrelse som bildet. */
  var maskCache = {};
  function loadImg(href) {
    return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = bad; i.src = href; });
  }
  function findCar(href, fx, fy, tol) {
    var key = href.length + ':' + href.slice(-40) + ':' + fx.toFixed(3) + ':' + fy.toFixed(3) + ':' + tol;
    if (maskCache[key]) return maskCache[key];
    return (maskCache[key] = loadImg(href).then(function (img) {
      var W = Math.min(480, img.naturalWidth || 480), H = Math.max(8, Math.round(W * (img.naturalHeight || 200) / (img.naturalWidth || 480)));
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var g = cv.getContext('2d', { willReadFrequently: true });
      g.filter = 'blur(1px)'; g.drawImage(img, 0, 0, W, H); g.filter = 'none';
      var px = g.getImageData(0, 0, W, H).data, N = W * H, m = new Uint8Array(N);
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
      var area = t / N;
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
      var id = g.createImageData(W, H), d = id.data, inside = 0, p;
      for (p = 0; p < N; p++) { var v = out[p] ? 0 : 255; if (v) inside++; d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; d[p * 4 + 3] = 255; }
      var share = inside / N;
      if (area < 0.02 || share > 0.92) return null; // fant ikke noe som ligner en bil
      g.putImageData(id, 0, 0);
      var res = { href: cv.toDataURL('image/png'), share: share };
      for (p = 0; p < N * 4; p += 4) { d[p] = d[p + 1] = d[p + 2] = 255 - d[p]; }
      g.putImageData(id, 0, 0);
      res.inv = cv.toDataURL('image/png'); // hvitt utenfor objektet
      return res;
    }).catch(function () { return null; }));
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
      '<button type="button" class="bkstr-pickbtn">Trykk på bilen for å velge den</button>' +
      '<label class="bkstr-tol">Følsomhet <input type="range" min="10" max="60" step="2" data-c="tol"></label></div></div>' +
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
      if (e.target.closest('.bkstr-pickbtn')) { clip.pick = !clip.pick; clip.on = true; render(); }
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('change', function (e) {
      var c = e.target.dataset.c; if (!c) return;
      if (c === 'on') clip.on = e.target.checked; else { obj.tol = Number(e.target.value); saveObj(); paintCover(); }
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
      var bd = backdrop();
      if (clip.pick && bd) {
        var c = pt(e);
        obj.seed = { fx: (c.x - bd.x) / bd.w, fy: (c.y - bd.y) / bd.h }; saveObj();
        clip.pick = false; e.preventDefault(); render(); paintCover(); return;
      }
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
    q('[data-c=on]', dlg).checked = clip.on; q('[data-c=tol]', dlg).value = obj.tol;
    q('.bkstr-pickbtn', dlg).setAttribute('aria-pressed', String(clip.pick));
    q('.bkstr-pickbtn', dlg).textContent = clip.pick ? 'Trykk på bilen i bildet over …' : 'Trykk på bilen for å velge den';
    prev.classList.toggle('bkstr-picking', !!(clip.pick && bd));
    if (bd && clip.on) {
      // Stripen svakt over alt, og helt synlig bare der bilen er
      prev.innerHTML = bg + '<defs><mask id="bkstr-m" maskUnits="userSpaceOnUse" x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '"><rect x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '" fill="#fff"/></mask></defs>' +
        '<g class="bkstr-stripe bkstr-ghost" opacity="0.35">' + body + '</g><g mask="url(#bkstr-m)"><g class="bkstr-stripe">' + body + '</g></g>';
      var seed = seedOf(), want = bd.href + seed.fx + seed.fy + obj.tol;
      prev.dataset.want = want;
      findCar(bd.href, seed.fx, seed.fy, obj.tol).then(function (res) {
        if (prev.dataset.want !== want) return;
        var mk = q('#bkstr-m', prev);
        if (res && mk) mk.innerHTML = '<image href="' + res.href + '" x="' + bd.x + '" y="' + bd.y + '" width="' + bd.w + '" height="' + bd.h + '" preserveAspectRatio="none"/>';
        q('.bkstr-note', dlg).textContent = res ? 'Stripen vises bare på bilen. Er feil del valgt, trykk på knappen under og så på bilen.'
          : 'Fant ikke bilen tydelig i bildet. Trykk på knappen under og så på bilen, eller juster følsomheten.';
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
  function open() { if (!dlg) build(); pos = null; clip.pick = false; if (obj.on) clip.on = true; render(true); dlg.showModal(); }
  window.BakklandStripes = { open: open };

  /* «Design bare på objektet»: et valg under Bakgrunnsbilde. Legger en kopi av bakgrunnsbildet over
     designet, men bare utenfor objektet, så tekst, motiver og striper ser ut til å ligge bare på
     objektet. Endrer ingenting i selve designet eller bestillingen; det er bare visningen. */
  var cover = null; // { key, res }
  function bar() { return q('#designComposer .dc-backdrop-bar'); }
  function objStatus(t) { var el = q('.bkobj-status'); if (el) el.textContent = t || ''; }
  function syncBar() {
    var b = bar(); if (!b) return;
    var on = q('[data-bkobj=on]', b), pk = q('[data-bkobj=pick]', b), tl = q('[data-bkobj=tol]', b);
    if (!on) return;
    on.checked = obj.on; tl.value = obj.tol;
    pk.setAttribute('aria-pressed', String(obj.pick));
    pk.textContent = obj.pick ? 'Trykk på objektet i bildet …' : 'Velg objekt i bildet';
    q('.bkobj-more', b).hidden = !obj.on;
    var cv = q('#dc-canvas'); if (cv) cv.classList.toggle('bkobj-picking', obj.pick);
  }
  function injectBar() {
    var b = bar(); if (!b || q('[data-bkobj=on]', b)) return;
    var w = document.createElement('div'); w.className = 'bkobj';
    w.innerHTML = '<label class="bkobj-chk"><input type="checkbox" data-bkobj="on"> Vis designet bare på objektet</label>' +
      '<span class="bkobj-more"><button type="button" data-bkobj="pick">Velg objekt i bildet</button>' +
      '<label>Følsomhet <input type="range" min="10" max="60" step="2" data-bkobj="tol"></label></span>' +
      '<span class="bkobj-status" role="status"></span>';
    var hint = q('.dc-bd-hint', b); hint ? b.insertBefore(w, hint) : b.appendChild(w);
    w.addEventListener('change', function (e) {
      var k = e.target.dataset.bkobj;
      if (k === 'on') { obj.on = e.target.checked; obj.pick = false; }
      if (k === 'tol') obj.tol = Number(e.target.value);
      saveObj(); syncBar(); paintCover();
    });
    w.addEventListener('click', function (e) {
      if (!e.target.closest('[data-bkobj=pick]')) return;
      obj.pick = !obj.pick; syncBar();
      objStatus(obj.pick ? 'Trykk på bilen (eller objektet) i bildet.' : '');
      if (obj.pick) {
        // På mobil ligger Innstillinger over lerretet: lukk panelet så bildet kan trykkes på
        var sm = q('#dc-settings-menu'), cv = q('#dc-canvas');
        if (sm && cv && !sm.hidden) {
          var a = sm.getBoundingClientRect(), c = cv.getBoundingClientRect();
          var cover = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)) * Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left));
          if (cover > c.width * c.height * 0.25) { var cl = q('.dc-close-menu', sm); if (cl) cl.click(); else sm.hidden = true; }
        }
      }
      pickBanner();
    });
    syncBar();
  }
  // Nytt bilde: start med standardpunktet igjen
  document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('[data-bd-file]')) { obj.seed = null; saveObj(); } }, true);
  // Velg objekt: fang trykket på lerretet før designverktøyet får det
  document.addEventListener('pointerdown', function (e) {
    if (!obj.pick) return;
    var cv = q('#dc-canvas'), img = cv && q('[data-backdrop]', cv);
    if (!img || !cv.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    swallow = Date.now() + 700; // svelg også slipp og klikk, så markeringen i designet står
    var pnt = cv.createSVGPoint(); pnt.x = e.clientX; pnt.y = e.clientY;
    var c = pnt.matrixTransform(cv.getScreenCTM().inverse());
    var x = +img.getAttribute('x'), y = +img.getAttribute('y'), w = +img.getAttribute('width'), h = +img.getAttribute('height');
    if (c.x < x || c.y < y || c.x > x + w || c.y > y + h) return;
    obj.seed = { fx: (c.x - x) / w, fy: (c.y - y) / h }; obj.pick = false; obj.on = true; saveObj(); syncBar(); pickBanner(); paintCover(); toast('Objektet er valgt. Designet vises nå bare på det.');
  }, true);
  var swallow = 0;
  ['pointerup', 'click', 'mouseup', 'touchend'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var cv = q('#dc-canvas');
      if (cv && cv.contains(e.target) && (cv.classList.contains('bkobj-picking') || Date.now() < swallow)) { e.stopPropagation(); if (t === 'click') swallow = 0; }
    }, true);
  });
  // Melding over lerretet mens man velger objekt, med «Avbryt»
  function pickBanner() {
    var b = q('.bkobj-banner');
    if (!obj.pick) { if (b) b.remove(); return; }
    if (b) return;
    var host = q('#designComposer'); if (!host) return;
    b = document.createElement('div'); b.className = 'bkobj-banner'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>Trykk på bilen (eller objektet) i bildet</span><button type="button">Avbryt</button>';
    q('button', b).addEventListener('click', function () { obj.pick = false; syncBar(); objStatus(''); pickBanner(); });
    host.appendChild(b);
  }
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
    var sd = seedOf(), key = bd.href.length + bd.href.slice(-40) + sd.fx + sd.fy + obj.tol;
    if (cover && cover.key === key) { placeCover(); return; }
    cover = { key: key, res: null };
    findCar(bd.href, sd.fx, sd.fy, obj.tol).then(function (res) {
      if (!cover || cover.key !== key) return;
      cover.res = res; placeCover();
      objStatus(res ? 'Designet vises bare på objektet. Feil del? Trykk «Velg objekt i bildet».' : 'Fant ikke objektet tydelig. Trykk «Velg objekt i bildet» og så på objektet, eller juster følsomheten.');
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
      t.addEventListener('click', function (e) { e.stopPropagation(); open(); });
      var lib = q('[data-pro-add=library]', pro); lib ? lib.after(t) : pro.appendChild(t);
    }
    var tools = q('#dc-add-menu .dc-tools');
    if (tools && !q('[data-dc=stripes]', tools)) {
      var m = document.createElement('button');
      m.type = 'button'; m.dataset.dc = 'stripes'; m.setAttribute('aria-label', 'Dekorstriper');
      m.innerHTML = ICON + '<span><strong>Dekorstriper</strong><small>Rallystriper, flammer, fartsstriper og mer</small></span><span class="dc-choice-arrow" aria-hidden="true">›</span>';
      m.addEventListener('click', function (e) { e.stopPropagation(); open(); });
      var lb = q('[data-dc=library]', tools); lb ? lb.after(m) : tools.appendChild(m);
    }
  }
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
