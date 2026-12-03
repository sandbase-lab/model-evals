/* crumb.js — a scroll-scrubbed lamination model: one parameter `bake` drives
 * a parametric croissant cross-section from raw coil to open honeycomb.
 *
 *   `Coil` — the cross-section before the oven: 12.5 turns of alternating
 *   dough/butter bands laid on an Archimedean spiral inside a swelling dome.
 *   `bake` (0..1) separates the layers, opens ~150 butter cells into tapered
 *   alveoli (each a morphing path), swells the outline ~40%, and drives the
 *   colour ramp pale dough → deep gold.
 *   `Folds` — the three letter folds: a counter that ticks 3 → 9 → 27 as
 *   stripes multiply, and hinged thirds that rotate in.
 *   `Roll` — a triangle winding into a spiral in plan view + stepped tiers
 *   in elevation with dashed projection lines.
 *   All drawing data is deterministic (`mulberry` seed); the page eases
 *   scroll progress toward `bake` so it never jumps and can be scrubbed
 *   backwards.
 */
export const TAU = Math.PI * 2
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const lerp = (a, b, t) => a + (b - a) * t
export function mulberry(seed) {
  let s = seed | 0
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0
    let t = Math.imul(s ^ s >>> 15, 1 | s)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
export const eo = t => 1 - Math.pow(1 - t, 3)

/* ── colour ramp: pale dough → deep gold → crust brown ────────────────── */
export function ramp(b) {
  const A = [243, 226, 188], B = [233, 180, 76], C = [138, 75, 20]
  const t = eio(b)
  let c
  if (t < .6) { const u = t / .6; c = A.map((v, i) => lerp(v, B[i], u)) }
  else { const u = (t - .6) / .4; c = B.map((v, i) => lerp(v, C[i], Math.min(1, u * 1.25))) }
  return `rgb(${c.map(v => v | 0).join(',')})`
}

/* ── the cross-section: one parametric dome + spiral bands + alveoli ────
 * Geometry: dome outline (flattened base), 12.5 spiral turns at radius
 * ~0.06..0.94 of the dome. Bands alternate dough/butter. ~150 cells sit on
 * the spiral; at bake>0 each opens into a tapered tear-drop alveolus whose
 * size ∝ (1 − r_norm·0.4) + noise, and butter bands shrink to lines. */
export class Coil {
  constructor(seed) {
    const R = mulberry(seed)
    this.cells = []
    this.TURNS = 12.5
    const N = 150
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1)                       /* along spiral 0..1 */
      const th = u * this.TURNS * TAU
      const rn = .10 + .84 * u                    /* normalised radius */
      const size = .012 + .020 * (1 - rn * .45) * (.55 + .9 * R())   /* alveolus half-size */
      const tear = .45 + .5 * R()                 /* taper factor */
      const squash = .8 + .5 * R()
      const jx = (R() - .5) * .03, jy = (R() - .5) * .03
      this.cells.push({ u, th, rn, size, tear, squash, jx, jy, kind: R() < .5 ? 'butter' : 'membrane' })
    }
    /* layered sine noise for the wobble */
    this.n1 = R() * TAU, this.n2 = R() * TAU, this.n3 = R() * TAU
  }
  /* dome outline at bake b: half-width swells ~40%, base flattened */
  dome(t, b) {                              /* t: 0..1 around outline */
    const a = t * TAU
    const swell = 1 + .4 * b
    const wob = 1 + .03 * Math.sin(3 * a + this.n1) + .02 * Math.sin(7 * a + this.n2)
    let x = Math.cos(a) * .5 * swell * wob
    let y = Math.sin(a) * .34 * swell * wob - .04
    if (y > 0) y *= .62                      /* flattened base */
    return [x, y]
  }
  /* a point on the spiral at param u (0..1) at bake b — bands separate
   * outward as cells open */
  spiralPt(u, b) {
    const th = u * this.TURNS * TAU
    const rn = .10 + .84 * u
    const sep = 1 + b * (.16 + .24 * Math.sin(this.n3 + u * 5))   /* bands push apart */
    const [dx, dy] = this.dome(0, b)
    const a = th
    const wob = 1 + .03 * Math.sin(3 * a + this.n1) + .02 * Math.sin(7 * a + this.n2)
    return [Math.cos(a) * .5 * rn * sep * wob * (1 + .4 * b),
            Math.sin(a) * .34 * rn * sep * wob * (1 + .4 * b) - .04]
  }
  /* cell polygon (tear-drop alveolus) at bake b → flat band before, open
   * tapered cell after. Returns {pts:[x,y][], kind, open} */
  cellPath(cell, b) {
    const [cx, cy] = this.spiralPt(cell.u, b)
    const open = eio(b)
    const r = cell.size * (0.25 + open * 1.15)
    const rot = cell.th + Math.PI / 2 + open * .7
    const ca = Math.cos(rot), sa = Math.sin(rot)
    const pts = []
    const N = 8
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU
      /* tear drop: pull top of the ellipse toward +rot */
      const px = Math.cos(a) * r * cell.squash
      let py = Math.sin(a) * r
      py += (a < Math.PI ? -1 : 1) * r * cell.tear * open * Math.sin(a) * .9
      pts.push([cx + jxOf(cell) * 30 * (1 - b) + px * ca - py * sa,
                cy + jyOf(cell) * 30 * (1 - b) + px * sa + py * ca])
    }
    return { pts, kind: cell.kind, open }
  }
}

function jxOf(c) { return c.jx }
function jyOf(c) { return c.jy }

/* ── folds: 1 → 3 → 9 → 27 stripes; hinged thirds rotate in ─────────────── */
export class Folds {
  constructor() { this.turn = 0 }
  /* turn 0..3 continuous: each integer is one letter fold. Stripes only
   * multiply when a fold completes — the counter snaps 1 → 3 → 9 → 27. */
  bands(t) {
    const p = clamp(t, 0, 3)
    return Math.pow(3, Math.min(3, Math.floor(p + 1e-6)))
  }
  /* hinge progress for the current fold: which third is swinging */
  hinge(t) {
    const p = clamp(t, 0, 3), f = p - Math.floor(p)
    if (p >= 3 || p <= 0) return { wing: -1, a: 0 }
    return { wing: Math.floor(p) % 3, a: eo(f) }
  }
}

/* ── roll: triangle winds into a spiral in plan + stepped tiers in elevation */
export class Roll {
  constructor(seed) { this.R = mulberry(seed); this.sp = 0 }
  set(p) { this.sp = clamp(p, 0, 1) }
  /* plan view: a point on the wound spiral at arc param u (0..1 of the roll) */
  spiral(u) {
    const th = u * 4.2 * TAU * this.sp + .6
    const r = .05 + .30 * u * this.sp
    return [Math.cos(th) * r, Math.sin(th) * r * .8]
  }
  /* elevation tiers: number of stacked ridges visible */
  tiers() { return Math.round(3 + this.sp * 9) }
}

/* ── page state: scroll progress → eased bake ──────────────────────────── */
export class Bake {
  constructor() { this.cur = 0; this.tgt = 0 }
  target(v) { this.tgt = clamp(v, 0, 1) }
  step(dt) {
    const k = 1 - Math.exp(-dt * .005)
    this.cur = lerp(this.cur, this.tgt, k)
    if (Math.abs(this.cur - this.tgt) < .0005) this.cur = this.tgt
    return this.cur
  }
}
