function profileSave() {
  let name = prompt('Nazwa profilu lasera i materiału', 'Sklejka ' + fmt(p.t) + ' mm')
  if (!name) return
  let obj = { name }
  for (let k of [
    't',
    'kerf',
    'power',
    'g',
    'n',
    'bw',
    'bh',
    'grain',
    'gap',
    'sheetPrice',
    'speed',
    'rate',
    'passes'
  ])
    obj[k] = p[k]
  try {
    localStorage.setItem('sklejka.profile.' + name, JSON.stringify(obj))
    ui()
  } catch {
    alert('Brak dostępu do pamięci lokalnej. Parametry zostaną zapisane w projekcie.')
  }
}
function profiles() {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith('sklejka.profile.'))
      .map((k) => JSON.parse(localStorage.getItem(k)))
  } catch {
    return []
  }
}
function applyProfile(n) {
  if (!n) return
  try {
    setProfile(profiles()[n - 1])
  } catch (e) {
    alert(e.message)
  }
}
function sample() {
  const d=p.t+6, w=7*d+8, h=30
  if(p.unit)return alert('Wyjdź z miniatury przed wykonaniem próbki.')
  const correction=p.compensate&&!p.shared?kerf():0
  if(p.t-.15<=correction || correction>=2)return alert('Próbka jest zbyt wąska dla tej grubości lub tego rzazu.')
  const items=[[rect(1,1,7*d+6,28),
    ...Array.from({length:7},(_,j)=>rect(6+j*d,6,p.t+(j-3)*.05,18))]]
  try {
    const data=correction?compensatedSheet(items,w,h,correction):items
    alert('Od lewej luz od −0,15 do +0,15 mm co 0,05 mm. '+(correction
      ? 'Uwzględniono rzaz '+fmt(correction)+' mm. Wyłącz kompensację w LightBurn.'
      : 'Próbka nominalna. Zastosuj te same ustawienia co przy projekcie.'))
    save('proba.svg',svg(w,h,data))
  } catch(e){alert(e.message)}
}

// files
const projectLimits = Object.freeze({ parts:300, holes:500, thickness:100 })
function canAddParts(n=1) {
  if (p.parts.length+n<=projectLimits.parts) return true
  alert('Limit projektu to 300 części. Usuń część lub utwórz nowy projekt.')
  return false
}
function canAddHoles(o,n=1) {
  if (o.holes.length+n<=projectLimits.holes) return true
  alert('Na jednej części może być łącznie 500 otworów i grawerów.')
  return false
}
function projectOverLimit(x) {
  return x.parts.length>projectLimits.parts || x.t>projectLimits.thickness ||
    x.parts.some(o=>o.holes.length>projectLimits.holes)
}
function projectText(){
  const text=JSON.stringify(p)
  try { parseProject(text) }
  catch {
    alert('Zapis wstrzymany. Sprawdź wymiary, limit 300 części, 500 otworów z grawerami na panel i grubość do 100 mm. Możesz cofnąć ostatnią zmianę.')
    return null
  }
  return text
}
function parseProject(text, recovery=false) {
  let x = JSON.parse(text),
    num = (v, min = -50000, max = 50000) =>
      typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
  let pts = (a) =>
    Array.isArray(a) &&
    a.length >= 3 &&
    a.length <= 6000 &&
    a.every((v) => Array.isArray(v) && v.length === 2 && v.every((n) => num(n)))
  function check(cond) {
    if (!cond) throw Error('Niepoprawne dane projektu')
  }
  check(
    Array.isArray(x.parts) &&
      x.parts.length <= (recovery ? 600 : projectLimits.parts) &&
      num(x.t, 0.1, recovery ? 5000 : projectLimits.thickness) &&
      num(x.n, 2) &&
      num(x.bh, 10) &&
      num(x.bw, 10) &&
      num(x.gap, 1) &&
      num(x.g, -x.t + 0.01)
  )
  for (let k of ['w', 'h', 'd', 'over', 'rate', 'speed', 'sheetPrice', 'passes'])
    if (x[k] != null) check(num(x[k], 0))
  let old = !x.version && x.parts[4]?.name === 'Podstawa'
  if (old) {
    x.kind = 'lamp'
    x.parts.slice(0, 5).forEach((a, j) => (a.role = j))
  }
  if (x.bx)
    check(
      typeof x.bx.name === 'string' &&
        Array.isArray(x.bx.issues) &&
        x.bx.values &&
        typeof x.bx.values === 'object'
    )
  if (x.niet != null) check(num(x.niet, 1))
  x.power = numBound(x.power, 0, 100, 0)
  x.compensate = x.compensate === true
  if (x.unit != null) check(num(x.unit, 0.001, 100))
  x.shared = x.shared === true
  if (x.baseRim != null) check(num(x.baseRim, 0))
  let legacy = x.version === 6
  x.version = 9
  x.kerf = numBound(x.kerf, 0, 2, 0.2)
  check(x.kind === undefined || Object.hasOwn(titles, x.kind))
  const millKeys = new Set()
  for (let a of x.parts) {
    check(
      typeof a.name === 'string' &&
        num(a.w, 0.01) &&
        num(a.h, 0.01) &&
        ['x', 'y', 'z'].every((k) => num(a[k])) &&
        ['rx', 'ry', 'rz'].every((k) => num(a[k] ?? 0)) &&
        [0, 90, 180, 270, 'Płasko'].includes(a.r) &&
        Array.isArray(a.holes) &&
        a.holes.length <= (recovery ? 2000 : projectLimits.holes)
    )
    if (a.bxCuts)
      check(
        Array.isArray(a.bxCuts) &&
          a.bxCuts.every(
            (l) =>
              Array.isArray(l) &&
              l.every((v) => Array.isArray(v) && v.length === 2 && v.every((n) => num(n)))
          )
      )
    if (a.bxHome)
      check(
        Array.isArray(a.bxHome) && a.bxHome.length === 4 && Number.isInteger(a.bxIndex) && a.bxIndex >= 0
      )
    if (a.points) check(pts(a.points))
    if (a.ntHome)
      check(
        Array.isArray(a.ntHome) &&
          a.ntHome.length === 5 &&
          a.ntHome.every((v) => num(v)) &&
          a.ntHome[3] > 0 &&
          a.ntHome[4] > 0 &&
          Number.isInteger(a.ntIndex) &&
          a.ntIndex >= 0 &&
          a.ntIndex < 300
      )
    if (a.ntKey != null) {
      check(
        x.niet &&
          a.points &&
          a.ntHome &&
          typeof a.ntKey === 'string' &&
          (a.ntWall === 22
            ? /^(?:[ABR][12]|[CD]2?|EF|[EVW]|S|F[1-8]?|[LP][12345](?:[1-9][ab])?)$/
            : /^(?:[AB][12]|[CD]|[LP](?:[1-9]|10))$/
          ).test(a.ntKey) &&
          !millKeys.has(a.ntKey)
      )
      millKeys.add(a.ntKey)
      check(!a.ntProfile || pts(a.ntProfile))
      let d = a.ntDecor,
        triplet = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => num(n))
      check(
        d &&
          typeof d === 'object' &&
          ['arches', 'piers'].every(
            (k) =>
              !d[k] ||
              (Array.isArray(d[k]) && d[k].length <= (a.ntWall === 22 ? 12 : 3) && d[k].every(triplet))
          ) &&
          (!d.eye || triplet(d.eye))
      )
      if (a.ntEnds)
        check(
          Array.isArray(a.ntEnds) &&
            a.ntEnds.length <= 2 &&
            a.ntEnds.every(
              (e) =>
                [0, 1].includes(e.side) &&
                Array.isArray(e.hosts) &&
                e.hosts.length === 1 &&
                typeof e.hosts[0] === 'string' &&
                Array.isArray(e.bands) &&
                e.bands.length >= 1 &&
                e.bands.length <= 2 &&
                e.bands.every(
                  (b) => Array.isArray(b) && b.length === 2 && num(b[0], 0) && num(b[1], b[0] + 0.01)
                )
            )
        )
    }
    if (a.pattern) a.pattern = normalizeMotif(a.pattern)
    if (legacy && x.kind === 'latarnia' && a.butt && a.holes.length) {
      let small = a.role >= 6,
        oldPattern = lattice(a, small, x.t, x.diamonds || 3)
      if (JSON.stringify(oldPattern) === JSON.stringify(a.holes)) {
        a.holes = []
        a.pattern = defaultMotif(a, small, x.diamonds || 3)
      }
    }
    if (
      a.holes.some(
        (h) => h.contours && (!Array.isArray(h.contours) || !h.contours.every(pts) || !h.engrave)
      )
    )
      throw Error('Obrys')
    if (a.hinge) {
      let h = a.hinge
      check(
        ['left', 'right'].includes(h.side) &&
          num(h.pin, 3.3 * (x.unit || 1) - 1e-6, 12 * (x.unit || 1) + 1e-6) &&
          num(h.gap, 0.05 * (x.unit || 1), 30) &&
          num(h.play, 0.2 * (x.unit || 1) - 1e-6, 1.5 * (x.unit || 1) + 1e-6) &&
          num(h.angle, 0, 100)
      )
    }
    if (a.role != null) check(Number.isInteger(a.role) && a.role >= 0)
    for (let h of a.holes)
      check(
        num(h.size, 0.001) &&
          num(h.x) &&
          num(h.y) &&
          (!h.height || num(h.height, 0.001)) &&
          (!h.points || pts(h.points))
      )
  }
  check(!x.locks || (Array.isArray(x.locks) && x.locks.every((l) => Array.isArray(l) && l.length === 2)))
  return x
}
async function openFile(el) {
  let file = el.files[0]
  if (!file) return
  let old = p
  try {
    let x = parseProject(await file.text(),true)
    if (projectOverLimit(x) && !confirm('Otworzyć do odzyskania? Przed ponownym zapisem zmniejsz projekt do 300 części, 500 otworów i grawerów na panel oraz 100 mm grubości. Oryginał pozostanie bez zmian.')) {
      el.value=''
      return
    }
    push()
    restore(x)
  } catch {
    restore(old)
    alert('Nieprawidłowy projekt. Otwórz plik JSON zapisany w Sklejce.')
  }
  el.value = ''
}
