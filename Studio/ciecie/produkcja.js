const projectName = () =>
  p.niet ? 'Nietulisko-Duze' : p.bx?.name?.replace(/[^a-zA-Z0-9_-]/g, '') || p.kind
function saveProject() {
  const text=projectText()
  if(text) save('Sklejka-' + projectName() + '.json', text)
}
function fitSheet() {
  let gap = 2 * p.gap,
    w = p.bw,
    h = p.bh
  for (let o of p.parts) {
    let m = limits(geom(o)),
      a = m.w + gap,
      b = m.h + gap
    if (!p.grain && Math.max(w, a) * Math.max(h, b) > Math.max(w, b) * Math.max(h, a)) [a, b] = [b, a]
    w = Math.max(w, a)
    h = Math.max(h, b)
  }
  if (w === p.bw && h === p.bh)
    return alert('Każda część mieści się na arkuszu. Liczba arkuszy zależy od rozkładu.')
  if (
    !confirm(
      'Ustawić arkusz na ' + Math.ceil(w) + ' × ' + Math.ceil(h) + ' mm? Sprawdź dostępne pole robocze.'
    )
  )
    return
  push()
  p.bw = Math.ceil(w)
  p.bh = Math.ceil(h)
  page = 0
  ui()
}
function offsetLoop(l, amount) {
  if (!amount) return l
  let sign = Math.sign(
    l.reduce((s, [x, y], j) => {
      let [a, b] = l[(j + 1) % l.length]
      return s + x * b - y * a
    }, 0)
  )
  let normals = l.map(([x, y], j) => {
    let [u, v] = l[(j + 1) % l.length],
      r = Math.hypot(u - x, v - y)
    return [((v - y) / r) * sign, ((x - u) / r) * sign]
  })
  let result = l.map(([x, y], i) => {
    let a = normals[i],
      b = normals.at(i - 1),
      den = 1 + a[0] * b[0] + a[1] * b[1]
    if (den < 0.04) throw Error('Zbyt ostry narożnik do automatycznej kompensacji.')
    return [x + (amount * (a[0] + b[0])) / den, y + (amount * (a[1] + b[1])) / den]
  })
  if (
    collide(result, result) ||
    result.some(([x, y], i) => {
      let j = (i + 1) % l.length
      return (result[j][0] - x) * (l[j][0] - l[i][0]) + (result[j][1] - y) * (l[j][1] - l[i][1]) <= 1e-10
    })
  )
    throw Error('Kompensacja zmienia kolejność punktów. Użyj kompensacji w LightBurn.')
  return result
}
function sheetSVG(info, n) {
  let objects = info.placed.filter((a) => a.num === n),
    cut = info.cuts[n]
  if (cut?.paths) return svgShared(p.bw, p.bh, objects, cut)
  // Najpierw części w otworach, dopiero potem otaczające je wycięcia.
  const nested = objects.filter(a => a.depth).length
  if (nested) objects.sort((a,b) => (b.depth || 0) - (a.depth || 0))
  const data = cuttingPaths(objects.map(a=>a.poly))
  return svg(
    p.bw,
    p.bh,
    data,
    objects.flatMap((a) => a.marks),
    nested
  )
}
function exportJob(all, n = page) {
  if (drag) return
  const info = layout()
  if (info.bad || !p.parts.length) {
    mode = 1
    inspect = true
    ui()
    return
  }
  let message = findings.map((f) => (p.parts[f.j]?.name || 'Projekt') + ' · ' + f.msg)
  if (p.shared && bill.saved)
    message.push(
      'Wspólne krawędzie są cięte raz. W LightBurn wyłącz kompensację. Na styku części występuje ubytek materiału.'
    )
  if (p.compensate && !p.shared)
    message.push('Obrysy uwzględniają rzaz ' + fmt(kerf()) + ' mm. Wyłącz kompensację w LightBurn.')
  if (message.length && !confirm(message.join('\n') + '\n\nZapisać pliki?')) return
  const name = 'Sklejka-' + projectName(),
    file = (j) => name + '-' + (j + 1) + '-z-' + info.count + '.svg'
  try {
    if (!all) return save(file(n), sheetSVG(info, n))
    const text=projectText()
    if (!text) return
    let entries = Array.from({ length: info.count }, (_, j) => [file(j), sheetSVG(info, j)])
    let rows = ['Arkusz;Nr;Część;Szer. mm;Wys. mm;Obrót na arkuszu;X mm;Y mm']
    info.placed.forEach((v, j) => {
      let m = limits(v.poly),
        title = p.parts[j].name
          .replaceAll('"', '""')
          .replace(/[\r\n]/g, ' ')
          .replace(/^[=+@-]/, "'$&")
      rows.push(
        [
          v.num + 1,
          j + 1,
          '"' + title + '"',
          fmt(m.w),
          fmt(m.h),
          v.angle ?? (v.rot ? 90 : 0),
          fmt(m.l),
          fmt(m.b)
        ].join(';')
      )
    })
    entries.push(
      ['projekt.json', text],
      ['czesci.csv', '\uFEFF' + rows.join('\r\n')],
      [
        'LightBurn.txt',
        [
          'Sklejka Studio • ' + projectName(),
          'Materiał ' +
            fmt(p.t) +
            ' mm • luz ' +
            fmt(p.g) +
            ' mm • arkusz ' +
            fmt(p.bw) +
            ' × ' +
            fmt(p.bh) +
            ' mm',
          cutSequence(info.placed.some(a=>a.depth)) + ' Jednostki mm.',
          ...info.placed.flatMap((a,j)=>a.depth?['Arkusz '+(a.num+1)+' · część w otworze · '+p.parts[j].name]:[]),
          p.shared
            ? (bill.saved ? 'Wspólne cięcie. Bez kompensacji.' : 'Osobne obrysy. SVG nominalny, bez kompensacji.')
            : p.compensate
            ? 'Uwzględniono rzaz. Wyłącz kompensację w LightBurn.'
            : 'Geometria nominalna. Kompensację ustaw w LightBurn.',
          'Rzaz ' +
            fmt(kerf()) +
            ' mm • moc ' +
            (p.power ? fmt(p.power) + '%' : 'nie podano') +
            ' • prędkość ' +
            (p.speed ? fmt(p.speed) + ' mm/min' : 'nie podano') +
            ' • przejścia ' +
            p.passes,
          'Ustawienia cięcia są notatką z projektu. SVG nie konfiguruje maszyny.',
          ...message
        ].join('\r\n')
      ]
    )
    if (p.niet && p.parts.some((o) => o.ntKey)) entries.push(['Montaz.html', millAssembly(info)])
    if (isFlight()) {
      entries.push(
        ['Dokumentacja/Nietulisko-plan.svg', flightPlan()],
        ['Dokumentacja/Nietulisko.obj', modelOBJ()],
        ['Proba-pasowania.svg', flightCoupon()]
      )
      let note = entries.find((a) => a[0] === 'LightBurn.txt')
      note[1] +=
        '\r\n\r\nNajpierw wytnij Proba-pasowania.svg. Wsuń krawędź sklejki. Szerokość szczelin od lewej w mm — ' +
        Array.from({ length: 7 }, (_, i) => fmt(p.t + p.g + (i - 3) * 0.05)).join(' / ') +
        '. Środkowa odpowiada projektowi.\r\nPróbka ma wymiary nominalne. Ustaw jej kompensację w LightBurn tak jak dla właściwych wpustów. Gdy wybierzesz inny luz, zmień go w projekcie i wyeksportuj zestaw ponownie.\r\nDo cięcia makiety użyj tylko ponumerowanych plików Sklejka-Nietulisko-Duze. Dokumentacja służy wyłącznie do podglądu.'
    }
    save(name + '.zip', packageFiles(entries))
  } catch (e) {
    alert('Eksport zatrzymany. ' + e.message)
  }
}
function bundle() {
  exportJob(true)
}
const profileFields = [
  't',
  'g',
  'kerf',
  'n',
  'bw',
  'bh',
  'grain',
  'gap',
  'sheetPrice',
  'speed',
  'rate',
  'passes',
  'power'
]
function profileOut() {
  save(
    'Sklejka-profil.json',
    JSON.stringify({
      name: 'Sklejka ' + fmt(p.t) + ' mm',
      ...Object.fromEntries(profileFields.map((k) => [k, p[k]]))
    })
  )
}
async function profileInFile(el) {
  let f = el.files[0]
  el.value = ''
  if (!f) return
  try {
    setProfile(JSON.parse(await f.text()))
  } catch (e) {
    alert('Nieprawidłowy profil. ' + e.message)
  }
}
function setProfile(v) {
  let next = {}
  for (let k of profileFields) {
    if (v[k] == null) continue
    if (
      k === 'grain'
        ? typeof v[k] !== 'boolean'
        : !Number.isFinite(v[k]) || v[k] > 5000 || v[k] < (k === 'g' ? -0.5 : 0)
    )
      throw Error('Pole ' + k)
    next[k] = v[k]
  }
  if (!next.t || next.kerf > 2 || next.power > 100 || next.passes < 1)
    throw Error('Sprawdź parametry materiału.')
  if (!acceptsFrameThickness(next.t)) return ui()
  parseProject(JSON.stringify({ ...p, ...next }))
  if (p.unit || (p.bx && p.t !== next.t) || (p.survey16 && p.t !== next.t))
    return alert('Najpierw ustaw grubość w generatorze i wyłącz miniaturę.')
  if (p.niet && (next.t !== p.t || (next.g != null && next.g !== p.g))) {
    if (next.t < 2 || next.t > 6 || p.niet < millMin(next.t))
      return alert('Profil nie pasuje do wymiarów makiety.')
    if (!confirm('Zmiana profilu odtworzy domyślną geometrię walcowni. Kontynuować?')) return
    if (nietNew(p.niet, next.t, next.g ?? p.g) === false) return
    next.g = p.g
  } else {
    if (p.kind === 'latarnia' && next.t > Math.min(p.w, p.d) / 14 && p.t !== next.t)
      return alert('Zwiększ wymiary latarni dla tej grubości.')
    push()
    if (p.t !== next.t) updateKit('t', next.t)
  }
  Object.assign(p, next)
  ui()
}
