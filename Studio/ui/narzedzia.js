// Stan sekcji przeżywa ponowne rysowanie paneli, bez zapisu w projekcie.
const openPanels = new Map()
function panelGroup(key,title,content,initial=false,note=''){
  if(!content)return ''
  const open=openPanels.get(key)??initial
  return '<details class="paneGroup" data-pane="'+key+'"'+(open?' open':'')+
    ' ontoggle="if(this.isConnected)openPanels.set(this.dataset.pane,this.open)">'+
    '<summary>'+esc(title)+(note?'<span>'+esc(note)+'</span>':'')+'</summary>'+
    '<div class="paneBody">'+content+'</div></details>'
}
function field(o, key, title, options, min = -3000) {
  let a = o === p ? 'p' : 'q',
    v = o[key]
  return (
    '<label>' +
    title +
    (options
      ? '<select onchange="edit(' +
        a +
        ",'" +
        key +
        '\',this.value)">' +
        options.map((s) => '<option ' + (s == v ? 'selected' : '') + '>' + s + '</option>').join('') +
        '</select>'
      : '<input type=number step=any min="' +
        min +
        '" value="' +
        fmt(v) +
        '" onchange="edit(' +
        a +
        ",'" +
        key +
        "',Math.max(" +
        min +
        ',Math.min(5000,+this.value)))">') +
    '</label>'
  )
}
document.addEventListener(
  'input',
  (e) => {
    const a = e.target
    if (
      a.type === 'number' &&
      Number.isFinite(a.valueAsNumber) &&
      (/\.\d{4}/.test(a.value) || /e/i.test(a.value))
    )
      a.value = fmt(a.valueAsNumber)
  },
  true
)
document.addEventListener(
  'change',
  (e) => {
    let a = e.target
    if (a.type === 'number' && Number.isFinite(a.valueAsNumber)) a.value = fmt(a.valueAsNumber)
  },
  true
)
function inspector(part) {
  patternOpen = hingePanel = false
  right.scrollTop = 0
  sketch = null
  if (part === 1) return openMotif()
  if (part === 2) return openHinge()
  ui()
}
function viewMode(n) {
  if (n === 3) {
    sketch = null
    presentation(true)
  } else {
    if (n === 2) patternOpen = false
    go(n)
  }
}
let lastInspector = '',
  lastSheet = false
function tools11() {
  const icons = [
    'M3 19l4-1L20 5l-3-3L4 15zM14 5l3 3',
    'M4 3h16v18H4z',
    'M3 21V10L12 3l9 7v11z',
    'M4 21V10a8 8 0 0 1 16 0v11z',
    'M2 14l12-6 8 4-12 6z',
    'M2 13l10-8 10 8M5 11v7h14v-7',
    'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4'
  ]
  const actions = [
    'startSketch()',
    'spawn(0)',
    'spawn(1)',
    'spawn(2)',
    'spawn(3)',
    'roof()',
    "$('importArt').click()"
  ]
  let create = ['Szkic', 'Ściana', 'Szczyt', 'Łuk', 'Płyta', 'Dach', 'Obraz / SVG']
    .map((name, k) =>
      btn(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="' +
          icons[k] +
          '"/></svg>' +
          name,
        actions[k],
        !k && !!sketch
      )
    )
    .join('')
  return (
    '<div class="tools">' +
    create +
    '</div><i></i>' +
    btn('✥ Przesuń', 'tool(false)', !studio && !turn && !mode && !sketch) +
    btn('↻ Obróć', 'tool(true)', !studio && turn && !mode && !sketch) +
    '<i></i>' +
    tick('Przyciąganie', magnet, 'magnet=this.checked') +
    tick('Autozłącza', p.auto !== false, "edit(p,'auto',this.checked)")
  )
}
