// Odczytujemy wyłącznie geometrię. Zawartość obcego SVG nie trafia do dokumentu.
function vectorContours(text) {
  const xml = new DOMParser().parseFromString(text, 'image/svg+xml'),
    root = xml.documentElement
  const ns = 'http://www.w3.org/2000/svg',
    create = (tag) => document.createElementNS(ns, tag)
  if (root.localName !== 'svg' || xml.querySelector('parsererror'))
    throw Error('Niepoprawny dokument SVG.')
  let loops = [],
    skipped = 0,
    total = 0
  function paths(d) {
    let chunks = d.trim().split(/(?=[Mm])/),
      out = [],
      first = [0, 0]
    for (let s of chunks) {
      let a = s.match(
        /^([Mm])\s*([-+]?(?:\d*\.?\d+)(?:[eE][+-]?\d+)?)[\s,]*([-+]?(?:\d*\.?\d+)(?:[eE][+-]?\d+)?)/
      )
      if (!a || !/[zZ]\s*$/.test(s)) {
        skipped++
        continue
      }
      let off = a[1] === 'm' ? first : [0, 0]
      first = [Number(a[2]) + off[0], Number(a[3]) + off[1]]
      out.push([s, off])
    }
    return out
  }
  function visit(el, parent) {
    let name = el.localName
    if (
      ['defs', 'title', 'desc', 'metadata', 'style', 'clipPath', 'mask'].includes(name) ||
      el.getAttribute('display') === 'none' ||
      /display:\s*none/.test(el.getAttribute('style'))
    )
      return
    let tr = create('g')
    tr.setAttribute('transform', el.getAttribute('transform') || '')
    let mat = tr.transform.baseVal.consolidate()?.matrix,
      m = mat ? parent.multiply(mat) : parent
    if (name === 'g' || name === 'svg') {
      for (let child of el.children) visit(child, m)
      return
    }
    if (!['path', 'polygon', 'rect', 'circle', 'ellipse'].includes(name)) {
      skipped++
      return
    }
    let arr = name === 'path' ? paths(el.getAttribute('d') || '') : [['', [0, 0]]]
    for (let [d, off] of arr) {
      let node = create(name)
      for (let k of ['points', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r'])
        if (el.hasAttribute(k)) node.setAttribute(k, el.getAttribute(k))
      if (d) node.setAttribute('d', d)
      function project(x, y) {
        let pt = new DOMPoint(x + off[0], y + off[1]).matrixTransform(m)
        return [pt.x, -pt.y]
      }
      let primitive = null
      if (name === 'polygon') primitive = Array.from(node.points, (pt) => project(pt.x, pt.y))
      if (name === 'rect' && !el.hasAttribute('rx') && !el.hasAttribute('ry')) {
        let x = node.x.baseVal.value,
          y = node.y.baseVal.value,
          w = node.width.baseVal.value,
          h = node.height.baseVal.value
        primitive = rect(x, y, w, h).map(([a, b]) => project(a, b))
      }
      if (name === 'ellipse' || name === 'circle') {
        let x = node.cx.baseVal.value,
          y = node.cy.baseVal.value,
          w = (node.rx || node.r).baseVal.value,
          h = (node.ry || node.r).baseVal.value
        primitive = Array.from({ length: 128 }, (_, j) =>
          project(x + w * Math.cos((j * Math.PI) / 64), y + h * Math.sin((j * Math.PI) / 64))
        )
      }
      if (primitive) {
        let l = outline2.clean(primitive)
        if (l.length >= 3 && area(l) > 1e-9) loops.push(l)
        else skipped++
        total += l.length
        if (total > 50000 || loops.length > 500) throw Error('Zbyt wiele konturów.')
        continue
      }
      let length = node.getTotalLength()
      if (!(length > 0)) {
        skipped++
        continue
      }
      let pos = (t) => {
        let v = node.getPointAtLength(t * length),
          pt = new DOMPoint(v.x + off[0], v.y + off[1]).matrixTransform(m)
        return [pt.x, -pt.y]
      }
      let pts = []
      function piece(a, b, A, B, depth) {
        let mid = (a + b) / 2,
          C = pos(mid)
        if (
          depth < 11 &&
          outline2.dist(C, outline2.mix(A, B, 0.5)) > Math.max(1e-8, length * 0.000015)
        ) {
          piece(a, mid, A, C, depth + 1)
          piece(mid, b, C, B, depth + 1)
        } else pts.push(A)
        if (pts.length > 6000) throw Error('Za dużo punktów w jednej ścieżce.')
      }
      let n = Math.max(
        32,
        Math.min(1000, (d.match(/[A-DF-Za-df-z]|[-+]?(?:[0-9.]+)/g) || []).length * 2)
      )
      for (let j = 0; j < n; j++) piece(j / n, (j + 1) / n, pos(j / n), pos((j + 1) / n), 0)
      let mid = Math.floor(pts.length / 2),
        tol = length * 0.00002
      let l = outline2.clean([
        ...simplify(pts.slice(0, mid + 1), tol).slice(0, -1),
        ...simplify([...pts.slice(mid), pts[0]], tol).slice(0, -1)
      ])
      if (l.length >= 3 && area(l) > 1e-9) loops.push(l)
      else skipped++
      total += l.length
      if (total > 50000 || loops.length > 500) throw Error('Zbyt wiele konturów.')
    }
  }
  visit(root, new DOMMatrix())
  if (!loops.length) throw Error('Brak zamkniętych ścieżek wektorowych.')
  let vb = root.viewBox.baseVal,
    w = root.getAttribute('width') || '',
    scale = w.endsWith('mm') && vb.width ? parseFloat(w) / vb.width : 0
  loops.sort((a, b) => area(b) - area(a))
  return { loops, skipped, width: scale * limits([loops.flat()]).w }
}
async function loadArt(input) {
  const file = input.files[0]
  input.value = ''
  if (!file) return
  let isSVG = /\.svg$/i.test(file.name),
    vec,
    note = '',
    bmp,
    loops = [],
    width = 120
  if (file.size > 25000000) return alert('Plik jest większy niż 25 MB.')
  if (isSVG)
    try {
      vec = vectorContours(await file.text())
      width = vec.width || width
    } catch (e) {
      note = e.message + ' Użyto obrazu.'
    }
  const d = $('trace'),
    partOK = q && !q.locked
  d.innerHTML =
    '<div class="dh"><b>Import wzoru</b><span>' +
    esc(file.name) +
    '</span><button id="trCancel">Anuluj</button><button class="primary" id="trGo">Otwórz w szkicowniku</button></div><div class="body"><svg id="trPic"></svg><div>' +
    '<h3>Przeznaczenie</h3><select id="trUse"><option value="wall">Nowa część</option>' +
    (partOK
      ? '<option value="cut">Otwory na części</option><option value="mark">Grawer na części</option>'
      : '') +
    '</select>' +
    '<label>Szer. · mm<input id="trW" type="number" step="any"></label>' +
    (vec ? '<label>Ścieżki SVG<input type="checkbox" checked id="trVector"></label>' : '') +
    '<div id="trBitmap"><label>Próg jasności<input id="trLevel" type="range" min="1" max="254" value="160"></label><label>Odwróć kolory<input type="checkbox" id="trInv"></label></div>' +
    '<small id="trInfo"></small><small id="trNote"></small></div></div>'
  const use = $('trUse'),
    go = $('trGo'),
    w = $('trW'),
    pic = $('trPic')
  const vector = () => vec && $('trVector').checked
  let serial = 0
  async function bitmap() {
    let im = new Image(),
      url = URL.createObjectURL(file)
    try {
      im.src = url
      await im.decode()
    } finally {
      URL.revokeObjectURL(url)
    }
    let canvas = document.createElement('canvas'),
      s = 850 / Math.max(im.naturalWidth, im.naturalHeight),
      w = (canvas.width = Math.max(2, Math.round(s * im.naturalWidth))),
      h = (canvas.height = Math.max(2, Math.round(s * im.naturalHeight))),
      g = canvas.getContext('2d')
    g.fillStyle = 'white'
    g.fillRect(0, 0, w, h)
    g.drawImage(im, 0, 0, w, h)
    return { w, h, data: g.getImageData(0, 0, w, h).data }
  }
  async function refresh() {
    let task = ++serial
    go.disabled = true
    pic.innerHTML = ''
    try {
      $('trBitmap').hidden = !!vector()
      let raw
      if (vector()) raw = vec.loops
      else {
        let { w, h, data } = await (bmp ??= bitmap())
        if (task !== serial || !d.open) return
        let threshold = +$('trLevel').value,
          inv = $('trInv').checked
        raw = traceMask(
          Uint8Array.from(
            { length: w * h },
            (_, j) => data[j * 4] + data[j * 4 + 1] + data[j * 4 + 2] < 3 * threshold !== inv
          ),
          w,
          h
        )
      }
      if (!raw.length || raw.length > 300)
        throw Error('Potrzeba od 1 do 300 konturów. Zmień próg lub uprość wzór.')
      if (!(w.valueAsNumber >= 1 && w.valueAsNumber <= 5000)) throw Error('Szerokość od 1 do 5000 mm.')
      let wall = use.value === 'wall',
        a = wall ? raw.filter((l, j) => !j || inside(l[0], raw[0])) : raw
      let m = limits([a.flat()]),
        k = w.valueAsNumber / m.w,
        x = wall ? 0 : (q.w - m.w * k) / 2,
        y = wall ? 0 : (q.h - m.h * k) / 2
      loops = a.map((l) => l.map(([u, v]) => [x + (u - m.l) * k, y + (v - m.b) * k]))
      let pad = 0.06 * Math.max(m.w, m.h) * k
      pic.setAttribute(
        'viewBox',
        [x - pad, -y - m.h * k - pad, m.w * k + 2 * pad, m.h * k + 2 * pad].join(' ')
      )
      pic.innerHTML =
        '<path transform="scale(1 -1)" fill="' +
        (use.value === 'mark' ? 'none' : '#ab835a') +
        '" stroke="#8ee5da" stroke-width="1" vector-effect="non-scaling-stroke" fill-rule="evenodd" d="' +
        path(loops) +
        '"/>'
      $('trInfo').textContent =
        loops.length + ' konturów · ' + fmt(m.w * k) + ' × ' + fmt(m.h * k) + ' mm'
      $('trNote').textContent =
        (vector()
          ? 'SVG • zamknięte figury i ścieżki Z. Krzywe są przybliżane odcinkami. Pominięte elementy: ' +
            vec.skipped +
            '. '
          : note + ' ') +
        (raw.length > a.length
          ? 'Tylko największa sylwetka i jej wnętrze. Pominięto ' +
            (raw.length - a.length) +
            ' osobnych figur.'
          : '')
      go.disabled = false
    } catch (e) {
      $('trInfo').textContent = e.message
      go.disabled = true
    }
  }
  use.onchange = () => {
    w.value = fmt(use.value === 'wall' ? width : q.w * 0.6)
    refresh()
  }
  if (mode === 2 && partOK) use.value = 'cut'
  d.oninput = (e) => {
    if (e.target !== use) refresh()
  }
  d.onkeydown = (e) => e.stopPropagation()
  $('trCancel').onclick = () => d.close()
  go.onclick = () => {
    d.close()
    startSketch(use.value !== 'wall', use.value === 'mark' ? 'mark' : 'cut', loops)
  }
  d.showModal()
  use.onchange()
}
