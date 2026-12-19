// Wspólny kontur dwóch sąsiednich płyt. Wymiary w mm oryginalnego rzutu.
// Końce przy wlocie trafiają w spoiny graweru. Dwie poprzeczne linie
// rozdzielają stopki filarów, bez dzielenia ich wpustów ani podpory EF.
const millSeams = [
  { code:'courtW', name:'Dziedziniec W', parent:'base', n:60, marks:[[132.9,62],[129.85,62]],
    line:[[124.3,0],[124.3,11],[130.4,17.1],[130.4,30],[126.6,28.7],[126.6,40.5],
      [130.4,39.2],[131.3,44],[131.3,75],[135.1,73.7],[135.1,85.5],[131.3,84.2],[131.3,94.36],[141,94.36]] },
  { code:'bankW', name:'Wlot W', parent:'courtW', n:61, marks:[[112,109.55],[112,113.1]],
    line:[[70,102.2],[87.45,102.2],[96.56,111.31],[100,111.31],[98.75,115.21],
      [109.5,115.21],[108.25,111.31],[117,111.31],[115.7,107.51],[127.9,107.51],
      [126.6,111.31],[141,111.31]] },
  { code:'bankV', name:'Wlot V', parent:'base', n:62, marks:[[209.5,109.3],[209.5,112.85]],
    line:[[183,111.06],[198,111.06],[196.7,107.16],[207.2,107.16],[205.9,111.06],
      [213,111.06],[211.7,114.96],[222,114.96],[220.7,111.06],[224.64,111.06],
      [236.2,99.5],[253,99.5]] }
]

// Obie połówki korzystają z identycznej polilinii w przeciwnych kierunkach.
function divideMillLoop(loop, seam) {
  const edge = ([x,y]) => loop.findIndex(([a,b],k) => {
    const [u,v]=loop[(k+1)%loop.length]
    return Math.abs((x-a)*(v-b)-(y-b)*(u-a))<1e-6 && (x-a)*(x-u)+(y-b)*(y-v)<0
  })
  const start=edge(seam[0]),end=edge(seam.at(-1))
  if(start<0||end<0||start===end) throw Error('Sprawdź położenie podziału płyty')
  const arc=(a,b)=>a<b?loop.slice(a+1,b+1):loop.slice(a+1).concat(loop.slice(0,b+1))
  return [seam.concat(arc(end,start)),seam.slice().reverse().concat(arc(start,end))]
}

function divideMillPlate(parts) {
  const whole=parts[0], pieces=new Map([['base',outline2.base(whole).map(([x,y])=>[x+whole.x,y+whole.y])]])
  for(const s of millSeams){
    const [a,b]=divideMillLoop(pieces.get(s.parent),s.line)
    const [keep,other]=inside(s.marks[0],a)?[a,b]:[b,a]
    pieces.set(s.parent,keep)
    pieces.set(s.code,other)
  }
  const panels=[]
  for(const [code,outline] of pieces){
    const m=limits([outline]),s=millSeams.find(a=>a.code===code)
    const piece=customPanel(s?s.n+' · '+s.name:'Środek · komora i dziedziniec V',outline,m.l,m.b,0,'Płasko')
    Object.assign(piece,{frameCode:code,frameFloor:true,auto:false})
    if(!s)Object.assign(piece,{frameSurvey:whole.frameSurvey,frameDetail:whole.frameDetail,
      frameSupport:true,frameChannels:true,frameDivided:true})
    panels.push(piece)
  }
  for(const hole of whole.holes){
    const points=hole.points.map(([u,v])=>[whole.x+hole.x+u*hole.size,whole.y+hole.y+v*hole.height])
    const panel=panels.find(o=>inside(points[0],pieces.get(o.frameCode)))
    if(!panel||collide(points,pieces.get(panel.frameCode)))throw Error('Podział przecina otwór lub grawer')
    const m=limits([points])
    panel.holes.push({...hole,x:m.l-panel.x+m.w/2,y:m.b-panel.y+m.h/2,size:m.w,height:m.h,
      points:points.map(([x,y])=>[(x-m.l)/m.w-.5,(y-m.b)/m.h-.5])})
  }
  parts[0]=panels[0]
  parts.push(...panels.slice(1))
}

function millSeamLinks(byCode) {
  for(const {parent,code,marks,line,n} of millSeams){
    const a=byCode.get(parent),b=byCode.get(code)
    const at=(o,[x,y])=>[x*(o.frameScale||1)-o.frameHome[0],y*(o.frameScale||1)-o.frameHome[1]]
    for(const [j,o] of [a,b].entries())
      features.get(o).numbers.push(...frameDigits(n,...at(o,marks[j]),n===60))
    links.push({a,b,type:'Płyta '+n,line:[line[0],line.at(-1)].map(pt=>raw(a,...at(a,pt)))})
  }
}
// Na poziomie płyty liczą się tylko rzeczywiste czopy, a nie cały rzut ściany.
function millPlateContact(a,b,A,B){
  const flat=(o,poly)=>poly.map(([x,y])=>raw(o,x,y).slice(0,2))
  if(a.frameFloor&&b.frameFloor)return millProfileOverlap(flat(a,A),flat(b,B))
  if(b.frameFloor)return millPlateContact(b,a,B,A)
  if(!a.frameFloor||b.r==='Płasko'||tilted(b)||Math.abs(b.z-a.z-p.t)>.001)return true
  const outline=flat(a,A)
  return features.get(b).bottom.some(([l,r])=>{
    const foot=[[l,0],[r,0],[r,p.t],[l,p.t]].map(([u,s])=>raw(b,u,0,s).slice(0,2))
    return millProfileOverlap(outline,foot)
  })
}
// Kopia ma gotową geometrię do wycięcia, bez identyfikatora konstrukcyjnego.
function duplicateFramePanel(o){
  if (features.get(o)?.millError || !links.length || p.unit)
    return alert('Przywróć poprawny montaż i rozmiar roboczy przed zrobieniem kopii.')
  const {rings,markRings,l,b,w,h}=sheetPanel(p.parts.indexOf(o),geom(o))
  const copy=customPanel(o.name+' · zapas',rings[0],nextX(),0,0,'Płasko')
  copy.auto=false
  copy.glue=true
  copy.frameSpare=true
  copy.holes=rings.slice(1).map(loop=>outline2.hole(loop.map(([x,y])=>[x-l,y-b])))
  if(markRings.length)copy.holes.push({type:'Grawer',engrave:true,x:w/2,y:h/2,size:w,height:h,
    contours:markRings.map(loop=>loop.map(([x,y])=>[(x-l)/w-.5,(y-b)/h-.5]))})
  if(copy.holes.length>projectLimits.holes)return alert('Kopia przekracza limit otworów.')
  push()
  resetView()
  i=p.parts.push(copy)-1
  ui()
}
function newDividedMill(){
  newFrame(true,true,true,true,true)
}

// Dwie dodatkowe kolejności sprawdzone dla niewielkiego arkusza oraz
// długiego pasa. Każdy wariant jest układany od nowa i oceniany razem
// z ogólnymi strategiami. Nie wymuszamy pozycji ani liczby arkuszy.
function millNestStrip(parts,W,step,pack) {
  if(p.grain || parts.length!==55 || !p.parts[0]?.frameDivided)return
  function tryOrder(width,order){
    const limit=Math.min(W,Math.floor((width-2*p.gap)/step+1e-8))
    const byCode=new Map(parts.map(item=>[p.parts[item.all[0].j]?.frameCode,item]))
    if(byCode.size!==parts.length)return
    const sequence=[]
    for(const [code,angle] of order){
      const item=byCode.get(code)
      if(!item)return
      byCode.delete(code)
      const preferred=item.all.find(s=>90*s.rot+180*s.flip===angle)
      sequence.push(preferred?{all:[preferred]}:item)
    }
    pack(sequence.concat([...byCode.values()]),limit,0)
  }
  tryOrder(300,[['W'],['courtW',180],['base'],['V'],['R1',270],['west',270],['bankV',180],
    ['A1'],['bankW'],['EF'],['east'],['B1'],['C',180],['D',180],['S']])
  tryOrder(400,[['base',270],['east'],['courtW'],['V'],['bankV'],['west'],['A1',180],
    ['bankW',90],['S'],['EF'],['D'],['R1'],['W'],['B1',0],['C',0]])
}
