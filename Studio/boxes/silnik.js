async function bxUnzip(base) {
  let raw = Uint8Array.from(atob(base), (v) => v.charCodeAt(0))
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).text()
}
async function bxData(row, values) {
  if (JSON.stringify(values) === JSON.stringify(row.defaults || {}))
    return JSON.parse(await bxUnzip(window.boxModels[row.name]))
  await boxesAssets.engine()
  return runOffline14(row.name, values)
}
let wasmWorker14,
  wasmPayload14,
  wasmTask14,
  wasmId14 = 0
function bxPayload14() {
  return (wasmPayload14 ??= window.localBoxes)
}
function stopEngine14(message) {
  wasmWorker14?.terminate()
  wasmWorker14 = null
  if (wasmTask14) {
    clearTimeout(wasmTask14.timer)
    wasmTask14.reject(Error(message))
    wasmTask14 = null
  }
}
function runOffline14(name, values) {
  if (!window.Worker || !window.WebAssembly || !window.DecompressionStream)
    throw Error('Użyj aktualnego Chrome, Edge lub Firefox.')
  let first = !wasmWorker14
  if (first) {
    const source = Uint8Array.from(atob(bxPayload14().script), (c) => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      wasmWorker14 = new Worker(url)
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 12000)
    }
    wasmWorker14.onerror = (e) => stopEngine14(e.message || 'Przeglądarka zablokowała silnik lokalny.')
    wasmWorker14.onmessage = ({ data }) => {
      if (!wasmTask14 || wasmTask14.id !== data.id) return
      const task = wasmTask14
      wasmTask14 = null
      clearTimeout(task.timer)
      if (data.error) task.reject(Error(data.error.split('\n').filter(Boolean).at(-1)))
      else
        try {
          task.resolve(JSON.parse(data.data))
        } catch (e) {
          task.reject(e)
        }
    }
    $('bxState').textContent = 'Pierwsze uruchomienie silnika lokalnego…'
  }
  if (wasmTask14) {
    clearTimeout(wasmTask14.timer)
    wasmTask14.reject(Error('Nowe parametry'))
  }
  const id = ++wasmId14
  return new Promise((resolve, reject) => {
    wasmTask14 = {
      id,
      resolve,
      reject,
      timer: setTimeout(() => stopEngine14('Przekroczono czas obliczeń. Uprość parametry.'), 60000)
    }
    wasmWorker14.postMessage({ id, files: first ? bxPayload14().files : undefined, name, values })
  })
}
async function download14(file, label) {
  try {
    await boxesAssets.engine()
  } catch (e) {
    alert(e.message)
    return
  }
  const a = document.createElement('a'),
    raw = Uint8Array.from(atob(bxPayload14().files[file] || bxPayload14()[file]), (x) => x.charCodeAt(0))
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/zip' }))
  a.download = label
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
async function checkGithub14(b) {
  b.disabled = true
  b.textContent = 'Sprawdzam…'
  try {
    const res = await fetch('https://api.github.com/repos/florianfesti/boxes/contents/boxes', {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    })
    if (!res.ok) throw Error()
    const sha = (await res.json()).find((f) => f.name === 'generators')?.sha
    if (!sha) throw Error()
    b.textContent =
      sha === '05c4ea1fb0d4585b2bd28d3021bc4f3ccd1a16f5'
        ? 'Generatory aktualne ✓'
        : 'Zmiany na GitHubie · dostępna nowsza kopia'
  } catch {
    b.textContent = 'Brak połączenia · spróbuj ponownie'
  } finally {
    b.disabled = false
  }
}
