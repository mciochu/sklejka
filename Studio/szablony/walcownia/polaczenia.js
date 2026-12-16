// Pozycja każdej szczeliny jest wyliczana z bieżącego styku dwóch ścian.
// Zmiana położenia usuwa stare wycięcie. Brak podparcia blokuje plik produkcyjny.
function millLinks() {
  const parts = p.parts.filter((o) => o.ntKey),
    byKey = new Map(parts.map((o) => [o.ntKey, o]))
  let k = (p.niet / millMeasure().x) * (p.unit || 1),
    t = p.t,
    g = p.g,
    eq = (a, b) => Math.abs(a - b) < 0.0001
  function fail(o, msg) {
    features.get(o).millError = msg
  }
  function pair(a, b, type, u, z0, z1) {
    links.push({ a, b, type, line: [raw(a, u, z0, t / 2), raw(a, u, z1, t / 2)] })
  }
  for (let a of parts) {
    if (a.ntKey === 'EF' && a.ntSurvey === 3) continue
    if (a.r === 'Płasko' || tilted(a)) {
      fail(a, 'Pochylenie rozłączyło ściany.')
      continue
    }
    let skin = a.ntLaminate || { A2: 'A1', B2: 'B1' }[a.ntKey]
    if (skin) {
      let b = byKey.get(skin)
      if (!b || tilted(b) || a.r === 'Płasko' || b.r === 'Płasko' || bearing(a) !== bearing(b)) {
        fail(a, 'Brak pasującego lica.')
        continue
      }
      let [u, s] = local(b, ...raw(a, 0, 0, t / 2)),
        along = a.r === 90 ? 1 : 0,
        dx = (a.ntHome[along] - b.ntHome[along]) * (p.unit || 1),
        offset = along ? a.ntHome[0] - b.ntHome[0] : b.ntHome[1] - a.ntHome[1]
      if (
        !eq(u, dx) ||
        !eq(s - t / 2, Math.sign(offset) * t) ||
        !eq(b.w, b.ntHome[3] * (p.unit || 1)) ||
        !eq(b.h, b.ntHome[4] * (p.unit || 1)) ||
        !eq(a.z, b.z) ||
        !eq(a.w, a.ntHome[3] * (p.unit || 1)) ||
        !eq(a.h, a.ntHome[4] * (p.unit || 1))
      ) {
        fail(a, 'Warstwy muru wymagają wyrównania.')
        continue
      }
      pair(a, b, 'Klejenie lic', a.w / 2, 0, a.h)
    }
    for (let { side, hosts, bands } of a.ntEnds || []) {
      let u = side ? a.w : 0,
        sg = side ? 1 : -1,
        holes = []
      for (let [j, key] of hosts.entries()) {
        let b = byKey.get(key)
        if (!b || b.r === 'Płasko' || tilted(b) || bearing(a) % 180 === bearing(b) % 180) break
        let [v, s] = local(b, ...raw(a, u + sg * (j + 0.5) * t, 0, t / 2))
        if (!eq(s, t / 2) || v <= t / 2 || v >= b.w - t / 2) break
        holes.push({ b, v })
      }
      if (
        holes.length !== hosts.length ||
        cornerHeight(a, side) < bands.at(-1)[1] * k + 3 * (p.unit || 1)
      ) {
        fail(a, 'Rozłączony czop po stronie ' + hosts.join(' / ') + '. Sprawdź styk murów.')
        continue
      }
      for (let [lo, hi] of bands) features.get(a).sides[side].push([lo * k, hi * k, -t * hosts.length])
      for (let { b, v } of holes) {
        for (let [lo, hi] of bands)
          features
            .get(b)
            .slots.push(rect(v - (t + g) / 2, a.z - b.z + lo * k - g / 2, t + g, (hi - lo) * k + g))
        pair(a, b, 'Czopy boczne × ' + bands.length, u, bands[0][0] * k, bands.at(-1)[1] * k)
      }
    }
  }
  if (millFlat()) {
    let plate = byKey.get('EF'),
      W = byKey.get('W'),
      V = byKey.get('V')
    let half = (9 * k + g) / 2,
      h = t + Math.max(0, g / 2)
    // Potwierdź oba styki przed wycięciem pierwszego wcięcia. Otwory
    // przesuwają się z EF, dopóki belka ma oparcie w obu brzegach.
    let seats = []
    if (
      plate &&
      W &&
      V &&
      plate.r === 'Płasko' &&
      !tilted(plate) &&
      !(plate.rz % 360) &&
      eq(plate.w, 112 * k + t) &&
      eq(plate.h, 139 * k) &&
      JSON.stringify(plate.points) === JSON.stringify(plate.ntProfile)
    ) {
      for (let [b, x] of [
        [W, t / 2],
        [V, plate.w - t / 2]
      ]) {
        if (!b || tilted(b) || bearing(b) !== 90 || !eq(plate.z, b.z)) break
        let [u, s] = local(b, ...raw(plate, x, 35 * k))
        let C = byKey.get('C'),
          near = C ? C.y : V.y,
          far = V.y + V.w
        if (
          !eq(s, t / 2) ||
          u - half < 0 ||
          u + half > b.w ||
          plate.y < near - 0.0001 ||
          plate.y + plate.h > far + 0.0001
        )
          break
        let base = outline2.base(b),
          z = h + 3 * (p.unit || 1) + kerf()
        let seat = rect(u - half, 0.0001, 2 * half, z)
        if (!inside(seat[0], base) || collide(seat, base)) break
        seats.push({ b, x, u })
      }
    }
    if (seats.length !== 2)
      fail(
        plate || W || V || parts[0],
        'Przywróć poziomy kanał EF między ścianami W i V, przy ich dolnej krawędzi.'
      )
    else
      for (let { b, x, u } of seats) {
        features.get(b).cuts.push({ x: u, y: 0, mid: h, half })
        pair(plate, b, 'Płaski kanał · podcięcie od dołu', x, 30.5 * k, 39.5 * k)
      }
  } else if (isFlight()) {
    let E = byKey.get('E'),
      F = byKey.get('F')
    if (E && F) {
      let u = local(E, ...raw(F, 0, 0, t / 2))[0],
        v = local(F, ...raw(E, 0, 0, t / 2))[0],
        half = (t + g) / 2
      if (
        !eq(E.z, F.z) ||
        !eq(E.w, 112 * k - t) ||
        !eq(F.w, (F.ntSurvey === 2 ? 139 : 133) * k) ||
        !eq(u, E.w / 2) ||
        !eq(v, 35 * k) ||
        bearing(E) % 180 === bearing(F) % 180 ||
        !eq(E.h, 18 * k) ||
        !eq(F.h, 20 * k) ||
        [E, F].some((o) => JSON.stringify(o.points) !== JSON.stringify(o.ntProfile))
      )
        fail(F, 'Wyrównaj rdzeń F i próg E.')
      else {
        features.get(E).cuts.push({ x: u, y: E.h, mid: 9 * k, half })
        features.get(F).cuts.push({ x: v, y: 0, mid: 9 * k, half })
        pair(E, F, 'Zakładka E × F', u, 0, E.h)
      }
    } else if (E || F) fail(E || F, 'Brak części zakładki E × F.')
  }
  // Nie pozwól, aby po usunięciu ściany dwie niezależne grupy przeszły kontrolę.
  let seen = new Set(parts.slice(0, 1))
  for (let i = 0; i < parts.length; i++)
    for (let { a, b } of links)
      if (seen.has(a) || seen.has(b)) {
        seen.add(a)
        seen.add(b)
      }
  for (let o of parts)
    if (!seen.has(o) && !features.get(o).millError) fail(o, 'Fragment odłączony od reszty walcowni.')
}
