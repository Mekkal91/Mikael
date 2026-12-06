# Design for 3D-print – første versjon

Én selvstendig fil: `index.html`. Kunden velger grunnfigur (nøkkelring, navneskilt, hjerte, stjerne, kube, sylinder), farge (og evt. egen tekstfarge), bredde og tykkelse, og skriver tekst (æ, ø, å støttes). Modellen vises live i 3D, kan lastes ned som STL (millimeter, Z opp) og sendes som bestilling.

## Innstillinger (under `CONFIG` i koden)
- **Bestilling** sendes som e-post fra kundens eget e-postprogram til `post@bakklandmultiservice.no`, samme adresse som ellers på nettsiden. STL-filen lastes ned samtidig, og kunden blir bedt om å legge den ved.
- Vil du heller at bestillingen og STL-filen kommer rett inn uten e-postprogram, fyll inn `ORDER_ENDPOINT` (f.eks. Formspree eller et WordPress-skjema som tar imot filopplasting).
- Materialer og farger følger lageret (5. des.): PLA i svart, hvit, rød, gul og blå; PETG og ABS i svart og hvit. Endres i `CONFIG.MATERIALS` og `CONFIG.COLORS`.
- Three.js lastes fra cdn.jsdelivr.net. Skriften (Roboto Bold) er bygd inn i filen.
- Ingen pris vises ennå.

## Slik bygger du det inn i WordPress
1. **Last opp filen** til nettstedet, f.eks. via hostingens filbehandler/FTP til `/wp-content/uploads/design-3d-print/index.html`. (WordPress' mediebibliotek tar vanligvis ikke imot .html-filer.)
   Alternativ: legg den i GitHub-repoet og slå på GitHub Pages.
2. **Som innebygd side:** lag en ny side «Design for 3D-print», legg til en blokk *Egendefinert HTML* og lim inn:
   ```html
   <iframe src="https://bakklandmultiservice.no/wp-content/uploads/design-3d-print/index.html"
           style="width:100%;height:85vh;min-height:620px;border:0;border-radius:12px"
           title="Design for 3D-print" allow="fullscreen"></iframe>
   ```
3. **Via knapp:** legg en *Knapp*-blokk på forsiden eller i menyen som lenker til siden over (eller direkte til `index.html`).

## Testet
I Chromium: alle seks figurene bygges, tekst med æ/ø/å vises, STL-eksport gir 200–290 kB per modell.
