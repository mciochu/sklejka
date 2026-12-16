function millGuide(forPrint = false) {
  if (isFlight()) return flightGuide(forPrint)
  const doc = $('guide')
  if (!p.parts.some((a) => a.ntKey)) {
    doc.innerHTML =
      '<div class="dh"><b>Starszy projekt</b><button onclick="this.closest(\'dialog\').close()">Zamknij</button></div><p>Ten zapis korzysta z podstawy. Aby wczytać nową wersję, wybierz „Nietulisko Duże” na liście szablonów.</p>'
    doc.showModal()
    return
  }
  const list = p.parts.filter((a) => a.ntKey)
  const unit = p.unit || 1,
    k = (p.niet / 480) * unit
  const xy = (o, u, s) =>
    xyz(o, u, 0, s)
      .slice(0, 2)
      .map((v, j) => (j ? 180 - v / k : v / k))
  let svg = list
    .map((o) => {
      let points = [
        [0, 0],
        [o.w, 0],
        [o.w, p.t],
        [0, p.t]
      ]
        .map(([u, s]) => xy(o, u, s).join(','))
        .join(' ')
      return (
        '<polygon points="' +
        points +
        '" fill="' +
        (features.get(o)?.millError
          ? '#ff8b89'
          : o.ntDecor.rail
          ? '#4ed5ba'
          : o.ntLaminate
          ? '#cd986d'
          : '#ebc693') +
        '"><title>' +
        esc(o.name) +
        '</title></polygon>'
      )
    })
    .join('')
  for (let o of list.filter((o) => !o.ntLaminate && !['A2', 'B2'].includes(o.ntKey))) {
    const [x, y] = xy(o, o.w / 2, p.t / 2),
      label = o.ntKey.replace(/^([AB])1$/, '$1')
    let ux = o.r === 90 ? (label === 'C' || label === 'L3' ? -15 : 15) : 0
    let uy = ux ? 0 : label === 'B' || label.endsWith('2') ? -13 : 15
    svg +=
      '<text x="' +
      (x + ux) +
      '" y="' +
      (y + uy + 3) +
      '" font-size="12" font-weight="600" font-family="sans-serif" fill="#edf4f9" text-anchor="middle">' +
      esc(label) +
      '</text>'
  }
  const markup = `<div class="dh"><b>Nietulisko Duże</b><span>Montaż bez płyty</span><button onclick="this.closest('dialog').close()">Zamknij</button></div>
 <svg role="img" aria-label="Oznaczenia ścian w widoku z góry" style="background:#141d26;width:100%;max-height:245px;border-radius:9px" viewBox="-20 -25 520 230">${svg}</svg>
 <p><b>${bounds3().map(fmt).join(' × ')} mm</b> · sklejka ${fmt(p.t)} mm · luz ${fmt(
    p.g
  )} mm. Wymiary makiety. Przód A jest u dołu rysunku. Turkus oznacza pionowe ściągi filarów, które służą wyłącznie do montażu.</p>
 <h3>Kolejność składania</h3>
 <ol style="line-height:1.55;padding-left:22px">
 <li>Sprawdź pasowanie na próbce. Złóż najpierw bez kleju. Rysunek części z oznaczeniami znajdziesz pod przyciskiem „Ściany SVG”.</li>
 <li>Dopasuj parami A1 z A2 oraz B1 z B2, wyrównując krawędzie i prześwity. Gniazda mają tylko wewnętrzne A2 i B2. A1 i B1 zakrywają czopy. Grawer ma być widoczny po obu stronach. W pliku do cięcia rewersy są już odbite.</li>
 <li>Nałóż okładziny 5 i 6, 7 i 8 oraz 9 i 10 na kolejne filary elementu 4, po jednej z każdej strony. Licz od lewej z perspektywy A w każdym skrzydle. Zlicuj dół.</li>
 <li>Połącz L4 z L3. Na końce L3 nasuń L1 i L2. Wsuń jednocześnie czopy L1, L4 i L2 w ścianę C. Z prawej powtórz z częściami P i ścianą D.</li>
 <li>Na wolne końce C i D nasuń od przodu A z trzema arkadami, a od tyłu B z dwiema. Sprawdź kąty i styk z blatem. Sklej warstwy oraz połączenia po przymiarce.</li>
 </ol>
 <h3>Co wiemy o ruinach</h3>
 <p><b>Źródła.</b> Opis NID wskazuje dwie hale po bokach wyższej części centralnej. Komora rozdziału wody leżała pomiędzy nimi. Wylot przy moście nie jest dodatkową ścianą przed A. Zakres prac z 2026 r. wymienia niski mur i wolnostojące filary.</p>
 <p><b>Przybliżenia.</b> Oba obrysy przeniesiono ze szkicu projektu „Nietulisko_elewacje_szkic.svg”, opisanego jako opracowanie zdjęć 1, 8, 15 i 16 z galerii powiatu. Data publikacji galerii nie określa dat wykonania zdjęć. Wzajemne położenie i odległość A i B, obrysy niskich murów, liczba i rozstaw filarów są szacunkowe. Spoiny są dekoracją. Ściągi 5 mm zastępują płytę pod wolnostojącymi filarami.</p>
 <p>Materiały online · ${[
   ['NID', 'https://zabytek.pl/pl/obiekty/nietulisko-duze-zespol-urbanistyczno-przemyslowy'],
   [
     'M. Marchewka, s. 121 i 125',
     'https://repozytorium.biblos.pk.edu.pl/redo/resources/44334/file/resourceFiles/MarchewkaM_WalcowniaHuty.pdf#page=2'
   ],
   [
     'Zakres prac 2026',
     'https://ezamowienia.gov.pl/mo-board/api/v1/Board/GetNoticePdfById?noticeId=08de5fea-208b-cf1a-4c32-fc0001f11ac0#page=2'
   ],
   ['Galeria powiatu', 'https://samorzad.gov.pl/web/powiat-ostrowiecki/nietulisko-duze-odzyskuje-blask']
 ]
   .map(
     ([label, url]) =>
       '<a style="color:#76d7bd" target="_blank" rel="noopener noreferrer" href="' +
       url +
       '">' +
       label +
       '</a>'
   )
   .join(' · ')}</p>`
  if (forPrint) return markup
  doc.innerHTML = markup
  doc.showModal()
  doc.scrollTop = 0
}

// Arkusz identyfikacyjny jest osobno. Kody części nie trafiają do plików lasera.
function millAssembly(info) {
  let pages = ''
  for (let n = 0; n < info.count; n++) {
    let drawings = '',
      labels = ''
    info.placed.forEach((v, j) => {
      if (v.num !== n) return
      let m = limits(v.poly),
        x = (m.l + m.r) / 2,
        y = (m.b + m.t) / 2,
        fs = Math.min(5, m.h * 0.55, m.w * 0.46)
      drawings +=
        '<path d="' +
        path(v.poly) +
        '" fill="#e1c49b" stroke="#573f2c" fill-rule="evenodd" stroke-width=".28"/>'
      labels +=
        '<text x="' +
        x +
        '" y="' +
        (y + 0.34 * fs) +
        '" font-size="' +
        fs +
        '" font-weight="bold" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width=".95">' +
        esc(p.parts[j].ntKey || '#' + (j + 1)) +
        '</text>'
    })
    pages +=
      '<section><h2>Arkusz ' +
      (n + 1) +
      ' z ' +
      info.count +
      ' · ' +
      fmt(p.bw) +
      ' × ' +
      fmt(p.bh) +
      ' mm</h2><p>Oznaczenia części po rozłożeniu. Ten rysunek służy wyłącznie do identyfikacji.</p><svg viewBox="0 0 ' +
      p.bw +
      ' ' +
      p.bh +
      '">' +
      drawings +
      labels +
      '</svg></section>'
  }
  return (
    '<!doctype html><html lang="pl"><meta charset="utf-8"><title>Nietulisko Duże · montaż</title><style>body{margin:2em auto;padding:0 1em;color:#182332;max-width:840px;font:15px/1.5 system-ui}svg{display:block;width:100%;border:1px solid #abb8c0}a{color:#175166!important}.dh{font-size:21px;font-weight:bold}.dh span{margin-left:1em}.dh button{display:none}section{break-before:page;margin:3em 0}article svg{background:#141d26;print-color-adjust:exact}section svg{max-height:215mm}@media print{body{font-size:10pt;margin:0}section{margin:0}article svg{max-height:48mm!important}a{color:inherit!important}}</style><body><article>' +
    millGuide(true) +
    '</article>' +
    pages +
    '</body></html>'
  )
}
