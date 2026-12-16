// Model i eksport uruchamiają się z HTML w odizolowanym środowisku testowym bez DOM i GPU.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm')
const { root, manifest } = require('../tools/manifest.cjs')
module.exports = function editor(dir = root) {
  const noop = () => {},
    els = new Map()
  const el = {
    style: {},
    dataset: {},
    classList: { toggle: noop },
    clientWidth: 720,
    clientHeight: 620,
    options: [],
    addEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    getContext: () =>
      new Proxy(
        { getImageData: () => ({ data: new Uint32Array(720 * 620) }) },
        { get: (t, k) => t[k] || noop }
      ),
    insertAdjacentHTML: noop,
    append: noop,
    prepend: noop,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    showModal() {
      this.open = true
    },
    close() {
      this.open = false
      this.onclose?.()
    },
    remove: noop,
    setPointerCapture: noop,
    selectedIndex: 0
  }
  const document = {
    title: '',
    createElement: () => ({ ...el }),
    getElementById(k) {
      if (!els.has(k))
        els.set(
          k,
          Object.defineProperty({ ...el }, 'valueAsNumber', {
            get() {
              return Number(this.value)
            }
          })
        )
      return els.get(k)
    },
    querySelector: () => null,
    addEventListener: noop
  }
  const app = vm.createContext({
    document,
    addEventListener: noop,
    removeEventListener: noop,
    Path2D: class {},
    alert(msg) {
      throw Error(msg)
    },
    confirm: () => true,
    structuredClone,
    TextEncoder,
    Blob,
    Response,
    DecompressionStream,
    atob,
    console,
    setTimeout,
    clearTimeout
  })
  app.window = app
  const run = (source, filename = 'editor') => vm.runInContext(source, app, { filename })
  const scripts = manifest(dir).scripts
  const load = (src) => run(fs.readFileSync(path.join(dir, src), 'utf8'), src)
  for (const { src, dataset } of scripts) {
    document.currentScript = { dataset }
    load(src)
  }
  document.currentScript = null
  const loaded = []
  document.head = {
    append(script) {
      loaded.push(script.src)
      load(script.src)
      script.onload()
    }
  }
  return { run, loaded, document }
}
