const test = require('node:test')
const assert = require('node:assert/strict')
const editor = require('./editor.cjs')
const { run, loaded, document } = editor()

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
