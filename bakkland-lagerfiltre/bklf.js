/* Bakkland lagerfiltre: søkefelt og tre nedtrekksfiltre (kategori, folietype, grunnfarge) på Bakkland → Lager. */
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

  new MutationObserver(function () { if (!busy) enhance(false); }).observe(root, { childList: true, subtree: true });
  load();
  enhance(false);
})();
