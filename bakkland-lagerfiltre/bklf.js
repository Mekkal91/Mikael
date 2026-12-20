/* Bakkland lagerfiltre: søkefelt og tre nedtrekksfiltre (kategori, folietype, grunnfarge), fullskjermfarge og fargekatalog på Bakkland → Lager. */
(function () {
  var root = document.getElementById('bkl-app');
  if (!root || root.dataset.bklf) return;
  root.dataset.bklf = '1';

  var PH = 'Søk etter vare, farge eller strekkode';
  var BASES = ['Hvit', 'Sort', 'Grå', 'Sølv', 'Gull', 'Rød', 'Oransje', 'Gul', 'Grønn', 'Blå', 'Lilla', 'Rosa', 'Brun', 'Transparent'];
  // Rekkefølgen betyr noe: «Orange red» blir Oransje, «Silver grey» blir Sølv.
  var WORDS = [
    ['Transparent', 'transparent clear klar'],
    ['Sølv', 'silver sølv'],
    ['Gull', 'gold gull'],
    ['Oransje', 'orange oransje'],
    ['Rosa', 'pink rosa magenta'],
    ['Lilla', 'purple violet lilla lavender'],
    ['Brun', 'brown brun beige bronze'],
    ['Gul', 'yellow gul lemon'],
    ['Grønn', 'green grønn lime mint'],
    ['Blå', 'blue blå navy azure gentian cyan turquoise'],
    ['Rød', 'red rød carmine burgundy bordeaux'],
    ['Grå', 'grey gray grå anthracite'],
    ['Sort', 'black sort svart'],
    ['Hvit', 'white hvit']
  ];

  var items = {}, loading = null;
  var F = { foil: '', base: '' };

  function hexBase(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return '';
    var n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    if (l < 0.16) return 'Sort';
    if (s < 0.15) return l > 0.85 ? 'Hvit' : 'Grå';
    if (h < 15 || h >= 345) return 'Rød';
    if (h < 40) return l < 0.4 ? 'Brun' : 'Oransje';
    if (h < 70) return 'Gul';
    if (h < 170) return 'Grønn';
    if (h < 255) return 'Blå';
    if (h < 290) return 'Lilla';
    return 'Rosa';
  }
  function baseOf(i) {
    var t = ' ' + [i.color, i.name].join(' ').toLowerCase().split(/[^a-z0-9æøå]+/).join(' ') + ' ';
    for (var k = 0; k < WORDS.length; k++) {
      var w = WORDS[k][1].split(' ');
      for (var j = 0; j < w.length; j++) if (t.indexOf(' ' + w[j] + ' ') >= 0) return WORDS[k][0];
    }
    return hexBase(i.swatch_hex);
  }
  window.bklfBase = baseOf;

  function load() {
    if (loading) return loading;
    loading = fetch(root.dataset.api, { credentials: 'same-origin', headers: { 'X-WP-Nonce': root.dataset.nonce } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        items = {};
        (d && d.items || []).forEach(function (i) { i._base = baseOf(i); items[i.id] = i; });
        loading = null; enhance(true);
      })
      .catch(function () { loading = null; });
    return loading;
  }

  function list() { return Object.keys(items).map(function (k) { return items[k]; }); }
  function curCat() { var c = root.querySelector('.bkl-chip[aria-pressed="true"]'); return c ? c.dataset.cat : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(label) + '</option>'; }

  function selects() {
    var cat = curCat(), all = list();
    var chips = [].slice.call(root.querySelectorAll('.bkl-chip'));
    var catSel = '<label class="bklf-sel"><span class="screen-reader-text">Kategori</span><select data-bklf="cat">' + opt('', 'Alle kategorier', cat) +
      chips.map(function (c) { return opt(c.dataset.cat, c.dataset.cat, cat); }).join('') + '</select></label>';

    var inCat = all.filter(function (i) { return !cat || i.category === cat; });
    var foils = [];
    inCat.forEach(function (i) { if (i.foil_type && foils.indexOf(i.foil_type) < 0) foils.push(i.foil_type); });
    foils.sort(function (a, b) { return a.localeCompare(b, 'nb'); });
    if (F.foil && foils.indexOf(F.foil) < 0) F.foil = '';
    var foilSel = foils.length ? '<label class="bklf-sel"><span class="screen-reader-text">Folietype</span><select data-bklf="foil">' + opt('', 'Alle folietyper', F.foil) +
      foils.map(function (f) { return opt(f, f + ' (' + inCat.filter(function (i) { return i.foil_type === f; }).length + ')', F.foil); }).join('') + '</select></label>' : '';

    var inFoil = inCat.filter(function (i) { return !F.foil || i.foil_type === F.foil; });
    var bases = BASES.filter(function (b) { return inFoil.some(function (i) { return i._base === b; }); });
    if (F.base && bases.indexOf(F.base) < 0) F.base = '';
    var baseSel = bases.length ? '<label class="bklf-sel"><span class="screen-reader-text">Grunnfarge</span><select data-bklf="base">' + opt('', 'Alle grunnfarger', F.base) +
      bases.map(function (b) { return opt(b, b + ' (' + inFoil.filter(function (i) { return i._base === b; }).length + ')', F.base); }).join('') + '</select></label>' : '';
    return catSel + foilSel + baseSel;
  }

  function filterRows() {
    var rows = root.querySelectorAll('.bkl-list .bkl-row, .bkl-list .bkl-crow'), vis = 0, unknown = false;
    for (var k = 0; k < rows.length; k++) {
      var r = rows[k], i = items[r.dataset.id || r.dataset.item], ok = true;
      if (!i) { unknown = true; } else {
        if (F.foil && i.foil_type !== F.foil) ok = false;
        if (F.base && i._base !== F.base) ok = false;
      }
      r.hidden = !ok; if (ok) vis++;
    }
    var lst = root.querySelector('.bkl-list'), empty = lst && lst.querySelector('.bklf-empty');
    if (lst && rows.length && !vis) { if (!empty) { empty = document.createElement('p'); empty.className = 'bklf-empty'; empty.textContent = 'Ingen varer passer filtrene.'; lst.appendChild(empty); } }
    else if (empty) empty.remove();
    if (unknown && !loading) load();
  }

  var busy = false;
  function enhance(force) {
    if (busy) return;
    busy = true;
    try {
      var s = root.querySelector('.bkl-search');
      if (s && s.placeholder !== PH) s.placeholder = PH;
      var tools = root.querySelector('.bkl-tools'), chips = root.querySelector('.bkl-chips');
      if (tools && chips) {
        tools.classList.add('bklf-on');
        var box = tools.querySelector('.bklf-box');
        if (!box || force || box.dataset.bklfCat !== curCat()) {
          if (!box) { box = document.createElement('div'); box.className = 'bklf-box'; tools.appendChild(box); }
          box.dataset.bklfCat = curCat();
          box.innerHTML = selects();
        }
      }
      filterRows();
      addCatButton();
    } finally { busy = false; }
  }

  root.addEventListener('change', function (e) {
    var el = e.target, k = el && el.dataset && el.dataset.bklf;
    if (!k) return;
    if (k === 'cat') {
      var want = el.value, cur = curCat();
      if (want === cur) return;
      F.foil = ''; F.base = '';
      var chip = want ? root.querySelector('.bkl-chip[data-cat="' + want.replace(/"/g, '\\"') + '"]') : root.querySelector('.bkl-chip[aria-pressed="true"]');
      if (chip) chip.click();
      return;
    }
    F[k] = el.value;
    enhance(true);
  });


  /* ---------- Fullskjermfarge (som «Forhåndsvis farger» i designverktøyet) ---------- */
  var full = null, fList = [], fIdx = 0;
  function nf(v) { return Number(v || 0).toLocaleString('nb-NO', { maximumFractionDigits: 2 }); }
  function unit(i) { return i.unit === 'meter' ? 'm' : 'stk'; }
  function buildFull() {
    full = document.createElement('div');
    full.className = 'bklf-full'; full.hidden = true;
    full.setAttribute('role', 'dialog'); full.setAttribute('aria-modal', 'true'); full.setAttribute('aria-label', 'Farge i fullskjerm');
    full.innerHTML = '<div class="bklf-full-sw"></div>' +
      '<button type="button" class="bklf-nav bklf-prev" aria-label="Forrige farge">‹</button>' +
      '<button type="button" class="bklf-nav bklf-next" aria-label="Neste farge">›</button>' +
      '<div class="bklf-card"><div class="bklf-card-top"><div class="bklf-card-name"><strong></strong><span></span><em></em></div>' +
      '<button type="button" class="bklf-x" aria-label="Lukk">×</button></div>' +
      '<p class="bklf-hint">Trykk på fargen for å skjule teksten. Sveip eller bruk pilene for neste farge.</p></div>';
    full.querySelector('.bklf-x').addEventListener('click', function (e) { e.stopPropagation(); hideFull(); });
    full.querySelector('.bklf-prev').addEventListener('click', function (e) { e.stopPropagation(); goFull(-1); });
    full.querySelector('.bklf-next').addEventListener('click', function (e) { e.stopPropagation(); goFull(1); });
    full.querySelector('.bklf-card').addEventListener('click', function (e) { e.stopPropagation(); });
    full.addEventListener('click', function () { full.classList.toggle('bklf-bare'); });
    var x0 = null, y0 = 0;
    full.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
    full.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.preventDefault(); goFull(dx < 0 ? 1 : -1); }
    });
    document.body.appendChild(full);
  }
  function paintFull() {
    var c = fList[fIdx]; if (!c) return;
    var sw = full.querySelector('.bklf-full-sw');
    sw.style.background = c.hex; sw.classList.toggle('bklf-clear', !!c.clear);
    full.querySelector('.bklf-card-name strong').textContent = c.title;
    full.querySelector('.bklf-card-name span').textContent = c.sub || '';
    var em = full.querySelector('.bklf-card-name em');
    em.textContent = c.status || ''; em.className = c.inStock ? 'ok' : 'no';
    full.querySelector('.bklf-prev').disabled = fIdx <= 0;
    full.querySelector('.bklf-next').disabled = fIdx >= fList.length - 1;
  }
  function showFull(list, idx) {
    if (!full) buildFull();
    fList = list; fIdx = Math.max(0, idx || 0);
    full.classList.remove('bklf-bare'); full.hidden = false;
    document.body.classList.add('bklf-lock');
    paintFull();
    try { full.querySelector('.bklf-x').focus({ preventScroll: true }); } catch (x) {}
  }
  function hideFull() { if (full) full.hidden = true; if (!cat || cat.hidden) document.body.classList.remove('bklf-lock'); }
  function goFull(n) { var i = fIdx + n; if (i < 0 || i >= fList.length) return; fIdx = i; paintFull(); }
  function itemColor(i) {
    var q = Number(i.quantity_m || 0);
    return { hex: i.swatch_hex, title: i.name, sub: [i.color, i.foil_type || i.category].filter(Boolean).join(' · '),
      status: q > 0 ? 'På lager: ' + nf(q) + ' ' + unit(i) : 'Tomt', inStock: q > 0 };
  }

  // Trykk på fargeprøven i listen: vis fargen i fullskjerm (resten av raden åpner varen som før).
  root.addEventListener('click', function (e) {
    var sw = e.target.closest && e.target.closest('.bkl-row .bkl-sw:not(.bkl-sw-none)');
    if (!sw || !root.contains(sw)) return;
    var rows = [].slice.call(root.querySelectorAll('.bkl-list .bkl-row')).filter(function (r) {
      return !r.hidden && r.querySelector('.bkl-sw:not(.bkl-sw-none)') && items[r.dataset.id];
    });
    var row = sw.closest('.bkl-row'), i = items[row.dataset.id];
    if (!i) return;
    e.preventDefault(); e.stopPropagation();
    showFull(rows.map(function (r) { return itemColor(items[r.dataset.id]); }), rows.indexOf(row));
  }, true);

  /* ---------- Fargekatalog ---------- */
  var ORAS = '651|000G/000M|Transparent|dad9e1;651|010G/010M|White|e6e9ee;651|020G/020M|Golden yellow|fbaa00;651|019G/019M|Signal yellow|e6a700;651|021G/021M|Yellow|fec500;651|022G/022M|Light yellow|f2ca00;651|025G/025M|Brimstone yellow|f2e210;651|026G|Purple red|5e050e;651|312G|Burgundy|6f000e;651|030G/030M|Dark red|900e16;651|031G/031M|Red|b0000d;651|032G/032M|Light red|c91100;651|047G/047M|Orange red|d33100;651|036G/036M|Light orange|ea6700;651|035G/035M|Pastel orange|fc6c00;651|404G/404M|Purple|412773;651|040G/040M|Violet|5d2c68;651|043G/043M|Lavender|775ea0;651|042G/042M|Lilac|b893bc;651|041G/041M|Pink|c22b6b;651|045G/045M|Soft pink|ed84b6;651|562G/562M|Deep sea blue|131e3a;651|518G/518M|Steel blue|13133e;651|050G/050M|Dark blue|1b2e5d;651|065G/065M|Cobalt blue|12226c;651|049G/049M|King blue|152a78;651|086G/086M|Brilliant blue|1930ab;651|067G/067M|Blue|003a79;651|057G/057M|Traffic blue|00408c;651|051G/051M|Gentian blue|004684;651|098G/098M|Gentian|0050a2;651|052G/052M|Azure blue|005dab;651|084G/084M|Sky blue|0075bb;651|053G/053M|Light blue|0089c3;651|056G/056M|Ice blue|3da1d2;651|066G/066M|Turquoise blue|00818c;651|054G/054M|Turquoise|009b97;651|055G/055M|Mint|5fcdb7;651|060G/060M|Dark green|004028;651|613G/613M|Forest green|005236;651|061G/061M|Green|00784b;651|068G/068M|Grass green|007a42;651|062G/062M|Light green|00873c;651|064G/064M|Yellow green|289901;651|063G/063M|Lime-tree green|6aa72d;651|080G/080M|Brown|432f1e;651|083G/083M|Nut brown|af591f;651|081G/081M|Light brown|a8885c;651|082G/082M|Beige|cec09f;651|023G|Cream|ebd494;651|070G/070M|Black|0d0e11;651|073G/073M|Dark grey|4b4c4c;651|071G/071M|Grey|757d7c;651|076M|Telegrey|818689;651|074G/074M|Middle grey|8a8f8b;651|072G/072M|Light grey|bfc2c0;651|090G/090M|Silver grey|686a6d;651|091G/091M|Gold|756232;651|092G/092M|Copper|6b411d;751C|020G|Golden yellow|fcac00;751C|219G|Yolk yellow|f9b200;751C|203G|Straw yellow|febc00;751C|211G|Sun yellow|fcbb00;751C|019G|Signal yellow|e9aa00;751C|208G|Post office yellow|e8a900;751C|209G|Maize yellow|fdc200;751C|021G|Yellow|fac400;751C|216G|Traffic yellow|faca00;751C|022G|Light yellow|f5d100;751C|025G|Brimstone yellow|f3e514;751C|035G|Pastel orange|f56600;751C|332G|Deep orange|ea6500;751C|034G|Orange|ef5600;751C|333G|Pure orange|e95912;751C|335G|Mars red|e23c00;751C|033G|Red orange|d83600;751C|047G|Orange red|d43400;751C|326G|Signal red|d01d00;751C|032G|Light red|cb1703;751C|324G|Blood red|cf0000;751C|325G|Middle red|ca0c00;751C|028|Cardinal red|c1061a;751C|027G|Tomato red|ba020e;751C|031G|Red|b11811;751C|306G|Crimson|ab0000;751C|348G|Scarlet red|9b0018;751C|030G|Dark red|8b101a;751C|361G|Apple red|810015;751C|026G|Purple red|64101d;751C|340G|Chestnut|4c1722;751C|048G|Bordeaux|69002e;751C|415G|Summer plum|612256;751C|040G|Violet|5a2e68;751C|403G|Light violet|592c87;751C|043G|Lavender|7a61a5;751C|042G|Lilac|b490bc;751C|041G|Pink|bb1661;751C|077G|Telemagenta|c02c6e;751C|044G|Magenta|cd5180;751C|045G|Soft pink|e97fb4;751C|532G|Black blue|111823;751C|588G|Alpha blue|001836;751C|590G|Blueberry|0b1636;751C|518G|Steel blue|0d173d;751C|591G|Midnight blue|002258;751C|050G|Dark blue|132e5b;751C|058G|Ultramarine blue|002b6e;751C|537G|Deep blue|01155b;751C|065G|Cobalt blue|051f6d;751C|049G|King blue|182f7d;751C|592G|Navy blue|0e237d;751C|593G|Striking blue|0c227e;751C|536G|Middle blue|002778;751C|510G|Clematis blue|003188;751C|067G|Blue|003e7d;751C|595G|Blue green|004c77;751C|057G|Traffic blue|004293;751C|051G|Gentian blue|0050a1;751C|509G|Sea blue|004899;751C|508G|Signal blue|0054a9;751C|052G|Azure blue|0067bb;751C|507G|Capri blue|0065b1;751C|555G|Glacier blue|4779be;751C|594G|Pastel blue|0077b4;751C|517G|Euro blue|007fbd;751C|053G|Light blue|0088cf;751C|056G|Ice blue|37a1d4;751C|549G|Dove blue|728ea1;751C|608G|Petrol|005a6d;751C|066G|Turquoise blue|008694;751C|054G|Turquoise|009b97;751C|055G|Mint|58ceb8;751C|599G|Pastel turquoise|7fd0d7;751C|060G|Dark green|004627;751C|661G|Leaf green|004b2f;751C|078G|Foliage green|005319;751C|617G|Emerald|00602b;751C|607G|Turquoise green|006650;751C|604G|Cactus green|007244;751C|061G|Green|007447;751C|068G|Grass green|007a42;751C|619G|Traffic green|008b53;751C|062G|Light green|008e3a;751C|064G|Yellow green|00a31a;751C|063G|Lime-tree green|63c43c;751C|080G|Brown|44291e;751C|803G|Chocolate brown|432516;751C|828G|Earth brown|4f321f;751C|079G|Red brown|622214;751C|083G|Nut brown|b3581d;751C|801G|Loam brown|7e4f21;751C|811G|Sahara beige|ad874f;751C|081G|Light brown|a9865e;751C|818G|Saffron|debf92;751C|804G|Beige brown|e0ca95;751C|023G|Cream|efdb9b;751C|813G|Light cream|e8d6b8;751C|018G|Light ivory|e3d3ba;751C|070G/070M|Black|0e0d0d;751C|720G|Komatsu grey|2d2f31;751C|073G|Dark grey|4c4e4f;751C|713G|Iron grey|585f62;751C|071G|Grey|666b67;751C|721G|Slate grey|758289;751C|076G|Telegrey|878a8d;751C|074G|Middle grey|8a8f8c;751C|724G|Ice grey|a4a4a2;751C|072G|Light grey|c5c8c8;751C|109G|Hull white|d5dddf;751C|010M/010G|White|eff2f2;751C|000G|Transparent|dad9e0;751C|090G|Silver grey|818487;751C|930G|Gold L|917042;751C|093G|Anthracite|434542;751C|932G|Graphite metallic|444648';
  var cat = null, CF = { q: '', series: '', base: '', all: false };
  function hexL(hex) {
    var n = parseInt(String(hex).slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  // Serie = merke + produktlinje, f.eks. «ORACAL 970RA», «ORALITE VC», «ARL Prem Wrap», «ImagePerfect».
  function seriesOf(i) {
    var w = String(i.name || '').split(/\s+/).filter(Boolean), out = [w[0] || ''];
    var colorWords = WORDS.map(function (x) { return x[1]; }).join(' ').split(' ');
    for (var k = 1; k < w.length; k++) {
      var x = w[k];
      if (/^\d/.test(x)) { if (k === 1 && /^(oracal|oralite|ip)$/i.test(w[0])) out.push(x); break; }
      if (k > 2 || colorWords.indexOf(x.toLowerCase()) >= 0 || !/^[a-zæøå]+$/i.test(x)) break;
      out.push(x);
    }
    return out.join(' ');
  }
  function catalog() {
    var stock = list().filter(function (i) { return i.swatch_hex && (i.category === 'Folie' || i.category === 'Solfilm'); });
    var used = {}, out = [];
    ORAS.split(';').forEach(function (r) {
      var p = r.split('|'), series = p[0], codes = p[1].split('/'), name = p[2], hex = '#' + p[3];
      var have = stock.filter(function (i) {
        var n = String(i.name).toUpperCase();
        return codes.some(function (k) { return n.indexOf('ORACAL ' + series + ' ' + k + ' ') === 0; });
      });
      have.forEach(function (i) { used[i.id] = 1; });
      var q = have.reduce(function (a, i) { return a + Number(i.quantity_m || 0); }, 0);
      out.push({ hex: hex, title: name, code: codes.join('/'), series: 'ORACAL ' + series, clear: name === 'Transparent',
        base: window.bklfBase({ color: name, name: '', swatch_hex: hex }), qty: q, known: have.length > 0,
        unit: have[0] ? unit(have[0]) : 'm' });
    });
    var byName = {};
    stock.forEach(function (i) {
      if (used[i.id]) return;
      var e = byName[i.name];
      if (!e) {
        e = byName[i.name] = { hex: i.swatch_hex, title: i.color || i.name, code: '', series: seriesOf(i), base: i._base,
          qty: 0, known: true, unit: unit(i), full: i.name };
        out.push(e);
      }
      e.qty += Number(i.quantity_m || 0);
    });
    out.forEach(function (e) {
      e.inStock = e.qty > 0;
      e.status = e.inStock ? 'På lager: ' + nf(e.qty) + ' ' + e.unit : (e.known ? 'Tomt på lager' : 'Ikke på lager');
      e.sub = e.full || (e.series + (e.code ? ' · ' + e.code : ''));
      e.search = [e.title, e.full, e.series, e.code, e.base].join(' ').toLowerCase();
      e.l = hexL(e.hex);
    });
    return out;
  }
  function buildCat() {
    cat = document.createElement('div');
    cat.className = 'bklf-cat'; cat.hidden = true;
    cat.setAttribute('role', 'dialog'); cat.setAttribute('aria-modal', 'true'); cat.setAttribute('aria-label', 'Fargekatalog');
    cat.innerHTML = '<div class="bklf-cat-head"><div class="bklf-cat-title"><h2>Fargekatalog</h2><button type="button" class="bklf-x" aria-label="Lukk fargekatalogen">×</button></div>' +
      '<div class="bklf-cat-tools"><label class="bklf-cat-search"><span class="screen-reader-text">Søk</span><input type="search" placeholder="Søk etter farge, kode eller serie" autocomplete="off"></label>' +
      '<label class="bklf-sel"><span class="screen-reader-text">Serie</span><select data-cf="series"></select></label>' +
      '<label class="bklf-sel"><span class="screen-reader-text">Grunnfarge</span><select data-cf="base"></select></label>' +
      '<label class="bklf-check"><input type="checkbox" data-cf="all"><span>Vis også farger som ikke er på lager</span></label></div>' +
      '<p class="bklf-cat-count" role="status"></p></div><div class="bklf-cat-body"></div>';
    cat.querySelector('.bklf-x').addEventListener('click', hideCat);
    var inp = cat.querySelector('input[type=search]');
    inp.addEventListener('input', function () { CF.q = inp.value; drawCat(); });
    cat.addEventListener('change', function (e) {
      var k = e.target.dataset && e.target.dataset.cf; if (!k) return;
      CF[k] = k === 'all' ? e.target.checked : e.target.value;
      drawCat();
    });
    cat.querySelector('.bklf-cat-body').addEventListener('click', function (e) {
      var t = e.target.closest('[data-i]'); if (!t) return;
      showFull(cat._shown, Number(t.dataset.i));
    });
    document.body.appendChild(cat);
  }
  function drawCat() {
    var all = catalog(), pool = all.filter(function (e) { return CF.all || e.inStock; });
    var series = [];
    pool.forEach(function (e) { if (series.indexOf(e.series) < 0) series.push(e.series); });
    series.sort(function (a, b) { return a.localeCompare(b, 'nb'); });
    if (CF.series && series.indexOf(CF.series) < 0) CF.series = '';
    var inS = pool.filter(function (e) { return !CF.series || e.series === CF.series; });
    var bases = BASES.filter(function (b) { return inS.some(function (e) { return e.base === b; }); });
    if (CF.base && bases.indexOf(CF.base) < 0) CF.base = '';
    cat.querySelector('[data-cf=series]').innerHTML = opt('', 'Alle serier', CF.series) +
      series.map(function (s) { return opt(s, s + ' (' + pool.filter(function (e) { return e.series === s; }).length + ')', CF.series); }).join('');
    cat.querySelector('[data-cf=base]').innerHTML = opt('', 'Alle grunnfarger', CF.base) +
      bases.map(function (b) { return opt(b, b + ' (' + inS.filter(function (e) { return e.base === b; }).length + ')', CF.base); }).join('');
    cat.querySelector('[data-cf=all]').checked = CF.all;
    var words = CF.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var shown = inS.filter(function (e) {
      return (!CF.base || e.base === CF.base) && words.every(function (w) { return e.search.indexOf(w) >= 0; });
    });
    var order = BASES.concat(['']);
    shown.sort(function (a, b) {
      return (order.indexOf(a.base || '') - order.indexOf(b.base || '')) || (b.l - a.l) || a.series.localeCompare(b.series, 'nb');
    });
    cat._shown = shown;
    var html = '', last = null;
    shown.forEach(function (e, k) {
      if (e.base !== last) {
        if (last !== null) html += '</div>';
        html += '<h3 class="bklf-cat-group">' + esc(e.base || 'Annet') + '</h3><div class="bklf-grid">';
        last = e.base;
      }
      html += '<button type="button" class="bklf-tile' + (e.inStock ? '' : ' is-out') + '" data-i="' + k + '">' +
        '<span class="bklf-tile-sw' + (e.clear ? ' bklf-clear' : '') + '" style="background:' + esc(e.hex) + '"></span>' +
        '<span class="bklf-tile-txt"><strong>' + esc(e.title) + '</strong><span>' + esc(e.sub) + '</span>' +
        '<em class="' + (e.inStock ? 'ok' : 'no') + '">' + esc(e.status) + '</em></span></button>';
    });
    if (last !== null) html += '</div>';
    cat.querySelector('.bklf-cat-body').innerHTML = html || '<p class="bklf-empty">Ingen farger passer søket.</p>';
    cat.querySelector('.bklf-cat-count').textContent = shown.length + ' farger' + (CF.all ? '' : ' på lager') +
      (CF.all ? '' : ' · huk av over for å se hele ORACAL 651/751C-katalogen');
  }
  function showCat() {
    if (!cat) buildCat();
    cat.hidden = false; document.body.classList.add('bklf-lock');
    drawCat();
    if (!list().length) load();
  }
  function hideCat() { if (cat) cat.hidden = true; if (!full || full.hidden) document.body.classList.remove('bklf-lock'); }

  window.addEventListener('keydown', function (e) {
    if (full && !full.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hideFull(); }
      else if (e.key === 'ArrowRight') goFull(1);
      else if (e.key === 'ArrowLeft') goFull(-1);
    } else if (cat && !cat.hidden && e.key === 'Escape') { e.preventDefault(); hideCat(); }
  }, true);

  function addCatButton() {
    var acts = root.querySelector('.bkl-acts');
    if (!acts || acts.querySelector('.bklf-catbtn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'button bklf-catbtn'; b.textContent = 'Fargekatalog';
    b.addEventListener('click', function (e) { e.stopPropagation(); showCat(); });
    acts.appendChild(b);
  }

  new MutationObserver(function () { if (!busy) enhance(false); }).observe(root, { childList: true, subtree: true });
  load();
  enhance(false);
})();
