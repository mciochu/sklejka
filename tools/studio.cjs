// Użycie: node tools/studio.cjs [check|find|build]
const { root, manifest, entry, portableFiles } = require('./manifest.cjs')
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm')
const { spawnSync } = require('node:child_process')
const { scripts, files } = manifest()
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
function find(query) {
  // Wyświetl tylko sygnatury i miejsca wywołań. Dane Boxes.py pozostają poza indeksem.
  const pattern = query.toLocaleLowerCase('pl')
  const direct = [],
    other = []
  for (const file of [entry, ...scripts.map((s) => s.src)]) {
    const js = read(file).split('\n')
    for (let n = 0; n < js.length; n++) {
      const line = js[n].trimStart()
      const def =
        line.match(/^(?:async )?function (\w+)\b/) || line.match(/^const (\w+)\s*=\s*(?:async )?\(/)
      if (def && def[1].toLowerCase().includes(pattern))
        direct.push(file + ':' + (n + 1) + '  ' + line.slice(0, 94))
      else if (line.toLocaleLowerCase('pl').includes(pattern))
        other.push(file + ':' + (n + 1) + '  ' + line.slice(0, 94))
    }
  }
  console.log([...direct, ...other].slice(0, 24).join('\n') || 'Brak dopasowań.')
  if (direct.length + other.length > 24) console.log('Pominięto dalsze wyniki. Zawęź wyszukiwanie.')
}
function check() {
  if (scripts.at(-1)?.src !== 'Studio/start.js') throw Error('Start musi być ostatni.')
  const tracked = new Set(files)
  for (const name of fs.readdirSync(path.join(root, 'Studio'), { recursive: true })) {
    const f = 'Studio/' + name.split(path.sep).join('/')
    if (/\.(css|js)$/.test(f) && !tracked.has(f)) throw Error('Brak w HTML: ' + f)
  }
  for (const { src } of scripts) {
    if (src.includes('/vendor/')) throw Error('Ciężkie paczki wczytuj na żądanie.')
    new vm.Script(read(src), { filename: src })
  }
  const bytes = scripts.reduce((sum, s) => sum + Buffer.byteLength(read(s.src)), 0)
  console.log(scripts.length + ' modułów JS · ' + Math.round(bytes / 1024) + ' KiB kodu przy starcie')
  const r = spawnSync(process.execPath, ['--test', 'tools/test/studio.test.cjs'], {
    cwd: root,
    stdio: 'inherit'
  })
  if (r.error) throw r.error
  if (r.status !== 0) process.exit(r.status || 1)
}
async function build() {
  check()
  const out = path.join(root, 'dist')
  fs.mkdirSync(out, { recursive: true })
  if (fs.lstatSync(out).isSymbolicLink()) throw Error('Nie zapisuję przez dowiązanie dist.')
  // Kopiuj tylko pliki z manifestu. Zachowaj projekty użytkownika obok programu.
  const result = path.join(out, 'Sklejka-Studio')
  const portable = portableFiles(files)
  for (const [source, destination] of portable) {
    let dir = result
    const parts = destination.split('/')
    const name = parts.pop()
    for (const segment of ['', ...parts]) {
      dir = path.join(dir, segment)
      if (!fs.existsSync(dir)) fs.mkdirSync(dir)
      const info = fs.lstatSync(dir)
      if (info.isSymbolicLink() || !info.isDirectory()) throw Error('Nieprawidłowy katalog ' + dir)
    }
    const target = path.join(dir, name)
    const info = fs.lstatSync(target, { throwIfNoEntry: false })
    if (info && (!info.isFile() || info.nlink > 1)) throw Error('Nieprawidłowy plik ' + target)
    fs.copyFileSync(path.join(root, source), target)
  }
  console.log('Gotowe · ' + path.join(result, entry) + ' · ' + portable.length + ' plików')
}
const [, , command = 'check', ...args] = process.argv
if (command === 'find' && args.length) find(args.join(' '))
else if (command === 'build')
  build().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
else if (command === 'check') check()
else {
  console.error('node tools/studio.cjs check | build | find nazwa')
  process.exitCode = 2
}
