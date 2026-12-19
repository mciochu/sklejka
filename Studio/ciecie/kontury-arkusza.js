// Układanie po kształcie. Siatka służy wyłącznie do szukania przesunięć.
// Kontury eksportu, grawery i numery pozostają wektorowe w pełnej precyzji.
function nestPoint(item,rot,flip,x,y) {
  let u=x-item.l, v=item.t-y
  if(flip){u=item.w-u;v=item.h-v}
  return rot?[item.h-v,u]:[u,v]
}

// Każdy zajęty pasek zawiera wnętrze w połowie wysokości ORAZ rzuty
// przecinających go krawędzi. Wąski czop nie może zniknąć między próbkami.
function nestMask(part, step, rot, flip) {
  const w=rot?part.h:part.w, h=rot?part.w:part.h
  const cols=Math.ceil(w/step-1e-8), rows=Math.ceil(h/step-1e-8)
  const bands=Array.from({length:rows},()=>({hits:[],edges:[]}))
  for(const ring of part.rings){
    const path=ring.map(([x,y])=>nestPoint(part,rot,flip,x,y).map(v=>v/step))
    for(let i=0;i<path.length;i++){
      let [x,y]=path[i],[u,v]=path[(i+1)%path.length]
      if(y>v){[x,u]=[u,x];[y,v]=[v,y]}
      if(v-y<1e-10){
        if(y-Math.floor(y)>1e-8&&Math.ceil(y)-y>1e-8)
          bands[Math.floor(y)]?.edges.push([Math.min(x,u),Math.max(x,u)])
        continue
      }
      const slope=(u-x)/(v-y)
      for(let j=Math.max(0,Math.floor(y+1e-8));j<rows&&j<v-1e-8;j++){
        const a=x+slope*(Math.max(y,j)-y), b=x+slope*(Math.min(v,j+1)-y)
        if(y<=j+.5&&v>j+.5)bands[j].hits.push(x+slope*(j+.5-y))
        bands[j].edges.push([Math.min(a,b),Math.max(a,b)])
      }
    }
  }
  const spans=[]
  let mass=0
  for(let j=0;j<rows;j++){
    const {hits,edges}=bands[j]
    hits.sort((a,b)=>a-b)
    for(let k=1;k<hits.length;k+=2)edges.push([hits[k-1],hits[k]])
    edges.sort((a,b)=>a[0]-b[0])
    let from=-1,to=-1
    for(const [a,b] of edges){
      const l=Math.max(0,Math.floor(a+1e-8)),r=Math.min(cols,Math.ceil(b-1e-8))
      if(r<=l)continue
      if(l>to){
        if(to>from)spans.push([j,from,to])
        from=l
      }
      to=Math.max(to,r)
    }
    if(to>from)spans.push([j,from,to])
  }
  for(const [y,l,r] of spans)mass+=r-l
  if(!spans.length)return null
  // Najszersze odcinki odrzucają większość zajętych pozycji.
  spans.sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]))
  return {j:part.j,w,h,rot,flip,cols,rows,spans,mass}
}

// W zajętym polu zapamiętujemy prawą krawędź przeszkody. Dla wolnego
// odcinka ujemna wartość wskazuje początek kolejnej przeszkody, 0 to koniec.
function nestStamp(page,shape,x,y,pad) {
  const {grid,W,H}=page
  for(const [j,l,r] of shape.spans){
    const a=Math.max(0,x+l-pad), b=Math.min(W,x+r+pad)
    const stop=Math.min(H,y+j+pad+1)
    for(let row=Math.max(0,y+j-pad);row<stop;row++){
      const i=row*W
      if(grid[i+a]>=b)continue
      const end=b<W&&grid[i+b]>0?grid[i+b]:b
      grid.fill(end,i+a,i+b)
      for(let k=a-1;k>=0&&grid[i+k]<=0&&grid[i+k]!==-a;k--)grid[i+k]=-a
    }
  }
}
function nestSpot(page,shape,maxBottom) {
  const {grid,W,H}=page,{cols,rows,spans}=shape
  const lastX=W-cols, lastY=Math.min(H,maxBottom)-rows
  if(lastX<0||lastY<0)return null
  for(let y=0;y<=lastY;y++){
    let x=0
    search:while(x<=lastX){
      for(let j=0;j<spans.length;j++){
        const s=spans[j],offset=(y+s[0])*W,val=grid[offset+x+s[1]]
        if(val>0){x=val-s[1];continue search}
        if(val<0&&-val<x+s[2]){x=grid[offset-val]-s[1];continue search}
      }
      return {x,y}
    }
  }
  return null
}

function nestContours(order, X, Y, gap, offer){
  if(order.length<2||order.length>projectLimits.parts||gap<=0)return
  const width=X-gap,height=Y-gap
  // Na arkuszu pionowym bez kierunku włókien przeszukuj dłuższą krawędź.
  // Obrotowi podlega też grawer. Zachowaj margines lewy na każdej stronie.
  if(height>width&&!p.grain){
    return nestContours(order,Y,X,gap,plan=>{
      const end=[]
      for(const a of plan)end[a.num]=Math.max(end[a.num]||0,a.y+a.h)
      offer(plan.map(a=>({...a, x:end[a.num]+gap-a.y-a.h, y:a.x,
        w:a.h, h:a.w, rot:!a.rot, flip:a.rot?!a.flip:a.flip})))
    })
  }
  // Ograniczony rozmiar bufora również dla bardzo dużych arkuszy.
  const resolution=order.length>160?480:960
  const step=Math.max(gap/Math.max(1,Math.ceil(gap/.55)),Math.max(width,height)/resolution,.2)
  const pad=Math.ceil(gap/step-1e-8)
  const W=Math.floor(width/step+1e-8),H=Math.floor(height/step+1e-8)
  if(W<=0||H<=0)return
  let vertices=0
  for(const a of order)for(const l of a.rings)vertices+=l.length
  if(vertices>80000)return
  const parts=[]
  for(const part of order){
    const all=[]
    for(const rot of p.grain?[false]:[false,true]){
      if((rot?part.h:part.w)>W*step+1e-6||(rot?part.w:part.h)>H*step+1e-6)continue
      for(const flip of [false,true]){
        const s=nestMask(part,step,rot,flip)
        if(!s)return
        if(!all.some(a=>a.cols===s.cols&&a.rows===s.rows&&a.spans.length===s.spans.length&&
          a.spans.every(([y,l,r],j)=>y===s.spans[j][0]&&l===s.spans[j][1]&&r===s.spans[j][2])))all.push(s)
      }
    }
    if(!all.length)return
    parts.push({all,long:Math.max(part.w,part.h),box:part.w*part.h,mass:all[0].mass})
  }
  function pack(sequence,limit,style){
    const bins=[],plan=[]
    if(limit<=0||limit>W)return
    for(const item of sequence){
      let pick=null,cost=Infinity
      for(let n=0;n<=bins.length&&!pick;n++){
        if(!bins[n] && (n+1)*limit*H>16000000)return
        const bin=bins[n]||{W:limit,H,grid:new Int32Array(limit*H),right:0,bottom:0}
        for(const mask of item.all){
          const pt=nestSpot(bin,mask,style||!pick?H:pick.bottom)
          if(!pt)continue
          const {x,y}=pt,bottom=y+mask.rows,right=x+mask.cols
          const loss=style?Math.max(bottom,bin.bottom)*Math.max(right,bin.right)+bottom*.2+x*.05:bottom+x*.0001
          if(loss<cost){cost=loss;pick={x,y,n,bin,mask,bottom,right}}
        }
      }
      if(!pick)return
      const {x,y,n,mask,bin,right,bottom}=pick
      bins[n]=bin
      nestStamp(bin,mask,x,y,pad)
      bin.right=Math.max(bin.right,right)
      bin.bottom=Math.max(bin.bottom,bottom)
      const {j,rot,flip,w,h}=mask
      plan.push({j,rot,flip,w,h,x:gap+x*step,y:gap+y*step,num:n})
    }
    offer(plan)
  }
  const massOrder=parts.slice().sort((a,b)=>b.mass-a.mass)
  const boxOrder=parts.slice().sort((a,b)=>b.box-a.box)
  pack(massOrder,W,0)
  pack(parts,W,0)
  pack(boxOrder,W,1)
  if(order.length<=80){
    pack(boxOrder,W,0)
    pack(parts.slice().sort((a,b)=>b.long*Math.sqrt(b.mass)-a.long*Math.sqrt(a.mass)),W,0)
    if(typeof millNestStrip==='function')millNestStrip(parts,W,step,pack)
    pack(massOrder,W,1)
    const tight=Math.ceil(Math.sqrt(parts.reduce((v,a)=>v+a.box,0))/step)
    if(tight<W)pack(boxOrder,tight,0)
  }
}

// Niezależna kontrola wektorowa tylko dla zwycięskiego wariantu.
// Prześwity między krawędziami, otwory i relacje zawierania są sprawdzane
// na tych samych wielokątach, które zostaną wyeksportowane.
function nestVerify(plan, order, gap){
  const source=[]
  for(const a of order)source[a.j]=a
  const tested=[]
  for(const a of plan){
    const paths=source[a.j].rings.map(r=>r.map(([x,y])=>{
      const [u,v]=nestPoint(source[a.j],a.rot,a.flip,x,y)
      return [u+a.x,v+a.y]
    }))
    const boxes=paths.map(l=>limits([l]))
    a.depth=0
    for(const b of tested){
      if(a.num!==b.pos.num||separation(boxes[0],b.boxes[0])>=gap-1e-7)continue
      const inA=inside(b.paths[0][0],paths[0])
      const inB=inside(paths[0][0],b.paths[0])
      if(inA||inB){
        const [hull,point]=inA?[paths,b.paths[0][0]]:[b.paths,paths[0][0]]
        if(!hull.slice(1).some(l=>inside(point,l)))return false
        if(inA)b.pos.depth++
        else a.depth++
      }
      for(let j=0;j<paths.length;j++){
        if(separation(boxes[j],b.boxes[0])>=gap-1e-7)continue
        for(let k=0;k<b.paths.length;k++){
          if(separation(boxes[j],b.boxes[k])>=gap-1e-7)continue
          const l=paths[j],r=b.paths[k]
          if(collide(l,r)||distanceTo(l,r)<gap-1e-7||distanceTo(r,l)<gap-1e-7)return false
        }
      }
    }
    tested.push({pos:a,boxes,paths})
  }
  return true
}
