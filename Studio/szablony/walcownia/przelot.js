// Nietulisko, przelot Drone Scapes Travel, m1C-WeJIV6M. Współrzędne względne.
// Jednostka odpowiada DWÓM pikselom w rzucie.
// X w prawo w ujęciu 00:45, Y od drogi ku drzewom. Zero X w osi komory.
// Rejestracja klatek 2125 → 2421: (0.99314 x + 0.00946 y + 16.47,
// -0.00946 x + 0.99314 y + 250.36). Zbliżony rzut X=(425-u)/2, Y=(v+70)/2.
// Skorygowano przesunięcie koron względem przyziemi, uproszczono naroża.
// Wymiary w mm wynikają z wybranego rozmiaru makiety. Bez skali geodezyjnej.
const flightSize = { x: 680, y: 324, z: 72 }
function isFlight(x = p) {
  return !!x?.niet && x.parts.some((o) => o.ntKey && o.ntWall === 22)
}
function millMeasure() {
  return isFlight() ? flightSize : millSize
}
function flightMinimum(t) {
  return Math.max(454, Math.ceil((680 * (t + 3.45)) / 11), Math.ceil((680 * (t * 2 + 3.45)) / 16))
}
// Film drugi, 01:20,91–01:32,43. Obrót nad osią kanału. Dla klatki 2768:
// X ≈ (352-v)/1,33, Y ≈ (438-u)/1,33 przy środku. Wysokie krawędzie
// przesunięte względem stóp. Rozstaw podpór porównany też z 0:01 i 2:00.
// Starsze zapisy zachowują własne profile i identyfikatory przy skalowaniu.
function millDuo(x = p) {
  return isFlight(x) && x.parts.some((o) => o.ntKey && (o.ntSurvey === 2 || o.ntSurvey === 3))
}
function millFlat(x = p) {
  return isFlight(x) && x.parts.some((o) => o.ntKey && o.ntSurvey === 3)
}
function flightBuild(width, t, duo = true, flat = duo) {
  const k = width / flightSize.x,
    T = t / k,
    parts = [],
    railH = 4 / k
  function wall(code, name, crest, X, Y, r = 0, open = [], decor = {}) {
    const pts = millOutline(crest, open).map(([x, y]) => [x * k, y * k])
    const o = customPanel(code + ' · ' + name, pts, (344 + X) * k, Y * k, 0, r)
    Object.assign(o, {
      ntWall: 22,
      ntKey: code,
      ntProfile: structuredClone(o.points),
      ntHome: [o.x, o.y, 0, o.w, o.h],
      ntIndex: parts.length,
      auto: false,
      glue: true,
      ntDecor: { arches: open, ...decor }
    })
    if (duo) o.ntSurvey = flat ? 3 : 2
    parts.push(o)
    return o
  }
  function pin(o, side, key, bands = [[5.8, 11.8]]) {
    o.ntEnds ??= []
    o.ntEnds.push({ side, hosts: [key], bands })
  }
  function skin(o, core) {
    core.ntGroup ??= id()
    o.ntGroup = core.ntGroup
    o.ntLaminate = core.ntKey
  }
  function roundTop(o, x, z, r, sill) {
    let shape = [[x - r, sill]]
    for (let j = 0; j <= 32; j++)
      shape.push([x - r * Math.cos((j * Math.PI) / 32), z + r * Math.sin((j * Math.PI) / 32)])
    shape.push([x + r, sill])
    o.holes.push({
      type: 'Łuk',
      x: k * x,
      y: (k * (z + r + sill)) / 2,
      size: k * r * 2,
      height: k * (z + r - sill),
      points: shape.map(([u, v]) => [(u - x) / (2 * r), (v - (z + r + sill) / 2) / (z + r - sill)])
    })
    o.ntDecor.arches.push([x, z, r])
  }

  // Kolejność tworzenia jest częścią zapisu (ntIndex) i planu montażowego.
  const build = { wall, pin, skin, roundTop, parts, duo, flat, T, t, k, railH }
  millGables(build)
  const chamber = millChamber(build)
  millChannel(build, chamber)
  millPiers(build)
  return millWings(build, chamber)
}
