/* lichen.js — Gray-Scott reaction–diffusion on a slab, with a species-id
 * channel so different colonies carry different feed/kill parameters.
 * Bare stone is claimed by the strongest neighbouring colony; claimed
 * stone never diffuses across the border, so territories meet and hold
 * a dark contact line — as real lichens do.
 *
 * Mechanism (multi-species reaction–diffusion):
 *   Two chemicals U,V per texel on a coarse grid (~240 long side) plus
 *   ID (species 0..4) and BT (colonisation time). Each species owns its
 *   own (F, k, Du, rate, claim kick, re-seed) tuple in the labyrinth band
 *   with a low diffusion ratio, so colonies fold into winding lobes.
 *   Inoculum is speckled, living lobes settle after MATURE steps and
 *   dead interior keeps reacting, so the centre fills instead of emptying.
 *   Per step (8-neighbour Laplacian, orthogonal .2 / diagonal .05):
 *     - an empty texel next to a living colony is *claimed* by the
 *       strongest neighbour (highest V) — ID + BT written at claim;
 *       dry stone claims less often, rain lowers the claim floor.
 *     - reaction r = u·v·v; species rate scales by the moisture field
 *       MO[i] (+ rain boost). U feeds at Du·lu − r + F(1−u);
 *       V decays at Dv·lv + r − (F+k)v. Claimed texels never diffuse
 *       chemicals *into* a different species — the frontier holds.
 *   Shading reads the field: alpha from V (+ age fill), pseudo-relief
 *   from the V gradient (lit upper-left), pale young margin for
 *   age<.1, darkening areoles for age>.3, hashed apothecia discs in
 *   old crust, a near-black line wherever two different IDs touch.
 *   The slab mask MK (edge erosion + corner chips + conchoidal notch)
 *   is built once per resize from fbm height noise; stone itself is a
 *   baked offline canvas layered from a height field.
 *
 *   Step(dt, rain, wipeX) integrates one frame of years; the wipe is a
 *   scraping blade that resets everything to its left.
 */
export const TAU = Math.PI * 2, PI = Math.PI
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export function mulberry(seed) {
  let s = seed | 0
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0
    let t = Math.imul(s ^ s >>> 15, 1 | s)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
/* lattice gradient noise: a shuffled byte table picks one of eight unit
 * gradients per lattice corner; quintic fade between corners. */
const PERM = (() => {
  const r = mulberry(4242), a = Array.from({ length: 256 }, (_, i) => i), p = new Uint8Array(512)
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255]
  return p
})()
const GDX = new Float32Array([1, -1, 0, 0, .7071, -.7071, .7071, -.7071])
const GDY = new Float32Array([0, 0, 1, -1, .7071, .7071, -.7071, -.7071])
export function gnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), dx = x - xi, dy = y - yi
  const X = xi & 255, Y = yi & 255
  const h00 = PERM[PERM[X] + Y] & 7, h10 = PERM[PERM[X + 1] + Y] & 7
  const h01 = PERM[PERM[X] + Y + 1] & 7, h11 = PERM[PERM[X + 1] + Y + 1] & 7
  const n00 = GDX[h00] * dx + GDY[h00] * dy, n10 = GDX[h10] * (dx - 1) + GDY[h10] * dy
  const n01 = GDX[h01] * dx + GDY[h01] * (dy - 1), n11 = GDX[h11] * (dx - 1) + GDY[h11] * (dy - 1)
  const sx = dx * dx * dx * (dx * (dx * 6 - 15) + 10), sy = dy * dy * dy * (dy * (dy * 6 - 15) + 10)
  const top = n00 + (n10 - n00) * sx, bot = n01 + (n11 - n01) * sx
  return top + (bot - top) * sy            /* roughly -0.7 .. 0.7 */
}
/* octave sum; each octave is rotated ~37 degrees and shifted so lattice rows never line up */
export function fbm(x, y, oct = 3) {
  let sum = 0, amp = .55, px = x, py = y
  for (let o = 0; o < oct; o++) {
    sum += amp * gnoise(px, py)
    const nx = px * 1.6 - py * 1.2 + 19.3, ny = px * 1.2 + py * 1.6 - 7.7
    px = nx; py = ny; amp *= .5
  }
  return sum
}
/* signed distance (grid cells) inside the slab outline: worn edge, two
 * clipped corners and a shell-shaped notch out of the lower edge. */
export function slabEdge(x, y, gw, gh) {
  const inset = Math.max(3, Math.round(gh * .035))
  const worn = Math.min(x, y, gw - 1 - x, gh - 1 - y) + fbm(x * .085 + 4, y * .085 - 2, 3) * 3.4 - inset
  const cutA = ((gw - x) + y * 1.1 - gh * .16) / 1.487
  const cutB = (x * .7 + (gh - y) - gh * .1) / 1.221
  const notch = Math.hypot(x - gw * .63, (y - gh * 1.0) * 1.35) - gh * .085
  return Math.min(worn, cutA, cutB, notch)
}

/* species table: [F feed, k kill, Du, rate, claim kick, inward re-seed chance] — index 0 unused.
 * All four sit in the labyrinth band of Gray-Scott, so a colony grows as winding lobes with
 * bare channels; the kick and re-seed keep its centre from emptying into a ring. */
export const MATURE = 420   /* steps until a claimed cell has settled */

export const SPECIES = [
  null,
  [0.0360, 0.0595, 0.14, 0.95, 0.30, 0.010],   /* 1 Xanthoria parietina — dense coral maze */
  [0.0290, 0.0570, 0.13, 0.95, 0.30, 0.010],   /* 2 Parmelia saxatilis — open net of ridges */
  [0.0420, 0.0600, 0.18, 0.90, 0.30, 0.010],   /* 3 Rhizocarpon geographicum — packed blotches */
  [0.0460, 0.0610, 0.24, 0.75, 0.30, 0.010],   /* 4 Ochrolechia parella — slow, near-solid crust */
]
export const COL = [null, [233, 163, 38], [146, 160, 156], [176, 188, 72], [226, 218, 196]]

export class Slab {
  /* gw × gh reaction grid; slabN counts colonisable texels. */
  constructor(gw, gh, R) {
    this.gw = gw; this.gh = gh
    const N = gw * gh
    this.R = R || mulberry(7)
    this.U = new Float32Array(N).fill(1)
    this.V = new Float32Array(N)
    this.U2 = new Float32Array(N)
    this.V2 = new Float32Array(N)
    this.ID = new Uint8Array(N)
    this.BT = new Float32Array(N)
    this.BS = new Uint32Array(N)   /* step index at colonisation, for maturing */
    this.steps = 0
    this.MO = new Float32Array(N)
    this.MK = new Uint8Array(N)
    this.queue = []
    this.T = 0            /* years */
    this.Tmax = .3        /* one step() call integrates this many years */
    this.slabN = 0
    this.buildMask()
  }
  buildMask() {
    const { gw, gh } = this
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x
      this.MK[i] = slabEdge(x, y, gw, gh) > 0 ? 1 : 0
      this.slabN += this.MK[i]
      this.MO[i] = .45 + .55 * clamp(fbm(x / gh * 2.1 + 3, y / gh * 2.1 + 7, 2) * 1.6 + .5, 0, 1)
    }
  }
  clear() {
    this.U.fill(1); this.V.fill(0); this.ID.fill(0); this.BT.fill(0); this.BS.fill(0)
    this.queue.length = 0
  }
  /* sow spores at grid coords (u,v in 0..1); takes only on bare stone. */
  brush(u, v, big, id) {
    this.queue.push([u * this.gw, v * this.gh, big ? 3.4 : 2.3, id])
  }
  pending() { return this.queue.length > 0 }
  /* integrate one step. rain∈[0,1], wipe∈[0,1] or −1 off. */
  step(dt, rain, wipe) {
    const { gw, gh, U, V, U2, V2, ID, BT, BS, MO, MK } = this
    const T = this.T, NS = this.steps
    /* sow queued spores */
    for (const [bx, by, br, id] of this.queue.splice(0, 8)) {
      for (let y = Math.max(1, by - br | 0); y <= Math.min(gh - 2, by + br); y++)
        for (let x = Math.max(1, bx - br | 0); x <= Math.min(gw - 2, bx + br); x++) {
          const i = y * gw + x
          if (MK[i] && !ID[i] && (x - bx) * (x - bx) + (y - by) * (y - by) < br * br) {
            /* speckled inoculum: a uniform disc grows into a symmetric ring, scattered
             * spores break that symmetry so the colony folds into lobes behind its front */
            ID[i] = id; BT[i] = T; BS[i] = NS
            if (this.R() < .3) { V[i] = .5 + .45 * this.R(); U[i] = .42 } else { V[i] = 0; U[i] = 1 }
          }
        }
    }
    const wx = wipe > -.5 ? wipe * gw : -1
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x
      if (!MK[i] || x < wx) { U2[i] = 1; V2[i] = 0; if (x < wx) { ID[i] = 0; BT[i] = 0 } continue }
      let id = ID[i]
      let u = U[i]
      const v = V[i]
      let lu = 0, lv = 0, best = .02 - .012 * rain, bid = 0   /* wet stone takes spores more readily */
      for (let k = 0; k < 8; k++) {
        const j = i + (k === 0 ? 1 : k === 1 ? -1 : k === 2 ? gw : k === 3 ? -gw
                    : k === 4 ? gw + 1 : k === 5 ? gw - 1 : k === 6 ? 1 - gw : -gw - 1)
        const w = k < 4 ? .2 : .05, nj = ID[j]
        if (nj && V[j] > best) { best = V[j]; bid = nj }
        if (id && nj && nj !== id) continue   /* claimed: no cross-species flux */
        lu += w * (U[j] - u); lv += w * (V[j] - v)
      }
      const wet = MO[i] + .75 * rain          /* rain lifts the damp ceiling: up to ~1.75× faster */
      if (!id && bid && this.R() < wet * wet) {  /* bare claimed by strongest neighbour; dry stone slows the front */
        id = ID[i] = bid; BT[i] = T; BS[i] = NS
        /* a random dip in U where the front lands breaks the radial symmetry, so it splits into lobes */
        u -= (SPECIES[bid][4] || 0) * this.R()
      } else if (id && v < .06 && this.R() < (SPECIES[id][5] || 0)) {
        /* spores re-take bare patches inside the colony when a living lobe is near */
        if (best > .15 && bid === id) { V2[i] = .25 + .25 * this.R(); U2[i] = .5; continue }
      }
      const p = SPECIES[id || 4]
      const r = u * v * v
      /* a thallus is busy while young and settles as it matures, so the lobes laid down
       * behind the front keep their shape instead of drifting forever */
      const age = NS - BS[i]
      const rate = wet * p[3] * (id && v > .12 ? Math.max(0, 1 - age / MATURE) : 1)
      U2[i] = clamp(u + rate * (p[2] * lu - r + p[0] * (1 - u)), 0, 1)
      V2[i] = clamp(v + rate * (p[2] * .5 * lv + r - (p[0] + p[1]) * v), 0, 1)
    }
    this.U = U2; this.U2 = U; this.V = V2; this.V2 = V
    this.T += dt; this.steps++
  }
  coverage() {
    const s = [0, 0, 0, 0]
    for (let i = 0; i < this.ID.length; i++) if (this.ID[i]) s[this.ID[i] - 1]++
    return s.map(x => x / this.slabN)
  }
  /* render the field into an ImageData (w=gw,h=gh), one px per texel. */
  paint(img) {
    const { gw, gh, V, ID, BT } = this, d = img.data, T = this.T
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x, o = i * 4, id = ID[i]
      if (!id) { d[o + 3] = 0; continue }
      const v = V[i], age = T - BT[i]
      const fill = (id === 2 ? 0 : .3) * clamp((age - .1) / .4, 0, 1)
      const a = clamp((v + fill - .11) / .09, 0, 1)
      const nb = (ID[i + 1] !== id && ID[i + 1]) || (ID[i + gw] !== id && ID[i + gw])
      const c = COL[id]
      const lit = .86 + (V[i - 1] - V[i + 1] + V[i - gw] - V[i + gw]) * 1.5
      const yg = Math.max(0, 1 - age / .1)
      const old = 1 - .28 * clamp(age - .3, 0, 1)
      const tone = (.72 + .36 * Math.min(1, v / .4)) * lit * old * (.93 + .08 * Math.sin(BT[i] * 104))
      if (nb) { d[o] = 18; d[o + 1] = 20; d[o + 2] = 22; d[o + 3] = 235; continue }
      d[o]     = (c[0] + (245 - c[0]) * yg * .45) * tone
      d[o + 1] = (c[1] + (242 - c[1]) * yg * .45) * tone
      d[o + 2] = (c[2] + (222 - c[2]) * yg * .45) * tone
      d[o + 3] = a * 255
      if (age > .35 && ((x * 73856093 ^ y * 19349663) >>> 0) % 100 > 93 && a > .5) {
        const k = id === 1 ? [214, 117, 51] : [22, 23, 24]
        d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]
      }
    }
  }
  state() {
    let claimed = 0
    for (let i = 0; i < this.ID.length; i++) if (this.ID[i]) claimed++
    return { T: this.T, claimed, slabN: this.slabN, coverage: this.coverage() }
  }
}
