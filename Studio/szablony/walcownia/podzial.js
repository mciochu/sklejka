// Wariant 55 części od wersji 1.7. Wymiary w mm dla makiety 320 mm.
// Każda linia biegnie od obwodu do koryta. Po obu stronach wycięcia
// pozostaje ten sam profil. Nie prowadzimy drugiego cięcia przez pustkę.
const millBanks = {
  SW: [[75,43],[75,48.95],[71.4,48.25],[71.4,53.35],[86.2,53.35],[88.9,55.55]],
  NW: [[79,112],[79,107.15],[75.4,107.85],[75.4,102.25],[86.05,102.25],[89.2,99.1]],
  SE: [[247,43],[247,49.05],[250.6,48.35],[250.6,53.8],[242.45,53.8],[240.65,55.6]],
  NE: [[245,112],[245,104.85],[248.6,105.55],[248.6,99.9],[222.7,99.9],
    [223.45,96.06],[199.45,96.06]],
  court: [[122.8,0],[122.8,23.9],[126.25,23.15],[126.25,47.55]],
  W: [[141,107.8],[135.55,107.8],[135.55,105.35],[134.3,104.1],[126.25,104.1]],
  V: [[183,81.55],[190.55,81.55]]
}

// Położenie małych numerów par. Przy wlocie trafiają pod podstawy murów.
const millBankLinks = [
  [36,'courtW','west','SW',[83.8,51.7],[83.8,55.05]],
  [37,'base','east','SE',[245.2,47.8],[248.8,46.6]],
  [60,'base','courtW','court',[124.65,17.4],[121,17.4]],
  [61,'base','bankW','W',[135.5,102.3],[135.5,109.55]],
  [62,'base','bankV','V',[188.2,79.85],[188.2,83.25]]
]

function bankLinks(byCode) {
  for (const [n,parent,code,key,markA,markB] of millBankLinks) {
    const a=byCode.get(parent), b=byCode.get(code)
    const at=(o,[x,y])=>[x*(o.frameScale||1)-o.frameHome[0],y*(o.frameScale||1)-o.frameHome[1]]
    for (const [o,mark] of [[a,markA],[b,markB]]) {
      features.get(o).numbers.push(...frameDigits(n,...at(o,mark),n===60))
    }
    const line=millBanks[key]
    links.push({a,b,type:(n<38?'Pole ':'Płyta ')+n,line:[line[0],line.at(-1)].map(pt=>raw(a,...at(a,pt)))})
  }
}

// Fragment obrysu od jednego styku do kolejnego. Końce dostarcza sam styk.
// Punkty wewnątrz krawędzi są dopuszczalne także w spoinie między ciosami.
function millBoundary(ring, from, to) {
  function locate([x,y]) {
    const i=ring.findIndex(([a,b],k)=>{
      const [u,v]=ring[(k+1)%ring.length]
      return Math.abs((x-a)*(v-b)-(y-b)*(u-a))<1e-5 &&
        (x-a)*(x-u)+(y-b)*(y-v)<1e-5 && Math.hypot(x-u,y-v)>1e-6
    })
    if (i<0) throw Error('Styk poza obrysem płyty przy '+x+', '+y)
    return i
  }
  const i=locate(from),j=locate(to)
  const sector=i<j?ring.slice(i+1,j+1):ring.slice(i+1).concat(ring.slice(0,j+1))
  const last=sector.at(-1)
  if (Math.hypot(last[0]-to[0],last[1]-to[1])<1e-6) sector.pop()
  return sector
}

function divideMillPlate(parts) {
  const [whole,west,east]=parts
  const outline=o=>outline2.base(o).map(([x,y])=>[o.x+x,o.y+y])
  const center=outline(whole)
  const arc=millBoundary
  // Usuwamy z obwodu wewnętrzne zęby wersji 52-częściowej.
  const outside=[
    ...arc(center,[70,43],[253,43]), ...arc(outline(east),[253,43],[253,112]),
    ...arc(center,[253,112],[70,112]), ...arc(outline(west),[70,112],[70,43])
  ]
  const path=(o,h)=>h.points.map(([u,v])=>[o.x+h.x+u*h.size,o.y+h.y+v*h.height])
  // Pierwsze dwa wykopy z channelCuts są teraz brzegami płyt, nie otworami.
  const [w,v]=whole.holes.slice(0,2).map(h=>path(whole,h))
  const {SW,NW,SE,NE,court,W,V}=millBanks
  const rim=(a,b)=>[...a.slice().reverse(),...arc(outside,a[0],b[0]),...b]
  // Obwiednię otworu obchodzimy odwrotnie niż zewnętrzny obrys.
  const bank=(channel,a,b)=>arc(channel,b.at(-1),a.at(-1)).reverse()
  const floor=(a,b,channel)=>[...rim(a,b),...bank(channel,b,a)]
  const shapes=[
    ['base','Środek · komora', [...rim(court,SE),...bank(v,SE,V),...rim(V,W),...bank(w,W,court)]],
    ['west','36 · Pole zachodnie',floor(NW,SW,w)],
    ['east','37 · Pole wschodnie',floor(SE,NE,v)],
    ['courtW','60 · Dziedziniec W',floor(SW,court,w)],
    ['bankW','61 · Wlot W',floor(W,NW,w)],
    ['bankV','62 · Wlot V',floor(NE,V,v)]
  ]
  const panels=shapes.map(([code,name,loop])=>{
    const m=limits([loop])
    return Object.assign(customPanel(name,loop,m.l,m.b,0,'Płasko'),
      {frameCode:code,frameFloor:true,auto:false})
  })
  Object.assign(panels[0],{frameSurvey:whole.frameSurvey,frameDetail:whole.frameDetail,
    frameSupport:true,frameChannels:true,frameDivided:true,frameBanks:1})
  for (const o of [whole,west,east]) for (const hole of o.holes.slice(o===whole?2:0)) {
    const points=path(o,hole)
    const index=shapes.findIndex(([, ,loop])=>inside(points[0],loop))
    if (index<0 || collide(points,shapes[index][2])) throw Error('Podział przecina otwór lub grawer przy '+points[0])
    const panel=panels[index],m=limits([points])
    panel.holes.push({...hole,x:m.l-panel.x+m.w/2,y:m.b-panel.y+m.h/2,size:m.w,height:m.h,
      points:points.map(([x,y])=>[(x-m.l)/m.w-.5,(y-m.b)/m.h-.5])})
  }
  parts.splice(0,3,...panels.slice(0,3))
  parts.push(...panels.slice(3))
}

// Numeracja poprzednich zapisów 55-częściowych.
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

// Dodatkowe kolejności sprawdzone dla niewielkiego arkusza oraz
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
  if(p.parts[0].frameBanks){
    tryOrder(300,[['W'],['V'],['base'],['bankV',90],['east'],['west'],['R1',180],['EF',90],
      ['bankW'],['courtW'],['A1'],['D',90],['C'],['B1'],['S']])
    tryOrder(300,[['V',180],['W'],['east'],['base',90],['west',0],['B1'],['bankV'],['EF',180],
      ['bankW'],['R1'],['courtW'],['S'],['A1'],['D'],['C']])
    tryOrder(400,[['W'],['V',180],['A1'],['base',90],['west'],['bankV',0],['bankW'],['EF'],
      ['east',0],['R1'],['S'],['courtW'],['C',90],['B1'],['D']])
    tryOrder(400,[['W',270],['V'],['base',0],['east',90],['west'],['bankW'],['courtW',90],['R1'],
      ['bankV'],['EF'],['S',270],['C'],['A1'],['D'],['B1']])
    return
  }
  tryOrder(300,[['W'],['courtW',180],['base'],['V'],['R1',270],['west',270],['bankV',180],
    ['A1'],['bankW'],['EF'],['east'],['B1'],['C',180],['D',180],['S']])
  tryOrder(400,[['base',270],['east'],['courtW'],['V'],['bankV'],['west'],['A1',180],
    ['bankW',90],['S'],['EF'],['D'],['R1'],['W'],['B1',0],['C',0]])
}
