const [left, right, hint, tabs, statusbar, c] = ['left', 'right', 'hint', 'tabs', 'statusbar', 'c'].map(
  (k) => document.getElementById(k)
)
const $ = (id) => document.getElementById(id),
  ctx = c.getContext('2d'),
  hist = []
let p,
  i = 0,
  mode = 0,
  yaw = -0.58,
  pitch = 0.42,
  zoom = 1,
  spread = 0,
  drag,
  hits = [],
  W,
  H,
  S
let q
function fmt(v) {
  return typeof v === 'number' ? Number(v.toFixed(3)) : v
}
