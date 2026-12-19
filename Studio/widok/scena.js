function path(a) {
  return a
    .map((l) => 'M' + l.map((v) => v.map((x) => +x.toFixed(5)).join(',')).join('L') + 'Z')
    .join(' ')
}
function draw() {
  W = c.width = c.clientWidth
  H = c.height = c.clientHeight
  hits = []
  let { items, bad } = layout()
  statusbar.textContent =
    p.parts.length +
    ' części   •   ' +
    fmt(p.t) +
    ' mm   •   ' +
    (bad
      ? findings.find((a) => a.fatal)?.msg || 'Sprawdź projekt.'
      : 'Arkusz ' + fmt(p.bw) + ' × ' + fmt(p.bh) + ' mm') +
    '   •   Przed cięciem sprawdź obrysy i pasowanie.'
  function paint(a, j, color) {
    let l = new Path2D(path(a))
    ctx.fillStyle = color
    ctx.fill(l, 'evenodd')
    ctx.strokeStyle = j === i ? '#8de6ca' : '#f1cb92'
    ctx.lineWidth = j === i ? 1.6 : 0.8
    ctx.stroke(l)
    hits.push([l, j])
  }
  if (mode) {
    let m = q ? limits(geom(q)) : null,
      w = mode === 1 ? p.bw : m?.w || 100,
      h = mode === 1 ? p.bh : m?.h || 100
    S = Math.min((W - 50) / w, (H - 130) / h) * zoom
    let tr = ([x, y]) => [W / 2 + (x - w / 2) * S, H / 2 + (y - h / 2) * S]
    ctx.fillStyle = '#202732'
    ctx.fillRect(...tr([0, 0]), w * S, h * S)
    if (mode === 2 && q) {
      paint(
        geom(q).map((l) => l.map(([x, y]) => tr([x - m.l, m.t - y]))),
        i,
        '#a8825c'
      )
      bxInk(q, ([x, y]) => tr([x - m.l, m.t - y]))
      editorPaint(tr, m)
    }
    if (mode === 1) {
      items.forEach((a, j) => {
        let obj = currentLayout.placed[j]
        if (obj.oversized || obj.num !== page) return
        paint(
          a.map((l) => l.map(tr)),
          j,
          j === i ? '#438d80' : '#a8825c'
        )
        if (obj.marks?.length) {
          ctx.strokeStyle = '#94caff'
          ctx.lineWidth = 1.3
          ctx.stroke(new Path2D(path(obj.marks.map((l) => l.map(tr)))))
        }
      })
      ctx.strokeStyle = '#ffcb54'
      ctx.lineWidth = 3
      for (let [a, b] of currentLayout.cuts[page].shared) line(tr(a), tr(b), '#ffcb54', 3)
    }
    return
  }
  if (!q) {
    handles = []
    return
  }
  let A = Math.cos(yaw),
    B = Math.sin(yaw),
    C = Math.cos(pitch),
    D = Math.sin(pitch),
    faces = [],
    all = []
  p.parts.forEach((o, j) => {
    let a = geom(o),
      mid = xyz(o, o.w / 2, o.h / 2, p.t / 2)
    function plane(s) {
      return a.map((l) =>
        l.map(([u, v]) => {
          let [x, y, z] = showXYZ(o, u, v, s).map(
              (x, k) => x + (spread / 100) * (mid[k] - [p.w / 2, p.d / 2, p.h / 2][k])
            ),
            r = x * B + y * A,
            b = [x * A - y * B, -z * C - r * D, z * D - r * C]
          all.push(b)
          return b
        })
      )
    }
    let f = plane(0),
      b = plane(p.t)
    function face(a, col) {
      faces.push([a, j, col, a[0].reduce((s, v) => s + v[2], 0) / a[0].length])
    }
    for (let l of [f, b])
      face(l, j === i ? '#fbd29a' : o.r === 'Płasko' ? '#d9b786' : o.r % 180 ? '#dbac74' : '#edc68d')
    f.forEach((l, k) =>
      l.forEach((v, m) => {
        let n = (m + 1) % l.length
        face([[v, l[n], b[k][n], b[k][m]]], '#94633c')
      })
    )
  })
  let bounds = [0, 1].map((k) =>
    all.reduce(([a, b], v) => [Math.min(a, v[k]), Math.max(b, v[k])], [Infinity, -Infinity])
  )
  if (!view) {
    view = bounds.map(([x, y]) => (x + y) / 2)
    view.scale = Math.max(
      0.08,
      Math.min(...bounds.map(([a, b], k) => (k ? H - (studio ? 112 : 180) : W - 90) / (b - a || 1))) *
        (studio ? 0.96 : 0.85)
    )
  }
  S = view.scale * zoom
  if (!studio) grid()
  raster(faces)
  if (!mode && slice === 100 && (!spread || p.parts.some(a=>a.frameCode))) {
    ctx.save()
    ctx.strokeStyle = 'rgba(87,43,17,.64)'
    ctx.lineWidth = Math.min(1.4, Math.max(0.45, S * 0.22))
    ctx.beginPath()
    for (let [j, o] of p.parts.entries())
      if ((o.ntKey || o.frameCode || o.holes.some((h) => h.engrave)) && !o.hidden && (!solo || j === i)) {
        let side = o.r === 'Płasko' || Math.cos(yaw + ((o.r + o.rz) * Math.PI) / 180) > 0 ? p.t : 0
        const mid = xyz(o, o.w / 2, o.h / 2, p.t / 2)
        const shift = mid.map((v,k) => spread / 100 * (v - [p.w/2,p.d/2,p.h/2][k]))
        for (let l of marksOf(o)) {
          let v = l.map(([u, z]) => projectPoint(showXYZ(o, u, z, side).map((v,k)=>v+shift[k])))
          v.forEach(([x, y], n) => {
            let [a, b] = v[(n + 1) % v.length],
              u = Math.floor((x + a) / 2),
              z = Math.floor((y + b) / 2)
            // Przy powiększeniu jedna spoina może przechodzić za wąski filar.
            // Przycinamy ją w buforze widocznych części, także przy brzegu kadru.
            if ((o.frameArt?.measured || o.frameFloor) && Math.max(Math.abs(x-a),Math.abs(y-b))>2) {
              const steps=Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b)))
              let first=-1
              for(let h=0;h<=steps;h++){
                const t=(h+.5)/steps,px=Math.floor(x+(a-x)*t),py=Math.floor(y+(b-y)*t)
                const visible=h<steps && px>=0 && px<W && py>=0 && py<H && owners[py*W+px]===j
                if(visible && first<0) first=h
                if(!visible && first>=0){
                  ctx.moveTo(x+(a-x)*first/steps,y+(b-y)*first/steps)
                  ctx.lineTo(x+(a-x)*h/steps,y+(b-y)*h/steps)
                  first=-1
                }
              }
            } else if (u >= 0 && u < W && z>=0 && z<H && owners[z * W + u] === j) {
              ctx.moveTo(x, y)
              ctx.lineTo(a, b)
            }
          })
        }
      }
    ctx.stroke()
    ctx.restore()
  }
  if (!spread)
    for (let [n, o] of p.parts.entries())
      if (o.bxCuts && !o.hidden && (!solo || n === i))
        bxInk(o, ([x, y]) => projectPoint(showXYZ(o, x, y, p.t)))
}
c.onwheel = (e) => {
  e.preventDefault()
  zoom = Math.max(0.2, Math.min(6, zoom * Math.exp(-e.deltaY * 0.001)))
  draw()
}
function save(name, data) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([data], {
      type: name.endsWith('svg')
        ? 'image/svg+xml'
        : name.endsWith('zip')
        ? 'application/zip'
        : name.endsWith('obj')
        ? 'text/plain'
        : name.endsWith('png')
        ? 'image/png'
        : 'application/json'
    })
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}

// finishing
