const millCache = new WeakMap()
function millInk(o) {
  const f = features.get(o)
  const code = o.frameCode || o.ntKey
  const survey = o.frameCode ? 3 : o.ntSurvey
  const decor = o.frameArt || o.ntDecor
  if (!f || !decor) return []
  const key = JSON.stringify([
    o.w,
    o.h,
    code, survey, decor, o.frameScale, f.bottom,
    o.points,
    o.holes,
    f.cuts,
    f.sides,
    f.slots,
    p.t,
    p.niet,
    p.unit
  ])
  let old = millCache.get(o)
  if (old?.key === key) return old.out
  let k = o.frameCode ? (o.frameScale || 1) * 320 / 680 : (p.niet / millMeasure().x) * (p.unit || 1),
    outer = notch(cutCustom(outline2.base(o), f, p.t), f.cuts),
    out = []
  const holes = [...o.holes.filter((h) => !h.engrave).map(opening), ...f.slots].map((l) => ({
    l,
    m: limits([l])
  }))
  const { arches = [], eye, broken, face, pier, rail, piers } = decor
  let width = o.w / k,
    height = o.h / k
  function stroke(pts) {
    let a = pts.map(([x, y]) => [x * k, y * k + (decor.lift || 0)]),
      m = limits([a])
    if (!inside(a[0], outer) || collide(a, outer) || area(a) < 0.001) return
    if (
      holes.some(
        ({ m: box, l }) =>
          separation(box, m) <= 0 && (inside(a[0], l) || inside(l[0], a) || collide(a, l))
      )
    )
      return
    out.push(a)
  }
  if (code === 'EF' && survey === 3) {
    // Grawer kamiennych bloków na górnym licu. Powierzchnie pod
    // ścianami są czyste. E i F mają jeden wspólny obrys cięcia.
    const m = width / 2
    function block(l, b, r, t) {
      stroke([
        [m + l, b + 0.25],
        [m + r - 0.4, b],
        [m + r, t - 0.35],
        [m + l + 0.35, t]
      ])
    }
    for (let sign of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        let x = 9.5
        for (let w of row ? [6, 11, 8, 10, 7] : [10, 9, 10, 7, 6]) {
          let y = 31.2 + row * 4.05,
            r = Math.min(x + w, 55 - p.t / (2 * k))
          if (r - x > 2) block(sign > 0 ? x : -r, y, sign > 0 ? r : -x, y + 3.45)
          x += w + 0.57
        }
      }
    }
    if(decor.detail){
      if(decor.measured) measuredStones(m,stroke)
      else dividerStones(m,stroke)
      millCache.set(o,{key,out})
      return out
    }
    let levels = [0, 7, 14, 21, 30, 39, 48, 57, 64, 74, 82, 90, 98, 106, 114, 121, 128, 134, 139]
    let sizes = [9, 9, 8, 8, 8, 5.1, 5.1, 5.1, 8, 9, 7.2, 6.1, 6.1, 5.1, 5.1, 5.1, 3.8, 2]
    for (let j = 0; j < sizes.length; j++) {
      let w = sizes[j],
        b = levels[j] + 0.45,
        z = levels[j + 1] - 0.38
      if (o.frameCode && !j) b = 1.2
      if (j % 2 && w > 4) {
        block(-w, b, -0.32, z)
        block(0.32, b, w, z)
      } else block(-w, b, w, z)
    }
    millCache.set(o, { key, out })
    return out
  }
  // Przy obniżonych sklepieniach łęgi są eliptyczne. Ten wzór jest
  // wyłącznie grawerem na licu od strony rozdzielacza.
  if (decor.spill) {
    for (let x of [width / 2 - 30, width / 2 + 30])
      for (let j = 0; j < 21; j++) {
        let a = (Math.PI * (j + 0.055)) / 21,
          b = (Math.PI * (j + 0.945)) / 21
        stroke(
          [
            [a, 0],
            [a, 1],
            [b, 1],
            [b, 0]
          ].map(([u, s]) => [x + (16.2 + 3.1 * s) * Math.cos(u), 7.4 + (5.45 + 3.55 * s) * Math.sin(u)])
        )
      }
    for (let x of [0.7, width - 7.5])
      for (let z of [0.6, 4.2, 7.8, 11.4])
        stroke([
          [x, z],
          [x + 6.8, z],
          [x + 6.8, z + 3.1],
          [x, z + 3.1]
        ])
    return out
  }
  function masonry(x, y, r, thick, count, full) {
    let step = ((full ? 2 : 1) * Math.PI) / count
    for (let j = 0; j < count; j++) {
      let a = step * (j + 0.045),
        b = step * (j + 0.955),
        mid = (a + b) / 2
      let R = r + thick
      if (!full && j === Math.floor(count / 2)) R += 1.2
      stroke(
        [
          [a, r + 0.45],
          [a, R],
          [mid, R],
          [b, R],
          [b, r + 0.45],
          [mid, r + 0.45]
        ].map(([u, d]) => [x + d * Math.cos(u), y + d * Math.sin(u)])
      )
    }
  }
  if(decor.detail)arcadeJambs(arches,stroke,decor.measured)
  if(decor.detail && code==='W'){
    for(const [x,z,r] of arches.slice(3)){
      for(let j=0;j<7;j++){
        const bottom=.42+j*2.5
        const xs=j%2?[-r,-r*.36,r*.3,r]:[-r,-r*.6,.35,r*.55,r]
        for(let i=1;i<xs.length;i++)stroke([[x+xs[i-1]+.23,bottom],[x+xs[i]-.24,bottom+.14],
          [x+xs[i]-.29,bottom+2.12],[x+xs[i-1]+.34,bottom+2.02]])
      }
    }
  }
  for (let [x, z, r] of arches) {
    if(decor.detail){
      if(decor.measured) firedBricks(x,z,r,stroke)
      else masonry(x,z,r,3.65,31,false)
      continue
    }
    let modern = survey === 2 || survey === 3
    masonry(x, z, r, modern ? 4.1 : 5.25, modern ? 21 : 17, false)
    for (let sign of [-1, 1]) {
      let a = x + sign * (r + 0.5)
      let rows = modern ? 5 : 4
      for (let j = 0; j < rows; j++) {
        let y = 0.5 + ((z - 4) * j) / rows,
          v = y + (z - 4) / rows - 0.55
        let b = a + sign * (j % 2 ? 4.7 : 5.3)
        stroke([
          [a, y],
          [b, y],
          [b, v],
          [a, v]
        ])
      }
      stroke([
        [a, z - 3.1],
        [a + sign * 5.55, z - 3.1],
        [a + sign * 5.55, z - 0.35],
        [a, z - 0.35]
      ])
    }
  }
  if (survey >= 2 && decor.remnant) {
    for (let j = 0; j < 5; j++) {
      let a = (j + 0.06) * 0.14,
        b = (j + 0.94) * 0.14
      stroke(
        [
          [a, 9.95],
          [a, 13.55],
          [b, 13.55],
          [b, 9.95]
        ].map(([u, r]) => [-9.6 + r * Math.cos(u), 18.5 + r * Math.sin(u)])
      )
    }
  }
  if (eye && decor.detail) masonry(...eye,5.4,38,true)
  else if (eye) masonry(...eye, o.frameCode || o.ntWall === 22 ? 4.7 : 5.65, 28, true)
  if (decor.remnant)
    for (let j = 0; j < 13; j++) {
      let a = ((-84 + 10 * j) * Math.PI) / 180,
        b = a + 0.158
      stroke(
        [
          [a, 11],
          [a, 14.4],
          [b, 14.4],
          [b, 11]
        ].map(([u, r]) => [19 + r * Math.cos(u), 59 + r * Math.sin(u)])
      )
    }
  if (broken) {
    let arc = (u, x, y, a, b, c, d) => [
      (1 - u) ** 2 * x + 2 * u * (1 - u) * a + u * u * c,
      (1 - u) ** 2 * y + 2 * u * (1 - u) * b + u * u * d
    ]
    let inner = (u) => arc(u, 60, 73.45, 75.4, 76.4, 76.6, 90)
    let back = (u) => arc(u, 59.2, 68.9, 81.7, 69.8, 81.9, 90)
    for (let j = 0; j < 10; j++) {
      let lo = (j + 0.06) / 10,
        hi = (j + 0.94) / 10
      stroke([inner(lo), inner(hi), back(hi), back(lo)])
    }
    stroke([
      [76.65, 90.5],
      [81.8, 90.5],
      [81, 94],
      [75.6, 94]
    ])
    stroke([
      [75.6, 94.6],
      [80.8, 94.6],
      [79, 99.6],
      [74.9, 96]
    ])
  }
  // Dekoracyjne spoiny. Nie są dokumentacją układu poszczególnych kamieni.
  let seed = code.charCodeAt(0) * 121 + (code.charCodeAt(1) || 0)
  function noise() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  function clear(l, b, r, t) {
    if (
      eye &&
      Math.hypot(Math.max(0, eye[0] - r, l - eye[0]), Math.max(0, eye[1] - t, b - eye[1])) < eye[2] + 6.5
    )
      return false
    if (decor.remnant && l < 35 && t > 44) return false
    if (broken && r > 50 && l < 86 && t > 67) return false
    if (
      arches.some(([x, z, d]) => Math.hypot(Math.max(0, x - r, l - x), Math.max(0, b - z)) < d + (decor.detail && b>=z ? 4 : 6.6))
    ) {
      // Częściowo i całkowicie zamurowane pola w podłużnej ścianie.
      if (
        (decor.detail && b<17.8) || !(survey >= 2) ||
        code !== 'W' ||
        !arches.slice(3).some(([x, z, d]) => {
          let h = Math.max(0, t - z),
            w = Math.max(x - l, r - x)
          return Math.hypot(w, h) < d - 0.15
        })
      )
        return false
    }
    if (rail && !o.frameCode && !piers.some(([u, v]) => l >= u && r <= v)) return false
    return true
  }
  if(decor.measured && !decor.post){
    measuredMasonry(code,width,height,decor,noise,stroke)
  } else if(decor.post && decor.cap){
    const crown=height-decor.cap/k
    const rows=Math.max(1,Math.round(crown/4.5))
    for(let j=0;j<rows;j++){
      const b=j*crown/rows+.25,t=(j+1)*crown/rows-.28
      stroke([[1.25,b],[width-1.25,b+.06],[width-1.25,t],[1.25,t-.05]])
    }
    stroke(rect(.55,crown+.3,width-1.1,height-crown-.85))
  } else if (pier) {
    for (let y = 0.55; y + 5.4 < height; y += 6)
      stroke([
        [0.4, y],
        [width - 0.4, y],
        [width - 0.4, y + 5.5],
        [0.4, y + 5.5]
      ])
  } else {
    for (let y = 0.65, row = 0; y < height; row++) {
      let h = decor.detail ? 2.45 + noise()*1.25 : (survey >= 2 ? 3.15 : 4) + noise() * 1.8
      for (let x = row % 2 ? -4 : 0; x < width; ) {
        let next = x + (decor.detail ? 3.3+noise()*5.4 : (survey >= 2 ? 4.7 : 6) + noise() * 8),
          l = Math.max(0.55, x + 0.35),
          r = Math.min(width - 0.55, next - 0.23),
          t = y + h - 0.58
        if (r - l > 2 && clear(l, y, r, t))
          stroke([
            [l, y + 0.27 * noise()],
            [r - 0.25, y],
            [r, t - 0.35],
            [l + 0.55 * noise(), t],
            [l, y + h * 0.49]
          ])
        x = next
      }
      y += h
    }
  }
  millCache.set(o, { key, out })
  return out
}

// Lico z tyłu musi wyjść z grawerem po zewnętrznej stronie stosu.
// Odwracamy wspólnie obrys, gniazda i grawer dopiero przy rozkładzie na arkuszu.
function millReverse(o) {
  if (o.frameArt) return !!o.frameArt.reverse
  if (o.ntWall === 22) return !!o.ntDecor.reverse
  return /^(A2|B1|[LP](6|8|10))$/.test(o.ntKey)
}
