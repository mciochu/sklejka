function millOutline(crest, arches = []) {
  let a = [[0, 0]]
  for (let [x, z, r, ry = r] of arches) {
    a.push([x - r, 0])
    for (let j = 0; j <= 36; j++) {
      let ang = (Math.PI * j) / 36
      a.push([x - r * Math.cos(ang), z + ry * Math.sin(ang)])
    }
    a.push([x + r, 0])
  }
  return [...a, [crest.at(-1)[0], 0], ...crest.slice().reverse()]
}
function nietNew(w = 520, t = 3, luz = p.niet ? p.g : p.g || 0.08) {
  if (
    arguments.length &&
    p.niet &&
    !p.parts.some((a) => a.ntKey) &&
    !confirm(
      'Zastąpić poprzednią makietę projektem bez podstawy? Zmiany w starej geometrii nie zostaną przeniesione.'
    )
  ) {
    ui()
    return false
  }
  const flight = !arguments.length || isFlight() || !p.parts.some((a) => a.ntKey),
    dim = flight ? flightSize : millSize,
    min = flight ? flightMinimum(t) : millMin(t)
  if (!(t >= 2 && t <= 6 && w >= min && w <= 1800))
    return alert(
      'Dla sklejki ' + fmt(t) + ' mm wybierz szerokość od ' + min + ' do 1800 mm. Grubości od 2 do 6 mm.'
    )
  let k = w / dim.x,
    g = Math.max(-0.5, Math.min(1, luz)),
    parts = flight
      ? flightBuild(
          w,
          t,
          !arguments.length || !isFlight() || millDuo(),
          !arguments.length || !isFlight() || millFlat()
        )
      : millBuild(w, t)
  let keep = arguments.length > 0 && p.niet && p.parts.some((a) => a.ntKey) && !p.unit
  if (keep) {
    let ratio = w / p.niet,
      byKey = new Map(parts.map((a) => [a.ntKey, a]))
    parts = p.parts.map((old) => {
      let a = byKey.get(old.ntKey)
      if (!a || !old.ntHome) {
        let extra = structuredClone(old)
        adjustHoles(extra, old.w * ratio, old.h * ratio)
        for (let key of ['w', 'h', 'x', 'y', 'z']) extra[key] *= ratio
        return extra
      }
      for (let key of ['id', 'name', 'r', 'rx', 'ry', 'rz', 'locked', 'hidden', 'pattern', 'ntGroup'])
        if (old[key] !== undefined) a[key] = structuredClone(old[key])
      if (old.ntProfile && JSON.stringify(old.points) !== JSON.stringify(old.ntProfile)) {
        a.points = structuredClone(old.points)
      }
      for (let [j, key] of ['x', 'y', 'z'].entries()) a[key] += (old[key] - old.ntHome[j]) * ratio
      a.w *= old.w / old.ntHome[3]
      a.h *= old.h / old.ntHome[4]
      a.holes = structuredClone(old.holes)
      for (let h of a.holes) {
        h.x *= ratio
        h.y *= ratio
        // Korekta przesunięcia lokalnego początku po zmianie grubości płyt licowych.
        if (flight && h.type === 'Łuk' && old.ntKey === 'W') h.x += 2 * (p.t * ratio - t)
        if (flight && h.type === 'Łuk' && (old.ntKey === 'D' || old.ntKey === 'D2'))
          h.x += (p.t * ratio - t) / 2
        if (!h.fixed) {
          h.size *= ratio
          if (h.height) h.height *= ratio
        }
      }
      return a
    })
  }
  push()
  restore({
    ...p,
    kind: 'free',
    niet: w,
    survey16: undefined,
    w,
    d: dim.y * k,
    h: dim.z * k,
    t,
    g,
    parts,
    locks: keep ? p.locks : [],
    unit: undefined,
    bx: undefined,
    auto: true,
    shared: !!keep && p.shared
  })
  if (!p.parts.some((o) => o.ntKey)) nietView(-0.69, 0.325)
}
