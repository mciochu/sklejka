let exactScale = false,
  measuring = false,
  scaleAxis = 'z',
  scaleNotice = '',
  sizeNow = []
function bounds3() {
  let low = [Infinity, Infinity, Infinity],
    high = low.map(() => -Infinity)
  for (let o of p.parts)
    for (let [u, v] of geom(o)[0])
      for (let s of [0, p.t]) {
        let pt = xyz(o, u, v, s)
        for (let k = 0; k < 3; k++) {
          low[k] = Math.min(low[k], pt[k])
          high[k] = Math.max(high[k], pt[k])
        }
      }
  return high.map((v, k) => (p.parts.length ? v - low[k] : 0))
}
function scalePanel() {
  if (!p.parts.length) return ''
  return (
    '<div class="resizer"><b>Rozmiar całego modelu</b><div aria-live="polite" id="sizeNow"></div><select aria-label="Tryb skalowania" style="width:100%" onchange="switchScale(this.value)"><option value="fit">Dopasuj do sklejki</option><option value="exact" ' +
    (exactScale || p.unit ? 'selected' : '') +
    '>Miniatura proporcjonalna</option></select><div class="row"><select aria-label="Skaluj według" id="scaleBy" onchange="scaleAxis=this.value;fillScale()">' +
    [
      ['z', 'Wys. całkowita · mm'],
      ['x', 'Szerokość · mm'],
      ['y', 'Głębokość · mm'],
      ['m', 'Mnożnik ×'],
      ['p', 'Procent %']
    ]
      .map(
        ([k, l]) =>
          '<option value="' + k + '" ' + (scaleAxis === k ? 'selected' : '') + '>' + l + '</option>'
      )
      .join('') +
    '</select><input id="sizeValue" aria-label="Wartość skali" type=number min=".01" step="any" onkeydown="if(event.key===\'Enter\')applySize()"></div>' +
    row(...[0.5, 0.75, 1.5, 2, 3].map((n) => btn('×' + n, 'applySize(' + n + ')'))) +
    '<button class="primary" onclick="applySize()">Zastosuj rozmiar</button><small id="scaleInfo">' +
    (exactScale || p.unit
      ? 'Podgląd bez eksportu. Skaluje też grubość sklejki.'
      : (p.parts.some(o=>o.hinge) ? 'Szerokość × głębokość × wysokość po zamknięciu.' : 'Szerokość × głębokość × wysokość.')) +
    '</small></div>'
  )
}
function switchScale(value) {
  let entry = $('sizeValue').value
  exactScale = value === 'exact'
  if (!exactScale && p.unit) {
    let base = miniature(p, 1 / p.unit)
    delete base.unit
    push()
    p = base
    q = p.parts[i]
    view = null
    zoom = 1
    pan = [0, 0]
    page = 0
  }
  ui()
  if (entry !== '') $('sizeValue').value = fmt(Number(entry))
}
function fillScale() {
  if ($('sizeValue'))
    $('sizeValue').value =
      scaleAxis === 'm' ? 1 : scaleAxis === 'p' ? 100 : fmt(sizeNow['xyz'.indexOf(scaleAxis)] || 0)
}
function resizeCandidate(src, k, factors) {
  let dst = structuredClone(src),
    [sx, sy, sz] = factors,
    old = makeKit(src)
  dst.w *= sx
  dst.h *= sz
  dst.d *= sy
  let rim = 3.1 + kerf()
  for (let { hinge: h } of src.parts)
    if (h)
      rim = Math.max(
        rim,
        3.1 + kerf() + (Math.hypot(h.pin, src.t) + h.play - Math.min(src.t, h.pin)) / 2
      )
  dst.over = Math.max(rim, src.over * k)
  dst.baseRim = Math.max(3.1 + kerf(), (src.baseRim ?? 8) * k)
  if (src.kind === 'latarnia') {
    let min = Math.max(40, 13.4 * src.t)
    dst.w = Math.max(min, dst.w)
    dst.d = Math.max(min, dst.d)
    dst.tower = Math.max(15, src.t * 5, (src.tower || 42) * sz)
  }
  let next = makeKit(dst)
  dst.parts.forEach((o, j) => {
    let a = old[o.role],
      b = next[o.role],
      orig = src.parts[j]
    if (a && b) {
      let w = (b.w * o.w) / a.w,
        h = (b.h * o.h) / a.h
      if (
        JSON.stringify(o.holes, (_, v) => (typeof v === 'number' ? +v.toFixed(7) : v)) ===
        JSON.stringify(a.holes, (_, v) => (typeof v === 'number' ? +v.toFixed(7) : v))
      )
        o.holes = b.holes
      else adjustHoles(o, w, h)
      if (o.hoop && JSON.stringify(o.points) === JSON.stringify(a.points)) o.points = b.points
      o.w = w
      o.h = h
      for (let [m, key] of ['x', 'y', 'z'].entries()) o[key] = b[key] + (orig[key] - a[key]) * factors[m]
      o.ry = b.ry + (orig.ry - a.ry)
    } else {
      let w = o.w * (o.r === 90 || o.r === 270 ? sy : sx),
        h = o.h * (o.r === 'Płasko' ? sy : sz)
      adjustHoles(o, w, h)
      o.w = w
      o.h = h
      o.x *= sx
      o.y *= sy
      o.z *= sz
    }
    if (o.radius) o.radius = Math.max(0.5, o.radius * k)
    let d = o.pattern
    if (d) {
      for (let key of ['web', 'up', 'down', 'left', 'right', 'w', 'h']) d[key] = Math.max(3, d[key] * k)
      d.gx *= k
      d.gy *= k
    }
  })
  return dst
}
function savedContacts(src) {
  return links.map(({ a, b, type, line }) => {
    let j = src.parts.indexOf(a),
      l = src.parts.indexOf(b)
    let side = (o) => (local(o, ...line[0])[0] < o.w / 2 ? 0 : 1)
    return { j, l, type, u: side(a), v: side(b), roof: b.r === 'Płasko' && b.z > a.z }
  })
}
function realign(dst, contacts) {
  for (let pass = 0; pass < 3; pass++)
    for (let { j, l, type, u, v, roof } of contacts) {
      let a = dst.parts[j],
        b = dst.parts[l],
        t = dst.t
      if (!a || !b || (a.role != null && b.role != null)) continue
      if (b.r === 'Płasko' && a.r !== 'Płasko') {
        if (b.role == null && roof) b.z = a.z + a.h
        else if (a.role == null) a.z = roof ? b.z - a.h : b.z + t
        else b.z = a.z - t
      } else if (type.startsWith('Ząbki')) {
        let A = raw(a, u ? a.w - t / 2 : t / 2, 0, t / 2),
          B = raw(b, v ? b.w - t / 2 : t / 2, 0, t / 2)
        let o = b.role == null ? b : a,
          d = o === b ? 1 : -1
        o.x += (A[0] - B[0]) * d
        o.y += (A[1] - B[1]) * d
      } else if (type.startsWith('Wpusty') && a.role == null) {
        let pt = raw(a, u ? a.w : 0, 0, t / 2),
          [x, s] = local(b, ...pt),
          target = raw(b, x, 0, s < t / 2 ? 0 : t)
        a.x += target[0] - pt[0]
        a.y += target[1] - pt[1]
      }
    }
}
function applySize(quick) {
  if (p.survey16) {
    let a = quick ? 'm' : scaleAxis,
      v = quick ?? Number($('sizeValue').value),
      k = a === 'm' ? v : a === 'p' ? v / 100 : v / bounds3()['xyz'.indexOf(a)]
    if (
      !(k > 0 && isFinite(k)) ||
      !confirm('Przeliczyć model od pomiarów? Utracisz ręczne zmiany obrysów i położenia.')
    )
      return
    try {
      let scale = p.survey16.scale / k,
        parts = ntMake(p.survey16.rows, scale, p.t)
      push()
      restore({ ...p, parts, locks: [], survey16: { ...p.survey16, scale } })
    } catch (e) {
      alert(e.message)
    }
    return
  }
  if (p.niet && !exactScale) {
    let dim = bounds3(),
      val = quick ?? Number($('sizeValue').value),
      a = quick ? 'm' : scaleAxis
    return nietNew(
      a === 'x'
        ? val
        : a === 'y'
        ? (val * millMeasure().x) / millMeasure().y
        : a === 'z'
        ? (val * millMeasure().x) / millMeasure().z
        : (p.niet * val) / (a === 'p' ? 100 : 1),
      p.t
    )
  }
  if (!p.parts.length || drag) return
  if (
    p.bx &&
    !exactScale &&
    !p.unit &&
    !confirm(
      'Skalowanie obrysów zmieni także wymiary wpustów. Aby zachować pasowanie, wybierz Parametry przy nazwie generatora. Skalować obrysy?'
    )
  )
    return
  const src = p,
    oldPage = page,
    contacts = savedContacts(p),
    dims = bounds3(),
    val = quick ?? Number($('sizeValue').value),
    axis = quick ? 'm' : scaleAxis
  let idx = 'xyz'.indexOf(axis),
    k = axis === 'm' ? val : axis === 'p' ? val / 100 : val / dims[idx]
  const frame=src.parts.some(o=>o.frameCode==='base'&&o.frameFloor)
  if(frame && !exactScale && !src.unit && idx===2)k=(val-src.t)/(dims[2]-src.t)
  let target = dims.map((n) => n * k)
  if (!Number.isFinite(k) || k <= 0 || Math.max(...target) > 5000 || k > 100)
    return alert('Podaj dodatni wymiar. Maksymalny gabaryt to 5000 mm.')
  let factors = [k, k, k],
    ready
  try {
    measuring = true
    for (let pass = 0; pass < 12; pass++) {
      if (exactScale || src.unit) {
        p = miniature(src, k)
        rebuild()
        break
      }
      if(frame){
        p=resizeFrame(src,k)
        rebuild()
        break
      }
      p = resizeCandidate(src, k, factors)
      if (p.parts.some((o) => o.w < 3 || o.h < 3 || !Number.isFinite(o.w + o.h)))
        throw Error('Któraś część byłaby mniejsza niż 3 mm.')
      realign(p, contacts)
      rebuild()
      let measured = bounds3()
      if (src.kind === 'latarnia' && Math.abs(measured[2] - target[2]) > 0.0001) {
        let diff = target[2] - measured[2]
        factors[2] += diff / (src.h + (p.tower > Math.max(15, 5 * p.t) ? src.tower : 0))
        if (factors[2] * src.h < 9)
          throw Error('Za mało miejsca na korpus. Wybierz miniaturę z grubością.')
      }
      if (measured.every((n, j) => Math.abs(n - target[j]) < 0.001)) break
      for (let j = 0; j < 3; j++)
        if (!(j === 2 && src.kind === 'latarnia') && dims[j] > src.t + 0.001)
          factors[j] *= target[j] / Math.max(measured[j], 0.1)
    }
    measuring = false
    let pack = layout(),
      actual = bounds3()
    if (idx >= 0 && Math.abs(actual[idx] - val) > 0.02)
      throw Error('Nie można uzyskać tego wymiaru przy stałej grubości materiału.')
    if (
      contacts.some(
        ({ j, l }) =>
          !links.some((z) => [z.a, z.b].includes(p.parts[j]) && [z.a, z.b].includes(p.parts[l]))
      )
    )
      throw Error('Ten rozmiar rozłączyłby części. Wybierz inny rozmiar.')
    let error = findings.find((a) => a.fatal && !a.msg.startsWith('Za duży element'))
    if (error && !p.unit && !p.bx) throw Error(p.parts[error.j]?.name + ' · ' + error.msg)
    ready = p
  } catch (err) {
    measuring = false
    p = src
    page = oldPage
    layout()
    alert('Nie zmieniono projektu. ' + err.message)
    return
  }
  p = src
  push()
  p = ready
  q = p.parts[i]
  view = null
  zoom = 1
  pan = [0, 0]
  page = 0
  selectedHole = -1
  ui()
  if ($('scaleInfo'))
    $('scaleInfo').textContent = p.unit
      ? 'Podgląd · sklejka ' + fmt(p.t) + ' mm. ' + (currentLayout.bad ? 'Eksport zablokowany.' : '')
      : currentLayout.bad
      ? 'Model przeskalowany. Powiększ arkusz przed eksportem.'
      : 'Skala ×' + fmt(k) + ' · arkusze: ' + bill.count + ' · Cofnij przywróci poprzedni rozmiar.'
}
