// Plik HTML jest jedyną listą modułów, ich kolejności i zasobów odkładanych do pierwszego użycia.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const entry = 'Sklejka.html'

function manifest(dir = root) {
  const html = fs.readFileSync(path.join(dir, entry), 'utf8')
  const scripts = [...html.matchAll(/<script\b([^>]*)>/gi)].map(([, attrs]) => {
    const { src, ...data } = Object.fromEntries(
      [...attrs.matchAll(/([\w-]+)="([^"]+)"/g)].map(([, k, v]) => [k, v])
    )
    const dataset = Object.fromEntries(
      Object.entries(data)
        .filter(([k]) => k.startsWith('data-'))
        .map(([k, v]) => [k.slice(5), v])
    )
    return { src, dataset }
  })
  const css = Array.from(html.matchAll(/<link\b[^>]*href="([^"]+)"/g), (m) => m[1])
  const files = [entry, ...css, ...scripts.flatMap((s) => [s.src, ...Object.values(s.dataset)])]
  const known = new Set()
  for (const f of files) {
    if (!f || (f !== entry && !/^Studio\/[a-zA-Z0-9_/-]+\.(js|css)$/.test(f)) || known.has(f))
      throw Error('Nieprawidłowa lub podwójna ścieżka w HTML: ' + f)
    known.add(f)
    let pos = dir
    for (const name of f.split('/')) {
      if (!fs.readdirSync(pos).includes(name)) throw Error('Brak pliku lub błędna wielkość liter: ' + f)
      pos = path.join(pos, name)
      if (fs.lstatSync(pos).isSymbolicLink()) throw Error('Dowiązanie poza paczką: ' + f)
    }
  }
  return { scripts, files, css }
}
// Lista do wydania powstaje ze źródeł. W dist mogą leżeć prywatne projekty.
function portableFiles(files) {
  const entries = [
    ...files.map((file) => [file, file]),
    ['Podzial.html', 'Podzial.html'],
    ['README.md', 'Studio/README.md'],
    ['ZRODLA.md', 'Studio/ZRODLA.md']
  ]
  const targets = new Set()
  for (const [source, target] of entries) {
    if (targets.has(target.toLowerCase())) throw Error('Powtórzony plik wydania: ' + target)
    if (!fs.lstatSync(path.join(root, source)).isFile()) throw Error('Nieprawidłowe źródło: ' + source)
    targets.add(target.toLowerCase())
  }
  return entries
}
module.exports = { root, manifest, entry, portableFiles }
