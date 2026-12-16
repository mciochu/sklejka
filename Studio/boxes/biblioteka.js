const bxChecked = new Set([
  'AngledCutJig',
  'BookHolder',
  'BottleStack',
  'BrickSorter',
  'CardBox',
  'Castle',
  'ClosedBox',
  'CoinDisplay',
  'ConcaveKnob',
  'DiceTower',
  'Display',
  'DividerTray',
  'GearBox',
  'JointPanel',
  'Keypad',
  'LaserClamp',
  'LaserHoldfast',
  'LBeam',
  'MagazineFile',
  'OpenBox',
  'OttoSoles',
  'PhoneHolder',
  'Planetary',
  'Platonic',
  'Ramp',
  'RectangularWall',
  'RegularBox',
  'RollHolder',
  'Shadowbox',
  'SlidingDrawer',
  'SlidingLidBox',
  'Spool',
  'Stachel',
  'TrayInsert',
  'TriangularWall',
  'TwoPiece',
  'UnevenHeightBox',
  'WavyKnob',
  'ZBeam'
])
let bxAll = []
const bxCats = {
  Box: 'Pudełka',
  FlexBox: 'Sklejka gięta',
  Holes: 'Otwory i wzory',
  Shelf: 'Półki',
  Tray: 'Organizery',
  WallMounted: 'Na ścianę',
  Part: 'Części',
  Beekeeping: 'Pszczelarstwo',
  Misc: 'Pozostałe',
  Unstable: 'Eksperymentalne'
}
const bxLabels = {
  thickness: 'Sklejka · mm',
  x: 'Szerokość X',
  y: 'Głębokość Y',
  h: 'Wysokość',
  outside: 'Wymiary zewnętrzne',
  bottom_edge: 'Dolna krawędź',
  top_edge: 'Górna krawędź',
  sx: 'Podział X',
  sy: 'Podział Y',
  sh: 'Podział wysokości',
  radius: 'Promień',
  diameter: 'Średnica',
  width: 'Szerokość',
  depth: 'Głębokość',
  height: 'Wysokość',
  length: 'Długość',
  angle: 'Kąt',
  count: 'Liczba',
  n: 'Liczba',
  rows: 'Rzędy',
  columns: 'Kolumny',
  FingerJoint_finger: 'Szerokość zęba × grubość',
  FingerJoint_play: 'Luz złącza',
  FingerJoint_space: 'Odstęp × grubość',
  Lid_style: 'Rodzaj pokrywy',
  Lid_handle: 'Uchwyt',
  layout: 'Układ przegród',
  shape: 'Kształt'
}
const bxWords = {
  box: 'pudełko',
  closed: 'zamknięte',
  open: 'otwarte',
  bird: 'ptak',
  house: 'domek',
  lamp: 'lampa',
  stand: 'stojak',
  shelf: 'półka',
  shelves: 'półki',
  holder: 'uchwyt',
  storage: 'przechowywanie',
  tray: 'organizer',
  wall: 'ściana',
  rack: 'regał',
  dice: 'kości',
  tower: 'wieża',
  chest: 'skrzynia',
  gear: 'koło zębate',
  gears: 'koła zębate',
  phone: 'telefon',
  case: 'etui',
  card: 'karty',
  bottle: 'butelka',
  frame: 'ramka',
  photo: 'zdjęcie',
  heart: 'serce',
  drawer: 'szuflada',
  clock: 'zegar',
  display: 'ekspozytor',
  castle: 'zamek',
  hinge: 'zawias',
  book: 'książka',
  flex: 'gięte',
  divider: 'przegrody',
  test: 'próba',
  hook: 'hak',
  lid: 'pokrywa',
  round: 'okrągłe',
  rounded: 'zaokrąglone',
  light: 'światło',
  bench: 'stół',
  key: 'klucze',
  wine: 'wino',
  spool: 'szpula',
  tool: 'narzędzia',
  drill: 'wiertła'
}
let bxRow,
  bxValues,
  bxModel,
  bxSeq = 0,
  bxTimer,
  bxURL,
  bxEditing = false
const bxNorm = (s) =>
  s
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
function bxCaption(r) {
  return r.name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(' ')
    .map((w) => bxWords[w.toLowerCase()] || w)
    .join(' ')
}
function bxLaunch() {
  return (
    '<button class="sheetLink bxOpen" onclick="bxBrowse()">▦ &nbsp; Biblioteka Boxes.py <span>185 ›</span></button>' +
    (p.bx
      ? '<button class="sheetLink" onclick="bxEdit()">' +
        esc(p.bx.name) +
        ' <span>Parametry ›</span></button><small>' +
        (p.bx.issues?.length
          ? 'Uproszczony model. Pełny SVG znajdziesz w parametrach.'
          : 'Złącza są częścią obrysu. Rozmiar zmieniaj w parametrach.') +
        '</small>'
      : '')
  )
}
function showCatalog() {
  bxSeq++
  clearTimeout(bxTimer)
  let d = $('library12')
  if (!d.open) d.showModal()
  $('bxConfig').hidden = true
  $('bxSearch').hidden = false
  if (!$('bxGroup').options.length)
    $('bxGroup').innerHTML =
      '<option value="">Kategorie</option>' +
      Object.entries(bxCats)
        .map(([v, n]) => '<option value="' + v + '">' + n + '</option>')
        .join('')
  bxFilter()
  $('bxText').focus()
}
function bxFilter() {
  let words = bxNorm($('bxText').value.trim()).split(/\s+/),
    g = $('bxGroup').value
  let list = bxAll.filter(
    (r) =>
      (!$('bxReady').checked || bxChecked.has(r.name)) &&
      (!g || g === r.group) &&
      words.every((v) =>
        bxNorm([r.name, r.description, bxCaption(r), bxCats[r.group]].join(' ')).includes(v)
      )
  )
  $('bxNumber').textContent = list.length + ' / ' + bxAll.length
  $('bxList').innerHTML =
    list
      .map(
        (r) =>
          '<button onclick="bxPick(' +
          bxAll.indexOf(r) +
          ')"><img loading="lazy" alt="" src="data:image/png;base64,' +
          r.pic +
          '"><span><b>' +
          esc(r.name) +
          '</b><small>' +
          esc(bxCats[r.group] || r.group) +
          ' · ' +
          (r.count ? r.count + ' cz.' : 'SVG') +
          (r.issues?.length && r.count ? ' · uproszczony' : '') +
          '</small></span>›</button>'
      )
      .join('') || '<p>Brak wyników. Zmień kategorię lub wpisz krótszą nazwę.</p>'
}
function showBoxEditor() {
  let j = bxAll.findIndex((r) => r.name === p.bx?.name)
  if (j >= 0) bxPick(j, true)
}
function bxClose() {
  bxSeq++
  clearTimeout(bxTimer)
  if (bxURL) URL.revokeObjectURL(bxURL)
  $('library12').close()
}
