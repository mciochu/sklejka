let handles = [],
  owners,
  solo = false,
  xray = false,
  turn = false,
  relations = [],
  axes = ['X', 'Y', 'Z'],
  colors = ['#ff626e', '#46c58c', '#518ffa']
function tilted(o) {
  return [o.rx, o.ry].some((x) => Math.abs((x || 0) % 360) > 0.000001) || (o.rz || 0) % 90 !== 0
}
function xyz(o, u, v, s = 0) {
  let a = raw(o, u, v, s)
  if (!tilted(o)) return a
  let m = raw(o, o.w / 2, o.h / 2, p.t / 2),
    d = a.map((x, j) => x - m[j])
  for (let k = 0; k < 3; k++) {
    let r = ((o['r' + axes[k].toLowerCase()] || 0) * Math.PI) / 180,
      b = (k + 1) % 3,
      c = (k + 2) % 3,
      x = d[b],
      y = d[c]
    d[b] = x * Math.cos(r) - y * Math.sin(r)
    d[c] = x * Math.sin(r) + y * Math.cos(r)
  }
  return d.map((x, j) => x + m[j])
}
function raster(faces) {
  let rows = Array.from({ length: H }, () => []),
    img = ctx.getImageData(0, 0, W, H),
    buf = new Uint32Array(img.data.buffer)
  owners = new Int32Array(W * H).fill(-1)
  relations = []
  let pack = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
  const courtyard=studio && !spread && !solo && !xray && !drag && pitch>.04 && slice===100 &&
    p.parts.find(o=>o.frameSurvey===2 && o.frameFloor && !o.hidden)
  for (let [loops, j, col] of faces) {
    if ((solo && j !== i) || p.parts[j].hidden) continue
    let edges = [],
      lo = H,
      hi = 0
    for (let l of loops) {
      let pts = l.map(([x, y, z]) => [
        W / 2 + pan[0] + S * (x - view[0]),
        H / 2 + pan[1] + S * (y - view[1]),
        z
      ])
      pts.forEach((a, k) => {
        let b = pts[(k + 1) % pts.length]
        if (b[1] < a[1]) [a, b] = [b, a]
        if (b[1] - a[1] < 1e-7) return
        edges.push([a, b])
        lo = Math.min(lo, a[1])
        hi = Math.max(hi, b[1])
      })
    }
    let edge = col === '#94633c',
      rgb =
        j === i
          ? edge
            ? [25, 110, 113]
            : [63, 158, 149]
          : edge
          ? [147, 105, 66]
          : [197 - (j % 3) * 10, 154 - (j % 3) * 10, 106 - (j % 3) * 8]
    if (studio) {
      let o = p.parts[j]
      rgb = edge
        ? [78, 50, 33]
        : o.r === 'Płasko'
        ? [243, 218, 182]
        : o.r === 0
        ? [237, 207, 167]
        : o.r === 90
        ? [219, 185, 143]
        : [154, 116, 82]
      if(courtyard && edge && o.frameArt && o.frameCode!=='EF'){
        const [[x,y,z],[u,v,d]]=loops[0]
        const rise=(d-z)*Math.sin(pitch)-(v-y)*Math.cos(pitch)
        const size=Math.hypot(u-x,v-y,d-z)
        const flat=Math.max(0,1-Math.abs(rise)/(size||1))
        rgb=[98+Math.round(35*flat),62+Math.round(28*flat),37+Math.round(18*flat)]
      }
    }
    if (xray && j !== i) rgb = edge ? [56, 67, 81] : [79, 90, 103]
    let color = pack(...rgb)
    for (let y = Math.max(0, Math.ceil(lo - 0.5)); y < Math.min(H, hi - 0.5); y++) {
      let hits = []
      for (let [a, b] of edges)
        if (a[1] <= y + 0.5 && b[1] > y + 0.5) {
          let t = (y + 0.5 - a[1]) / (b[1] - a[1])
          hits.push([a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])])
        }
      hits.sort((a, b) => a[0] - b[0])
      for (let k = 1; k < hits.length; k += 2) {
        let [x, z] = hits[k - 1],
          [u, v] = hits[k],
          l = Math.max(0, Math.ceil(x - 0.5)),
          r = Math.min(W, Math.ceil(u - 0.5))
        if (r > l) rows[y].push([l, r, z, (v - z) / (u - x), x, j, color])
      }
    }
  }
  let rays = Array.from({ length: W }, () => []),
    red = pack(239, 71, 53),
    green = pack(0, 145, 86),
    outline = pack(25, 70, 72)
  let minZ = Infinity,
    maxZ = -Infinity
  if (slice < 100)
    for (let [loops] of faces)
      for (let [x, v, d] of loops[0]) {
        let z = -v * Math.cos(pitch) + d * Math.sin(pitch)
        minZ = Math.min(minZ, z)
        maxZ = Math.max(maxZ, z)
      }
  let threshold = minZ + ((maxZ - minZ) * slice) / 100
  if (drag && slice === 100) fastPaint(rows, img, buf, outline)
  else
    for (let y = 0; y < H; y++) {
      for (let span of rows[y]) for (let x = span[0]; x < span[1]; x++) rays[x].push(span)
      for (let x = 0; x < W; x++) {
        let a = rays[x]
        if (!a.length) continue
        let z = (s) => s[2] + (x + 0.5 - s[4]) * s[3]
        a.sort((b, c) => z(c) - z(b))
        if (slice < 100) {
          let v = (y + 0.5 - H / 2 - pan[1]) / S + view[1]
          let j = 0,
            parity = new Set()
          while (j < a.length && -v * Math.cos(pitch) + z(a[j]) * Math.sin(pitch) > threshold) {
            let id = a[j++][5]
            if (parity.has(id)) parity.delete(id)
            else parity.add(id)
          }
          if (j === a.length) {
            a.length = 0
            continue
          }
          if (j) {
            a.splice(0, j)
            if (parity.size) {
              let k = y * W + x
              buf[k] = pack(250, 174, 82)
              owners[k] = parity.values().next().value
              a.length = 0
              continue
            }
          }
        }
        let n = y * W + x,
          front = a[0],
          sel = xray && a.find((s) => s[5] === i),
          color = (sel || front)[6]
        owners[n] = (sel || front)[5]
        let mark = 0
        if (!studio && !spread && a.length >= 4 && a.some((v) => v[5] === i)) {
          for (let k = 0; k < a.length - 1; k++)
            if (a[k][5] === i) {
              let end = k + 1
              while (end < a.length && a[end][5] !== i) end++
              if (end === a.length) break
              let top = z(a[k]),
                bottom = z(a[end])
              for (let m = 0; m < a.length; m++) {
                let j = a[m][5]
                if (j === i) continue
                let prior = 0
                for (let r = 0; r < m; r++) if (a[r][5] === j) prior++
                if (prior % 2) continue
                let b = m + 1
                while (b < a.length && a[b][5] !== j) b++
                if (b === a.length) continue
                let overlap = Math.min(top, z(a[m])) - Math.max(bottom, z(a[b]))
                if (overlap >= -0.002) {
                  let level = overlap > 0.002 ? 2 : 1
                  relations[j] = Math.max(relations[j] || 0, level)
                  mark = Math.max(mark, level)
                }
              }
              k = end
            }
        }
        if (studio) {
        } else if (mark === 2) color = red
        else if (mark === 1) color = green
        else if ((x && owners[n - 1] !== owners[n]) || (y && owners[n - W] !== owners[n]))
          color = outline
        buf[n] = color
        a.length = 0
      }
    }
  if(courtyard)courtyardShadow(faces,buf,courtyard.z+p.t,pack(243,218,182))
  ctx.putImageData(img, 0, 0)
  let report = $('report')
  if (report)
    report.textContent = solo
      ? 'Zaznaczony element osobno'
      : spread
      ? 'Widok rozsunięty'
      : relations
          .map((v, j) => (v === 2 ? 'Przenikanie · ' + (j + 1) + ' ' + p.parts[j].name : ''))
          .filter(Boolean)
          .join('\n') || ''
  handles = []
  if (studio || spread || q.locked || q.hidden || slice < 100) return
  let origin = projectPoint(showXYZ(q, q.w / 2, q.h / 2, p.t / 2))
  for (let k = 0; k < 3; k++) {
    let v = [
        [Math.cos(yaw), -Math.sin(yaw) * Math.sin(pitch)],
        [-Math.sin(yaw), -Math.cos(yaw) * Math.sin(pitch)],
        [0, -Math.cos(pitch)]
      ][k],
      len = Math.hypot(...v)
    if (len < 0.08) continue
    let d = v.map((x) => x / len),
      at = (r, b = 0) => [origin[0] + r * d[0] - b * d[1], origin[1] + r * d[1] + b * d[0]]
    let end = at(82)
    handles.push({ k, d, len, origin, end })
    line(origin, end, 'white', 7)
    line(origin, end, colors[k], 4)
    ctx.fillStyle = colors[k]
    ctx.fill(new Path2D(path([[at(88), at(70, 8), at(70, -8)]])))
    dot(at(102), 14, 'white')
    dot(at(102), 12, colors[k])
    ctx.fillStyle = 'white'
    ctx.font = 'bold 14px Segoe UI'
    ctx.textAlign = 'center'
    ctx.fillText(axes[k], at(102)[0], at(102)[1] + 5)
  }
  dot(origin, 7, 'white')
  dot(origin, 4, '#254342')
}
function handleAt(e) {
  return handles.find(({ d, origin }) => {
    let x = e.offsetX - origin[0],
      y = e.offsetY - origin[1],
      r = x * d[0] + y * d[1]
    return r > 10 && r < 118 && Math.abs(x * d[1] - y * d[0]) < 13
  })
}

// Ortograficzny rzut wszystkich lic i krawędzi na górną stronę dziedzińców.
// Parzystość przecięć zachowuje światło okien i łuków. Bufor jest tylko do podglądu.
function courtyardShadow(faces,buf,ground,wood){
  const mask=new Uint8Array(W*H)
  const c=Math.cos(pitch),s=Math.sin(pitch),a=Math.cos(yaw),b=Math.sin(yaw)
  const dx=.86*a+.61*b,dy=.86*b-.61*a
  const originX=W/2+pan[0]-S*view[0],originY=H/2+pan[1]-S*(view[1]+ground*c)
  const floors=p.parts.map(o=>o.frameFloor&&Math.abs(o.z+p.t-ground)<.001)
  for(const [loops,id] of faces){
    const part=p.parts[id]
    if(part.hidden||!part.frameCode||floors[id])continue
    let low=H,high=0
    const edges=[]
    for(const l of loops){
      const xy=l.map(([x,v,d])=>{
        const h=Math.max(0,d*s-v*c-ground)
        return [originX+S*(x+h*dx),originY+S*s*(v*s+d*c-h*dy)]
      })
      for(let j=0;j<xy.length;j++){
        let [x,y]=xy[j],[u,v]=xy[(j+1)%xy.length]
        if(v<y){[x,u]=[u,x];[y,v]=[v,y]}
        if(v-y<1e-6)continue
        low=Math.min(low,y)
        high=Math.max(high,v)
        edges.push([x,y,v,(u-x)/(v-y)])
      }
    }
    for(let y=Math.max(0,Math.ceil(low-.5));y<Math.min(H,high-.5);y++){
      const row=[]
      for(const [x,bottom,top,slope] of edges)if(bottom<=y+.5&&top>y+.5)row.push(x+(y+.5-bottom)*slope)
      row.sort((a,b)=>a-b)
      for(let j=1;j<row.length;j+=2){
        const left=Math.max(0,Math.ceil(row[j-1]-.5)),right=Math.min(W,Math.ceil(row[j]-.5))
        if(right>left)mask.fill(1,y*W+left,y*W+right)
      }
    }
  }
  const tone=Array.from({length:13},(_,n)=>{
    const channel=(v,d)=>Math.round(v-n*d/12)
    return (0xff000000|(channel(182,34)<<16)|(channel(218,56)<<8)|channel(243,63))>>>0
  })
  const r=Math.max(1,Math.min(4,Math.round(S*.24))),offset=W*r
  for(let n=0;n<mask.length;n++){
    if(buf[n]!==wood||!floors[owners[n]])continue
    const p0=n%W
    if(p0<r||p0>=W-r||n<offset||n>=mask.length-offset){buf[n]=tone[12*mask[n]];continue}
    const shade=mask[n]*4+mask[n-1]+mask[n+1]+mask[n-W]+mask[n+W]+
      mask[n-offset-r]+mask[n-offset+r]+mask[n+offset-r]+mask[n+offset+r]
    if(shade)buf[n]=tone[shade]
  }
}
