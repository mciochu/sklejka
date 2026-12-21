const test = require('node:test')
const assert = require('node:assert/strict')
const editor = require('./editor.cjs')
const { run, loaded, document } = editor()

test('Wydanie offline ma dwa skróty, katalog Studio i komplet plików z HTML', () => {
  const { manifest, portableFiles } = require('../manifest.cjs')
  const { files } = manifest()
  const entries = portableFiles(files)
  const paths = new Map(entries)
  assert.deepEqual([...new Set(entries.map(([, dst]) => dst.split('/')[0]))].sort(), [
    'Podzial.html', 'Sklejka.html', 'Studio'
  ])
  for (const file of files) assert.equal(paths.get(file), file)
  assert.equal(paths.get('Podzial.html'), 'Podzial.html')
  assert.equal(paths.get('README.md'), 'Studio/README.md')
  assert.equal(paths.get('ZRODLA.md'), 'Studio/ZRODLA.md')
  assert.equal(entries.length, files.length + 3)
})

test('Uruchomienie lokalne i walcownia z płaskim kanałem EF', () => {
  assert.equal(loaded.length, 0)
  assert.equal(run('p.parts.length'), 30)
  assert.equal(run('links.length'), 35)
  assert.equal(run('p.t'), 3)
  assert.equal(run('layout().bad'), false)
  assert.equal(run('layout().count'), 1)
  assert.equal(run('p.parts.filter(a=>a.r==="Płasko").map(a=>a.ntKey).join()'), 'EF')
  assert.equal(run('p.parts.some(a=>a.ntBase||a.z!==0)'), false)
  assert.equal(run('p.parts.reduce((n,a)=>n+features.get(a).slots.length,0)'), 25)
  assert.equal(run('p.parts.filter(o=>o.ntLaminate).length'), 12)
  assert.ok(
    run('p.parts.filter(o=>o.ntLaminate).every(a=>!p.parts.find(b=>b.ntKey===a.ntLaminate).ntLaminate)')
  )
  assert.ok(
    run('layout().placed.every(a=>{let m=limits(a.poly);return m.l>=0&&m.b>=0&&m.r<=p.bw&&m.t<=p.bh})')
  )
  assert.match(run('flightPlan()'), /<svg/)
  assert.match(run('modelOBJ()'), /^# Sklejka Studio/)
})
test('Po odsunięciu ściany połączenia znikają. Cofnięcie je przywraca', () => {
  run('edit(q,"y",q.y+5)')
  assert.ok(run('layout().bad && links.length<35'))
  run('undo()')
  assert.ok(run('!layout().bad && links.length===35'))
})
test('Format projektu i trzy tryby eksportu SVG', () => {
  const original = run('JSON.stringify(p)')
  for (const [shared, compensate] of [
    [false, false],
    [false, true],
    [true, false]
  ]) {
    run('p.shared=' + shared + ';p.compensate=' + compensate)
    const svg = run('sheetSVG(layout(),0)')
    assert.match(svg, /<svg[^>]*mm/)
    assert.match(svg, /<path/)
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/)
  }
  run('restore(parseProject(' + JSON.stringify(original) + '))')
  assert.equal(run('p.parts.length'), 30)
  assert.throws(() => run('parseProject("{}")'))
})
test('Wbudowane zestawy i latarnia o wysokości 100 mm', () => {
  for (const kind of ['house', 'box', 'lamp', 'dino', 'latarnia']) {
    run('kit("' + kind + '")')
    assert.ok(run('p.parts.length && bounds3().every(Number.isFinite)'), kind)
  }
  run('scaleAxis="z";$("sizeValue").value=100;applySize()')
  assert.ok(Math.abs(run('bounds3()[2]') - 100) < 0.001)
  assert.equal(run('p.t'), 3)
  assert.ok(run('p.parts.some(o=>o.hinge)'))
})
test('Nowy szkic z otworem, zapis i historia', () => {
  run(
    'init(true);commitSketch({items:[{pts:outline2.shape("rect",[0,0],[60,40])},{role:"cut",pts:outline2.shape("oval",[10,12],[35,30])}],original:"",fixed:[],editing:false,d:$("draft"),G:outline2})'
  )
  assert.equal(run('q.w'), 60)
  assert.equal(run('q.holes.length'), 1)
  assert.equal(run('parseProject(JSON.stringify(p)).parts[0].holes.length'), 1)
  run('undo()')
  assert.equal(run('p.parts.length'), 0)
  run('redo()')
  assert.equal(run('q.holes.length'), 1)
})
test('Boxes.py wczytuje się tylko na żądanie, po błędzie można ponowić próbę', async () => {
  assert.deepEqual(loaded, [])
  const append = document.head.append
  document.head.append = (s) => s.onerror()
  await assert.rejects(run('boxesAssets.catalog()'), /Skopiuj cały folder/)
  document.head.append = append
  await run('Promise.all([boxesAssets.catalog(),boxesAssets.catalog()])')
  assert.equal(loaded.length, 1)
  assert.equal(run('window.boxCatalog.length'), 185)
  assert.equal(run('Object.keys(window.boxModels).length'), 185)
  const model = await run(
    '(()=>{const row=window.boxCatalog.find(r=>r.name==="OpenBox");return bxData(row,row.defaults||{})})()'
  )
  assert.equal(model.parts.length, 4)
  assert.equal(loaded.length, 1)
  await run('boxesAssets.engine()')
  assert.ok(run('window.localBoxes.files.sources && window.localBoxes.script.length>0'))
  assert.equal(loaded.length, 2)
})

test('Rama 320 mm • pary graweru i zapis', () => {
  const {run} = editor()
  run('newFrame(false); restore(parseProject(JSON.stringify(p)))')
  assert.equal(run('JSON.stringify(findings)'), '[]')
  assert.equal(run('links.length'), 37)
  assert.equal(run('p.parts.flatMap(o=>features.get(o).slots).length'), 34)
  assert.equal(run('p.parts.filter(a=>!a.frameFloor && millInk(a).length>0).length'),18)
  assert.equal(run('p.parts.flatMap(o=>millInk(o)).length>1400'),true)
  assert.equal(run(`(() => {
    const get = k => p.parts.find(a=>a.frameCode===k)
    const a=get('EF'), w=get('W'), v=get('V'), c=get('C')
    return Math.max(Math.abs(w.x+p.t-a.x),Math.abs(a.x+a.w-v.x),Math.abs(c.y-a.y))<1e-6
  })()`),true)
  assert.equal(run('p.parts.every(o=>marksOf(o).length>0)'),true)
  assert.equal(run('layout().count'),1)
  assert.equal(run('sheetSVG(currentLayout,0).split("#ff0000")[0].split("<path").length-1'),run('p.parts.flatMap(marksOf).length'))
  assert.equal(run('p.parts.flatMap(o=>features.get(o).numbers).length'),run('2*links.reduce((n,l,i)=>n+frameDigits(i+1,0,0).length,0)'))
  assert.equal(run('links.map(l=>parseInt(l.type.split(" ").pop())).sort((a,b)=>a-b).every((n,i)=>n===i+1)'),true)
  assert.equal(run('p.parts.pop();layout().bad'),true)
})

test('Detale • samodzielne filary, styki, komplet par i eksport', () => {
  const {run} = editor()
  run('newFrame();restore(parseProject(JSON.stringify(p)))')
  assert.equal(run('JSON.stringify(findings)'), '[]')
  assert.equal(run('p.parts.length'),52)
  assert.equal(run('p.parts.filter(a=>a.framePost).length'),40)
  assert.equal(run('p.parts.filter(o=>!o.frameFloor).every(o=>millInk(o).length>0)'),true)
  assert.equal(run('links.length'),59)
  assert.equal(run('links.map(l=>Number(l.type.split(" ").pop())).sort((a,b)=>a-b).every((n,i)=>n===i+1)'),true)
  assert.equal(run('p.parts.flatMap(o=>features.get(o).slots).length'),56)
  assert.equal(run('p.parts.flatMap(o=>features.get(o).numbers).length'),run('2*links.reduce((n,l,i)=>n+frameDigits(i+1,0,0).length,0)'))
  assert.equal(run('currentLayout.count'),1)
  assert.equal(run('sheetSVG(currentLayout,0).split("#ff0000")[0].split("<path").length-1'),run('p.parts.flatMap(marksOf).length'))
  assert.equal(run('p.parts.find(a=>a.framePost).x+=1;layout().bad'),true)
})

test('Film 2 • płaskie EF, pasowanie płyt i rozdzielenie grawerów', () => {
  const {run} = editor()
  run('newFrame();restore(parseProject(JSON.stringify(p)))')
  assert.equal(run('p.parts[0].frameSurvey'),2)
  assert.equal(run('p.parts[0].frameSupport'),true)
  assert.equal(run(`(() => {
    const f=p.parts[0], e=p.parts.find(o=>o.frameCode==='EF'), rings=geom(f)
    const solid=(x,y)=>rings.reduce((n,loop)=>n+Number(inside([x-f.x,y-f.y],loop)),0)===1
    const cover=geom(e)[0].map(([x,y])=>[x+e.x-f.x,y+e.y-f.y])
    const marks=marksOf(f)
    return solid(156,21)&&!solid(156,39)&&!solid(148,58)&&!solid(176,58)
      &&!marks.some(m=>m.some(([x,y])=>x+f.x>139.9&&x+f.x<184&&y>13.9&&y<27.2))
      &&solid(190,80)&&solid(188,85)&&!solid(198,97)
      &&solid(137,180)&&solid(186,180)&&!solid(162,180)
      &&solid(147,39)&&solid(176,39)&&!solid(162,39)
      &&solid(161.88,118.4)&&!solid(150,105)&&!solid(175,105)
      &&e.z===f.z+p.t&&cover.every(pt=>inside(pt,rings[0]))
      &&rings.every(r=>!collide(r,cover))&&rings.slice(1).every(r=>!inside(r[0],cover))
  })()`),true)
  assert.equal(run(`(() => {
    const by=k=>p.parts.find(a=>a.frameCode===k)
    const ef=by('EF'),beam=ef.points.map(([x,y])=>[x*ef.w/100,y*ef.h/100])
    const offset=Math.max(Math.abs(by('W').x+p.t-ef.x),Math.abs(ef.x+ef.w-by('V').x),
      Math.abs(by('C').y-ef.y),Math.abs(ef.z-p.t))
    return offset<1e-6&&[0,ef.w].every(x=>{
      const side=beam.filter(([u])=>Math.abs(u-x)<1e-6)
      return side.length===2&&Math.abs(side[1][1]-side[0][1])>=3.2
    })
  })()`),true)
  assert.equal(run(`p.parts.filter(o=>o.frameFloor).every(o=>{
    const rings=geom(o)
    return rings.every((a,j)=>rings.slice(0,j).every(b=>
      Math.min(distanceTo(a,b),distanceTo(b,a))>=3+p.kerf-1e-6))
  })`),true)
  assert.equal(run(`p.parts.every(o=>{
    const marks=marksOf(o),boxes=marks.map(l=>limits([l]))
    return marks.every((a,j)=>marks.slice(0,j).every((b,k)=>
      separation(boxes[j],boxes[k])>0||!collide(a,b)))
  })`),true)
  assert.equal(run('p.parts.filter(o=>o.frameArt?.measured).length'),49)
  assert.equal(run('newFrame(true,false);p.parts[0].frameSurvey'),undefined)
  assert.equal(run('JSON.stringify(findings)'),'[]')
  assert.equal(run('links.length'),59)
})

test('Nietulisko • układ wykopów i pełne podparcie muru V', () => {
  const {run}=editor()
  run('newFrame()')
  assert.equal(run('p.d===183&&p.parts[0].frameChannels&&p.parts[0].h===183'),true)
  assert.equal(run(`(() => {
    const f=p.parts[0], [outer,...holes]=geom(f)
    const has=(l,x,y)=>inside([x-f.x,y-f.y],l)
    const joined=pts=>holes.some(l=>pts.every(([x,y])=>has(l,x,y)))
    return joined([[238,17.8],[236,58],[197.7,36],[192,78],[198,98]])
      &&joined([[91,57],[91,96],[124,75]])&&!joined([[91,57],[238,17.8]])
      &&[188,189.74].every(x=>[55,66,79,85,90].every(y=>
        has(outer,x,y)&&!holes.some(l=>has(l,x,y))))
      &&[[124,181],[137,165],[186,165],[201,181]].every(pt=>has(outer,...pt))
      &&!has(outer,161,165)
      &&marksOf(f).every(m=>[outer,...holes].every((r,k)=>
        !collide(m,r)&&inside(m[0],r)===(k===0)))
  })()`),true)
  run('newFrame(true,true,true,false)')
  assert.equal(run('p.d===152.5&&!p.parts[0].frameChannels&&p.parts[0].frameSupport'),true)
  assert.equal(run(`marksOf(p.parts[0]).some(m=>m.some(([x,y])=>
    Math.hypot(x+p.parts[0].x-199.9,y-100)<1e-6))`),true)
})

test('Nietulisko • styki na brzegach kanałów i komplet na 300 × 220 mm', () => {
  const {run}=editor()
  run('newDividedMill();p.bw=300;p.bh=220;restore(parseProject(JSON.stringify(p)))')
  assert.equal(run('p.parts.length'),55)
  assert.equal(run("$('left').innerHTML.includes('60–60')"),true)
  run('mode=1;ui()')
  assert.equal(run("$('summary').innerHTML.includes('298.471 × 219.85 mm')"),true)
  assert.equal(run("$('summary').innerHTML.includes('W otworze · L2-5')"),true)
  assert.equal(run("$('summary').innerHTML.includes('W otworze · P1-4')"),true)
  assert.ok(run('Math.abs(bill.length-7432.829565)<.001'))
  assert.equal(run('p.parts.filter(o=>o.frameFloor).length'),6)
  assert.equal(run('links.length'),62)
  assert.equal(run('p.parts.flatMap(o=>features.get(o).slots).length'),56)
  assert.equal(run('p.parts.flatMap(o=>features.get(o).numbers).length'),run('2*links.reduce((n,l,i)=>n+frameDigits(i+1,0,0).length,0)'))
  assert.equal(run('p.w===320 && p.d===183 && p.gap===3 && p.t===3'),true)
  assert.equal(run('Math.abs(bill.material-40906.007907133)<1e-5'),true)
  assert.equal(run('JSON.stringify(findings)'),'[]')
  assert.equal(run('currentLayout.count'),1)
  assert.equal(run('currentLayout.placed.every(o=>o.num===0&&o.marks.length&&o.poly.flat().every(([x,y])=>x>=2.99999&&y>=2.99999&&x<=297.00001&&y<=217.00001))'),true)
  assert.equal(run('p.parts.filter(o=>o.frameFloor).every(o=>marksOf(o).every(m=>geom(o).every((r,k)=>!collide(m,r)&&inside(m[0],r)===(k===0))))'),true)
  for(const [w,h] of [[220,300],[400,170],[170,400]]){
    assert.equal(run('p.bw='+w+';p.bh='+h+';currentLayout=layout();!currentLayout.bad && currentLayout.count===1'),true)
  }
  run('p.bw=300;p.bh=220;currentLayout=layout()')
  assert.equal(run('sheetSVG(currentLayout,0).includes(\'width="300mm" height="220mm"\')'),true)
})

test('Układanie • wnęki, otwory, kolejność wycinania i zmiana obrysu', () => {
  const {run}=editor()
  const check=(hull)=>JSON.parse(run(`(() => {
    p.bw=p.bh=100;p.gap=3;p.shared=false;p.grain=true
    const order=[${JSON.stringify(hull)},[rect(0,0,45,45)]].map((rings,j)=>({j,rings,markRings:[],...limits(rings)}))
    const result=nest09(order,order.map(({rings},num)=>({poly:rings,rot:false,num})))
    const [a,b]=result
    const file=sheetSVG({placed:result,cuts:[]},0)
    return JSON.stringify([b.num,b.depth,b.rot,!b.num&&a.poly.length===2&&file.indexOf(path(b.poly))<file.indexOf(path([a.poly[1]]))])
  })()`))
  const square=[[0,0],[90,0],[90,90],[0,90]]
  assert.deepEqual(check([[[0,0],[90,0],[90,30],[30,30],[30,90],[0,90]]]),[0,0,false,false])
  assert.deepEqual(check([square,[[15,15],[15,70],[70,70],[70,15]]]),[0,1,false,true])
  assert.deepEqual(check([square,[[15,15],[15,65],[65,65],[65,15]]]),[1,0,false,false])
})


test('Kompensacja sprawdza końcową ścieżkę i zmienia również próbkę', () => {
  const {run}=editor()
  run(`kit('free')
    Object.assign(p,{bw:52,bh:22,grain:true,compensate:true,shared:false,gap:1,kerf:.5})
    p.parts=[customPanel('Klin',[[0,10],[50,0],[50,20]],0,0,0,'Płasko')]
    ui()`)
  assert.equal(run('currentLayout.bad'),true)
  assert.throws(()=>run('sheetSVG(currentLayout,0)'),/poza arkusz/)
  run('p.bw=60; p.bh=30; p.gap=3; ui()')
  assert.equal(run('currentLayout.bad'),false)
  run('let sampleFile; alert=()=>{}; save=(name,data)=>sampleFile=data; p.kerf=.2; sample()')
  assert.ok(run("sampleFile.includes('M33.1,6.1')"))
  run('p.compensate=false; sample()')
  assert.ok(run("sampleFile.includes('M33,6')"))
})

test('Mostek o szerokości 1 mm blokuje cięcie, również po obrocie obrysu', () => {
  const {run}=editor()
  run(`kit('free')
    const waist=[[0,0],[20,0],[20,9.5],[30,9.5],[30,0],[50,0],[50,20],
      [30,20],[30,10.5],[20,10.5],[20,20],[0,20]]
    p.parts=[customPanel('Mostek',waist,0,0,0,'Płasko')]
    ui()`)
  assert.ok(run('currentLayout.bad && findings.some(f=>f.msg.includes("mostek"))'))
  assert.ok(run('narrowBridge(waist.map(([x,y])=>[.8*x-.6*y,.6*x+.8*y]).reverse(),3)'))
  assert.equal(run('narrowBridge(waist.map(([x,y])=>[x,3*y]),3)'),false)
})

test('Zmiana motywu zachowuje własny grawer, a zapis respektuje limity odczytu', () => {
  const {run}=editor()
  run(`kit('lamp')
    const own={type:'Prostokąt',size:5,height:5,x:15,y:17,engrave:true}
    p.parts[0].holes.push(own)
    ui()
    edit(p,'style','Romb')`)
  assert.equal(run('marksOf(p.parts[0]).length'),1)
  assert.equal(run('parseProject(projectText()).parts[0].holes.some(h=>h.engrave && h.x===15)'),true)
  run(`kit('free');spawn(3);alert=()=>{}
    q.holes=Array.from({length:500},()=>({...own})); selectedHole=499; copyHole(); edit(p,'t',101)`)
  assert.equal(run('q.holes.length'),500)
  assert.equal(run('parseProject(projectText()).t'),3)
  run('q.holes.push({...own})')
  assert.equal(run('projectText()'),null)
  assert.equal(run('parseProject(JSON.stringify(p),true).parts[0].holes.length'),501)
})

test('Walcownia zachowuje jeden arkusz, grawer kopii i 62 pary po zmianie skali', () => {
  const {run}=editor()
  run('newDividedMill();p.bw=300;p.bh=220;p.shared=true;i=3;ui()')
  assert.ok(run('currentLayout.count===1 && !currentLayout.bad && links.length===62'))
  assert.ok(run('currentLayout.placed.filter(o=>o.depth).length===2'))
  run('const countA=marksOf(q).length;add()')
  assert.ok(run('q.frameSpare && !q.frameCode && countA>0 && marksOf(q).length===countA'))
  assert.ok(run('!currentLayout.bad && links.length===62 && parseProject(projectText()).parts.length===56'))
  run('undo();p.shared=false;p.bw=p.bh=600;applySize(1.5)')
  assert.ok(run('Math.abs(bounds3()[0]-480)<.001 && links.length===62 && p.t===3 && !currentLayout.bad'))
})

// Porównanie drzewa krawędzi. Każdy punkt podziału rozcina obie sąsiednie krawędzie.
function floorProfile(lines, vertices) {
  const edges = new Map()
  for (const ring of lines) ring.forEach(([x,y],i)=>{
    const [u,v]=ring[(i+1)%ring.length], dx=u-x, dy=v-y
    const points=vertices.filter(([a,b])=>Math.abs((a-x)*dy-(b-y)*dx)<1e-6 &&
      (a-u)*(a-x)+(b-v)*(b-y)<=1e-7)
    points.sort(([a,b],[c,d])=>(a-c)*dx+(b-d)*dy)
    for(let k=1;k<points.length;k++){
      const pair=[points[k-1],points[k]].sort()
      const key=JSON.stringify(pair)
      edges.set(key,(edges.get(key)||0)+1)
    }
  })
  const perimeter=[],joints=[]
  for(const [key,n] of edges){
    assert.ok(n===1||n===2,'Powtórzona krawędź '+key)
    if(n===1)perimeter.push(key)
    else joints.push(JSON.parse(key))
  }
  const length=joints.reduce((s,[[x,y],[a,b]])=>s+Math.hypot(a-x,b-y),0)
  return {perimeter:perimeter.sort(),joints,length}
}

test('Podział po brzegach kanałów zachowuje cały rzut i oryginalny grawer', () => {
  const {run}=editor()
  const [whole,cut]=JSON.parse(run(`(()=>{
    const sample=parts=>parts.filter(o=>o.frameFloor).map(o=>{
      const shift=([x,y])=>[+(x+o.x).toFixed(5),+(y+o.y).toFixed(5)]
      const lines=[outline2.base(o).map(shift)],marks=[]
      for (const h of o.holes) {
        const path=h.points.map(([x,y])=>shift([h.x+x*h.size,h.y+y*h.height]))
        if(h.engrave)marks.push(path)
        else lines.push(path)
      }
      return {lines,marks}
    })
    const plates=millFloors(true,true,true,true)
    const original=sample(plates)
    divideMillPlate(plates)
    return JSON.stringify([original,sample(plates)])
  })()`))
  const marks=a=>a.flatMap(o=>o.marks).map(m=>JSON.stringify(m)).sort()
  assert.equal(whole.length,3)
  assert.equal(cut.length,6)
  assert.deepEqual(marks(cut),marks(whole))
  const [before,after]=[whole,cut].map(a=>a.flatMap(o=>o.lines))
  const points=[...new Map([...before,...after].flat().map(pt=>[pt.join(','),pt])).values()]
  const result=floorProfile(after,points)
  assert.deepEqual(result.perimeter,floorProfile(before,points).perimeter)
  assert.ok(Math.abs(result.length-235.463773)<.00001)
  assert.ok(result.length<.47*510.052184) // łączna długość styków w wersji 1.6
})
