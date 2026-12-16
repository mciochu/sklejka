// Klasyczne skrypty działają z file://. Każdy zasób ma jedną współdzieloną obietnicę.
// Po błędzie można uzupełnić brakujący plik i powtórzyć operację bez utraty modelu.
const boxesAssets = (() => {
  const sources = document.currentScript.dataset
  const pending = new Map()
  function load(key, valid) {
    if (valid()) return Promise.resolve()
    if (!pending.has(key)) {
      const file = sources[key]
      const task = new Promise((resolve, reject) => {
        const script = document.createElement('script')
        const fail = () =>
          reject(new Error('Nie udało się otworzyć ' + file + '. Skopiuj cały folder Studio.'))
        script.src = file
        script.onload = () => (valid() ? resolve() : fail())
        script.onerror = fail
        document.head.append(script)
      })
      pending.set(
        key,
        task.finally(() => pending.delete(key))
      )
    }
    return pending.get(key)
  }
  return {
    catalog: () => load('catalog', () => window.boxCatalog?.length && window.boxModels),
    engine: () => load('engine', () => window.localBoxes?.files && window.localBoxes.script)
  }
})()

async function openBoxes(edit) {
  if (!bxAll.length) {
    const button = left.querySelector('.bxOpen')
    if (button) {
      button.disabled = true
      button.setAttribute('aria-busy', 'true')
    }
    const currentProject = p
    try {
      await boxesAssets.catalog()
      bxAll = window.boxCatalog
    } catch (error) {
      alert(error.message)
      return
    } finally {
      if (button) {
        button.disabled = false
        button.removeAttribute('aria-busy')
      }
    }
    if (currentProject !== p) return
  }
  if (edit) showBoxEditor()
  else showCatalog()
}
function bxBrowse() {
  return openBoxes(false)
}
function bxEdit() {
  return openBoxes(true)
}
