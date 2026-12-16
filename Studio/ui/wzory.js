let patternOpen = false
function openMotif() {
  hingePanel = false
  if (!q) return
  if (sketch) sketch = null
  if (mode === 1) {
    mode = 2
    zoom = 1
  }
  patternOpen = true
  right.scrollTop = 0
  ui()
}
function canDecorate(o) {
  return o && !o.locked && !o.hoop
}
function motifInput(a, k, title, min, max, step = 0.1) {
  let val = k === 'kerf' ? kerf() : a[k]
  return (
    '<label>' +
    title +
    '<input type="number" step="' +
    step +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    fmt(val) +
    '" onchange="setMotif(\'' +
    k +
    '\',this.valueAsNumber)"></label>'
  )
}
function setMotif(k, v) {
  if (!canDecorate(q) || (typeof v === 'number' && !Number.isFinite(v))) return ui()
  push()
  if (k === 'kerf') p.kerf = numBound(v, 0, 2, 0.2)
  else {
    let a = q.pattern || defaultMotif(q)
    if (k === 'fixed' && v && features.get(q)?.stats?.size) {
      let [w, h] = features.get(q).stats.size
      if (a.turn) [w, h] = [h, w]
      a.w = Math.max(3, Math.floor(w * 10) / 10)
      a.h = Math.max(3, Math.floor(h * 10) / 10)
    }
    if (k === 'type') {
      a.enabled = true
      if (a.type !== v) {
        a.fixed = false
        a.full = false
        a.turn = false
        a.stagger = v === 'hex'
        a.gx = 0
        a.gy = 0
      }
    }
    a[k] = v
    q.pattern = normalizeMotif(a)
  }
  ui()
}
function similar(o) {
  if (!canDecorate(o) || o.r === 'Płasko') return false
  if (p.kind === 'latarnia' && q.butt) return o.butt && q.role >= 6 === o.role >= 6
  return Math.abs(o.h - q.h) < 0.001 && o.shape === q.shape
}
function copyMotif(all = false) {
  if (!q?.pattern || !canDecorate(q)) return
  let targets = p.parts.filter(
    (o) => o !== q && canDecorate(o) && o.r !== 'Płasko' && (all || similar(o))
  )
  if (!targets.length) return
  push()
  for (let o of targets) o.pattern = structuredClone(q.pattern)
  ui()
}
function motifPanel() {
  let a = q.pattern || defaultMotif(q),
    net = a.type === 'net',
    input = (...args) => motifInput(a, ...args)
  let change = (k) => "setMotif('" + k + "',this.checked)"
  let options = Object.entries(motifNames)
    .map(
      ([k, title]) =>
        '<button class="' +
        (a.type === k ? 'on' : '') +
        "\" onclick=\"setMotif('type','" +
        k +
        '\')"><svg viewBox="0 0 32 20"><path d="' +
        motifIcons[k] +
        '" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7"/></svg>' +
        title +
        '</button>'
    )
    .join('')
  let peers = p.parts.filter((o) => o !== q && similar(o)).length
  let all = p.parts.filter((o) => o !== q && canDecorate(o) && o.r !== 'Płasko').length
  return (
    '<div id="patternPanel"><div class="patTitle">' +
    esc(q.name) +
    '</div>' +
    (!canDecorate(q)
      ? '<p>Wybierz odblokowaną ściankę z listy.</p>'
      : tick('Ażur na tej części', !!q.pattern?.enabled, change('enabled')) +
        '<div class="pats">' +
        options +
        '</div>' +
        '<div id="patReadout"></div>' +
        '<h3>Powtarzanie</h3>' +
        row(input('cols', 'Kolumny', 1, 32, 1), input('rows', 'Rzędy · 0 auto', 0, 48, 1)) +
        (net
          ? tick('Tylko całe romby', a.full, change('full'))
          : tick('Przesuń co drugi rząd', a.stagger, change('stagger')) +
            tick('Obrót motywu o 90°', a.turn, change('turn')) +
            row(input('gx', 'Odstęp X + mm', 0, 500), input('gy', 'Odstęp Y + mm', 0, 500))) +
        tick('Stały rozmiar otworów', a.fixed, change('fixed')) +
        (a.fixed
          ? row(
              input('w', a.type === 'circle' ? 'Średnica' : 'Szerokość', 3, 5000),
              ...(a.type === 'circle' ? [] : [input('h', 'Wysokość', 3, 5000)])
            )
          : '') +
        '<h3>Rama · minimum 3 mm</h3>' +
        tick('Równe marginesy', a.even, change('even')) +
        (a.even
          ? input('left', 'Od brzegu', 3, 5000)
          : row(input('left', 'Lewy', 3, 5000), input('right', 'Prawy', 3, 5000)) +
            row(input('up', 'Górny', 3, 5000), input('down', 'Dolny', 3, 5000))) +
        '<h3>Paski sklejki · mm</h3>' +
        row(input('web', 'Mostek ≥ 3', 3, 500), input('kerf', 'Zapas na rzaz', 0, 2, 0.01)) +
        '<small>Zapas dla całego projektu. Wpisz pełną szerokość rzazu. Przy pełnej kompensacji w LightBurn możesz ustawić 0. Otwory za blisko złączy są pomijane.</small>' +
        (peers || all ? '<h3>Powiel ustawienia</h3>' : '') +
        (peers
          ? row(
              btn(
                p.kind === 'latarnia' && q.butt
                  ? 'Całe piętro · ' + (peers + 1)
                  : 'Podobne ściany · ' + (peers + 1),
                'copyMotif(false)'
              )
            )
          : '') +
        (all > peers ? row(btn('Wszystkie pionowe · ' + (all + 1), 'copyMotif(true)')) : '') +
        row(btn('Widok 2D', 'go(2)'), btn('Podgląd 3D', 'presentation(true)')) +
        '<small>Ręczne otwory pozostają na miejscu. Po zmianie wymiarów generator ponownie wypełnia dostępne pole.</small>') +
    '</div>'
  )
}
function motifReadout() {
  let el = $('patReadout')
  if (!patternOpen || !q || !el) return
  let stats = features.get(q)?.stats
  let text = !q.pattern?.enabled
    ? 'Wybierz motyw, aby utworzyć ażur.'
    : !stats?.paths.length
    ? 'Brak miejsca. Zmniejsz liczbę powtórzeń, otwory lub marginesy.'
    : '<b>' +
      stats.paths.length +
      ' otw. · min. ' +
      Math.floor((stats.nearest - kerf() + 1e-7) * 100) / 100 +
      ' mm drewna</b><br>' +
      stats.cols +
      ' × ' +
      stats.rows +
      ' pól · ' +
      stats.size.map(fmt).join(' × ') +
      ' mm' +
      (stats.skipped ? '<br>Pominięto przy krawędziach lub złączach · ' + stats.skipped : '')
  if (stats && !stats.paths.length && stats.cols * stats.rows > (q.pattern.type === 'net' ? 230 : 450))
    text = 'Zbyt wiele pól. Zmniejsz liczbę rzędów lub kolumn.'
  let issues = findings.filter((a) => a.j === i && a.fatal)
  el.innerHTML = text + (issues.length ? '<br>' + esc(issues[0].msg) : '')
  el.className = issues.length ? 'warning' : ''
}
