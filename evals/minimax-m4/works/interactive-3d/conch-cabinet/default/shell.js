/* shell.js — mechanism for conch-cabinet.
 * Raup's shell: a swept ellipse riding a logarithmic spiral.
 * Parameters — W (growth per circuit), D (how far the tube stands off
 * the axis), T (down-axis creep), S (mouth outline), N (turns), K (mouth
 * tilt), plus ornament (ribs / cords / knobs) and a colour pattern in
 * (θ,φ) surface space (flames / bands / dots).
 *
 * The "body" is the swept vertex grid; the seam is the parameter
 * equation (r = s·(rc + cc·cosK − ee·sinK), y = −s·(T·rc + cc·sinK +
 * ee·cosK)) + the painter's-algorithm quad sort. Swap the parameter
 * vector for any Raup point and the same builder sweeps it.
 *
 * Time is injected: step(dt) eases parameters + the camera tween;
 * geometry is deterministic given the parameter vector. */

export const TAU = Math.PI * 2
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const lerp = (a, b, t) => a + (b - a) * t
/* Hermite ramp: 0 below lo, 1 above hi, cubic S between. */
const hermite = t => t * t * (3 - 2 * t)
export const ramp = (lo, hi, x) => hermite(clamp((x - lo) / (hi - lo), 0, 1))
export function mulberry(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* Pigment is painted in layers over a cream ground. Each layer reads the
 * surface coordinates (whorl angle th, wrapped mouth angle wrapped, raw ph,
 * distance from the aperture) and returns how strongly its ink covers this
 * point; the ink is then mixed in, layer by layer, in INK order. */
const GROUND = [251, 245, 236], AGED = [228, 190, 170]
const BAND_RING = [[-1.28, .13], [-.62, .2], [.12, .1], [.72, .19], [1.3, .11]]
const lineFlames = (th, wrapped, ph, fromAp) => {
  const zig = Math.abs(2 * ((ph * 3 / TAU) % 1) - 1)
  const wave = Math.sin(th * 10 + 2.1 * zig + .7 * Math.sin(th * 3.1))
  return ramp(-.22, .62, wave) * ramp(-.85, -.3, Math.cos(wrapped)) * (.22 + .78 * ramp(.5, 2.6, fromAp))
}
const ringBands = (th, wrapped) => {
  let peak = 0
  for (const [centre, width] of BAND_RING) peak = Math.max(peak, 1 - ramp(width * .6, width, Math.abs(wrapped - centre)))
  return peak * (.82 + .18 * Math.sin(th * 41 + wrapped * 3))
}
const spotGrid = (th, wrapped) => {
  const lane = wrapped * 11 / TAU, laneN = Math.round(lane)
  const across = th * 13 / TAU + laneN * .5
  const du = 2 * (across - Math.round(across)), dv = 2 * (lane - laneN)
  return (1 - ramp(.16, .5, du * du + dv * dv)) * ramp(-.7, -.1, Math.cos(wrapped))
}
/* tent-mark mosaic: a cell hash picks a light wash and, for low hashes, a dark tile */
const tentCell = (th, ph) => {
  const row = (th * 26 / TAU) | 0, cell = ((ph * 40 / TAU) | 0) % 40
  return ((row * 7 + cell * 13) % 97) / 97
}
const INK = [
  { slot: 0, rgb: [160, 80, 54], cover: lineFlames },
  { slot: 1, rgb: [108, 68, 50], cover: ringBands },
  { slot: 2, rgb: [168, 84, 58], cover: spotGrid },
  { slot: 3, rgb: [222, 160, 112], cover: (th, w, ph) => { const h = tentCell(th, ph); return .5 * (h < .5 ? .1 + .8 * h : .5 + .4 * (1 - h)) } },
  { slot: 3, rgb: [92, 48, 38], cover: (th, w, ph) => tentCell(th, ph) < .24 ? .9 : 0 },
]
const tint = (c, rgb, k) => { c[0] += (rgb[0] - c[0]) * k; c[1] += (rgb[1] - c[1]) * k; c[2] += (rgb[2] - c[2]) * k }
/* shellColour(out, th, ph, row, age, fromAp, pat, growth) → [r,g,b] in out */
export function shellColour(out, th, ph, row, age, fromAp, pat, growth) {
  out[0] = GROUND[0]; out[1] = GROUND[1]; out[2] = GROUND[2]
  tint(out, AGED, .6 * age * age)
  const wrapped = ph > Math.PI ? ph - TAU : ph
  for (const layer of INK) {
    const weight = pat[layer.slot]
    if (weight > .004) tint(out, layer.rgb, weight * layer.cover(th, wrapped, ph, fromAp))
  }
  const odd = row & 1
  const shade = 1 - .012 * odd - growth * (.085 * odd + .07 * ramp(.9, 1, Math.cos(th * 5)))
  out[0] *= shade; out[1] *= shade; out[2] *= shade
}

/* the cabinet's eight drawers — the Unmapped Sea's parameter vectors:
 * invented specimens, each one a setting of the same six numbers. */
export const SHELLS = [
  { num: 'I', name: 'Lantern Coil', latin: 'Luminospira vitrea', W: 3.2, D: .06, T: 0, S: 1.25, N: 4, orn: 0, pat: 1, view: [.32, 1.18], note: 'Every circuit multiplies its predecessor by one fixed factor; with no climb the coil never leaves its plane.' },
  { num: 'II', name: 'Meadow Globe', latin: 'Tumidella pratensis', W: 1.85, D: .03, T: .8, S: 1.05, N: 5, orn: 1, pat: 2, view: [-.5, .16], note: 'Modest widening and a modest climb give the round-shouldered globe.' },
  { num: 'III', name: 'Long Drill', latin: 'Turrilia procera', W: 1.18, D: .04, T: 4.2, S: 1, N: 9, orn: 2, pat: 0, view: [-.42, .1], note: 'Slow widening, fast climb: the tube stacks into a long drill.' },
  { num: 'IV', name: 'Awning Cone', latin: 'Velata conica', W: 1.5, D: .1, T: .7, S: 2.9, K: .3, N: 7, orn: 0, pat: 4, view: [-.55, .14], note: 'A tall-set mouth leaned outward, each circuit wrapping deep over the last.' },
  { num: 'V', name: 'Ledge Top', latin: 'Fastigia picta', W: 1.4, D: 0, T: 1.1, S: .72, N: 8, orn: 2, pat: 3, view: [-.45, .2], note: 'Turns stacked square on the axis make a tidy cone on a flat base.' },
  { num: 'VI', name: 'Open Bowl', latin: 'Lacunaria patula', W: 9000, D: 0, T: .15, S: 1.45, N: 2, orn: 2, pat: 0, view: [3, .32, 1.45], note: 'Expansion in the thousands: the tube cannot finish even one circuit and opens into a bowl.' },
  { num: 'VII', name: 'Open Horn', latin: 'Solenospira aperta', W: 2.3, D: .5, T: 0, S: 1, N: 3, orn: 1, pat: 0, view: [.3, 1.12], note: 'An open coil — the hidden, gas-filled float its animal wears inside the body.' },
  { num: 'VIII', name: 'Uninhabitable', latin: 'Inanispira nulla', W: 1.42, D: .68, T: 2.4, S: 1, N: 5.5, orn: 4, pat: 1, view: [-.4, .12], note: 'Detached whorls must be built at full cost; easy to draw, nearly impossible to live in.' },
]
for (const p of SHELLS) { p.lw = Math.log(p.W) / Math.LN10; p.K = p.K || 0 }

/* ornament → a weight vector [growth-lines, cords, ribs, knobs]. */
const vec = i => { const v = [0, 0, 0, 0]; if (i > 0) v[i - 1] = 1; return v }
const patv = i => { const v = [0, 0, 0, 0]; if (i > 0) v[i - 1] = 1; return v }

export class Shell {
  /* nu = verts around the aperture; maxV caps the angle-sample count. */
  constructor(nu = 44, maxV = 200) {
    this.nu = nu; this.maxV = maxV
    this.cph = new Float32Array(nu); this.sph = new Float32Array(nu)
    this.cord = new Float32Array(nu); this.ribm = new Float32Array(nu); this.knob = new Float32Array(nu)
    const nc = Math.round(nu / 5)
    for (let u = 0; u < nu; u++) {
      const ph = TAU * u / nu
      this.cph[u] = Math.cos(ph); this.sph[u] = Math.sin(ph)
      this.cord[u] = Math.cos(nc * ph)
      this.ribm[u] = .5 + .5 * Math.cos(ph)
      this.knob[u] = Math.pow(Math.max(0, Math.cos(ph - 5.5)), 6)
    }
    /* params ease toward targets */
    this.P = { lw: 0, D: 0, T: 0, S: 0, N: 0, K: 0, orn: [0, 0, 0, 0], pat: [0, 0, 0, 0] }
    this.Tg = null                     /* morph target */
    this.morphT = 0
    this.mesh = null                   /* built vertex+quad buffers */
    this.yaw = 0; this.pitch = .3; this.yawT = 0; this.pitchT = .3
    this.events = []
    this._c = [0, 0, 0]
  }
  /* aim at a preset (parameters ease in; the mesh rebuilds each step). */
  loadPreset(p, instant = false) {
    this.Tg = { lw: p.lw, D: p.D, T: p.T, S: p.S, N: p.N, K: p.K, orn: vec(p.orn), pat: patv(p.pat) }
    this.yawT = p.view[0]; this.pitchT = p.view[1]
    if (instant) {
      this.P = JSON.parse(JSON.stringify(this.Tg)); this.yaw = this.yawT; this.pitch = this.pitchT
      this.Tg = null; this.build()
    }
    this.events.push(p.name + ' — ' + p.latin)
  }
  /* sweep the generating ellipse along the spiral → verts + quads. */
  build() {
    const P = this.P, nu = this.nu, maxV = this.maxV
    const W = Math.pow(10, P.lw), lnW = Math.log(W), N = P.N, D = P.D, T = P.T * 2, S = P.S
    const ck = Math.cos(P.K || 0), sk = Math.sin(P.K || 0)
    const turns = Math.min(N, Math.log(350) / lnW), rc = (1 + D) / 2, a = (1 - D) / 2, angStart = -turns * TAU
    const nSeg = Math.max(1, Math.ceil(turns * 2 - 1e-6))
    const segW = new Float32Array(24); let sumw = 0
    for (let m = 0; m < nSeg; m++) { const fr = m < nSeg - 1 ? 1 : (turns * 2 - (nSeg - 1)); segW[m] = fr * Math.max(.18, Math.exp(-lnW * .3 * m)); sumw += segW[m] }
    const rAng = [], rSeg = [], rF = []
    for (let m = nSeg - 1; m >= 0; m--) {
      const n = Math.max(3, Math.min(110, Math.round(maxV * segW[m] / sumw)))
      const a0 = m === nSeg - 1 ? angStart : -(m + 1) * Math.PI, a1 = -m * Math.PI
      for (let k = 0; k < n; k++) { rAng.push(a0 + (a1 - a0) * k / n); rSeg.push(m); rF.push(k / n) }
    }
    rAng.push(0); rSeg.push(0); rF.push(1)
    const nR = rAng.length
    const tl = Math.min(.6, turns * .3) * TAU
    const oG = P.orn[0], oC = P.orn[1], oR = P.orn[2], oK = P.orn[3]
    /* mouth opening along the sweep: 0 at the apex, eased up to full over tl */
    const taperAt = g => ramp(angStart, angStart + tl, g) ** .6
    /* normalised radius² of (r,y) inside the tube section laid down at angle gPrev
     * (< 1 means inside), or null when that section is still a closed point */
    const sectionNorm = (r, y, gPrev) => {
      const open = taperAt(gPrev)
      if (open < .03) return null
      const grow = Math.exp(lnW * gPrev / TAU)
      const out = r / grow - rc, down = -y / grow - T * rc
      const along = out * ck + down * sk, across = (down * ck - out * sk) / S
      return (along * along + across * across) / ((a * open) ** 2)
    }
    /* a vertex is buried when one of the two previous whorls already encloses it;
     * only whorls that exist (k·τ within the N-turn sweep) are tested */
    const BACK = [TAU, 2 * TAU]
    const buried = (r, y, g) => {
      const reach = Math.min(2, Math.floor((g + N * TAU) / TAU))
      return BACK.slice(0, Math.max(0, reach)).some(off => { const n = sectionNorm(r, y, g - off); return n !== null && n < .95 }) ? 1 : 0
    }
    const vx = new Float32Array(nR * nu * 3)
    const bur = new Uint8Array(nR * nu)
    let j = 0, vi = 0, rmax = 0, xmin = 1e9, xmax = -1e9, ymin = 1e9, ymax = -1e9, zmin = 1e9, zmax = -1e9
    for (let i = 0; i < nR; i++) {
      const ang = rAng[i], s = Math.exp(lnW * ang / TAU), ca = Math.cos(ang), sa = Math.sin(ang)
      const tp = taperAt(ang), th = N * TAU + ang
      const ribA = oR ? Math.cos(th * 9) : 0, kn = oK ? Math.pow(Math.max(0, Math.cos(th * 8)), 2) : 0
      for (let u = 0; u < nu; u++) {
        const disp = 1 + oC * .05 * this.cord[u] + oR * .075 * ribA * this.ribm[u] + oK * .2 * kn * this.knob[u]
        const rad = a * tp * disp
        const cc = rad * this.cph[u], ee = S * rad * this.sph[u]
        let r = s * (rc + cc * ck - ee * sk); if (r < 0) r = 0
        const y = -s * (T * rc + cc * sk + ee * ck)
        const X = r * ca, Z = r * sa
        vx[j] = X; vx[j + 1] = y; vx[j + 2] = Z; j += 3
        bur[vi++] = buried(r, y, ang)
        if (r > rmax) rmax = r
        if (X < xmin) xmin = X; if (X > xmax) xmax = X
        if (Z < zmin) zmin = Z; if (Z > zmax) zmax = Z
        if (y < ymin) ymin = y; if (y > ymax) ymax = y
      }
    }
    const xc = (xmin + xmax) / 2, yc = (ymin + ymax) / 2, zc = (zmin + zmax) / 2
    let r2 = 0
    for (let i = 0; i < j; i += 3) { const dd = (vx[i] - xc) ** 2 + (vx[i + 1] - yc) ** 2 + (vx[i + 2] - zc) ** 2; if (dd > r2) r2 = dd }
    const rad = Math.sqrt(r2)
    /* quads with normals + centres + pigment */
    const qi = [], qn = [], qc = [], qa = []
    const pat = P.pat, anyPat = pat[0] + pat[1] + pat[2] + pat[3] > .004
    const dph = TAU / nu
    for (let i = 0; i < nR - 1; i++) {
      const angM = (rAng[i] + rAng[i + 1]) * .5, sM = Math.exp(lnW * angM / TAU)
      const ccx = sM * rc * Math.cos(angM), ccy = -sM * T * rc, ccz = sM * rc * Math.sin(angM)
      const th = N * TAU + angM, age = angM / angStart
      for (let u = 0; u < nu; u++) {
        const u1 = u + 1 === nu ? 0 : u + 1
        const A = i * nu + u, Bq = i * nu + u1, Cq = (i + 1) * nu + u1, Dq = (i + 1) * nu + u
        if (bur[A] && bur[Bq] && bur[Cq] && bur[Dq]) continue
        /* normal + centre */
        const a3 = A * 3, b3 = Bq * 3, c3 = Cq * 3, d3 = Dq * 3
        const d1x = vx[c3] - vx[a3], d1y = vx[c3 + 1] - vx[a3 + 1], d1z = vx[c3 + 2] - vx[a3 + 2]
        const d2x = vx[d3] - vx[b3], d2y = vx[d3 + 1] - vx[b3 + 1], d2z = vx[d3 + 2] - vx[b3 + 2]
        let nx = d1y * d2z - d1z * d2y, ny = d1z * d2x - d1x * d2z, nz = d1x * d2y - d1y * d2x
        let len = Math.sqrt(nx * nx + ny * ny + nz * nz); if (len < 1e-14) continue
        const cx = (vx[a3] + vx[b3] + vx[c3] + vx[d3]) * .25, cy = (vx[a3 + 1] + vx[b3 + 1] + vx[c3 + 1] + vx[d3 + 1]) * .25, cz = (vx[a3 + 2] + vx[b3 + 2] + vx[c3 + 2] + vx[d3 + 2]) * .25
        if (nx * (cx - ccx) + ny * (cy - ccy) + nz * (cz - ccz) < 0) len = -len
        qi.push(A, Bq, Cq, Dq)
        qn.push(nx / len, ny / len, nz / len)
        qc.push(cx, cy, cz)
        if (anyPat) {
          const dth = (rAng[i + 1] - rAng[i]) * .25
          let c0 = 0, c1 = 0, c2 = 0
          shellColour(this._c, th - dth, (u + .25) * dph, i, age, -angM, pat, oG); c0 += this._c[0]; c1 += this._c[1]; c2 += this._c[2]
          shellColour(this._c, th + dth, (u + .25) * dph, i, age, -angM, pat, oG); c0 += this._c[0]; c1 += this._c[1]; c2 += this._c[2]
          shellColour(this._c, th - dth, (u + .75) * dph, i, age, -angM, pat, oG); c0 += this._c[0]; c1 += this._c[1]; c2 += this._c[2]
          shellColour(this._c, th + dth, (u + .75) * dph, i, age, -angM, pat, oG); c0 += this._c[0]; c1 += this._c[1]; c2 += this._c[2]
          qa.push(c0 * .25, c1 * .25, c2 * .25)
        } else {
          shellColour(this._c, th, (u + .5) * dph, i, age, -angM, pat, oG)
          qa.push(this._c[0], this._c[1], this._c[2])
        }
      }
    }
    this.mesh = { vx, bur, qi: new Uint32Array(qi), qn: new Float32Array(qn), qc: new Float32Array(qc), qa: new Float32Array(qa), nV: nR * nu, nQ: qi.length / 4, nR, rAng: Float32Array.from(rAng), xc, yc, zc, rad }
    return this.mesh
  }
  /* ease the params toward Tg, rebuild, ease the camera. */
  step(dt) {
    let moved = false
    if (this.Tg) {
      this.morphT += dt
      const k = 1 - Math.exp(-dt * 4)
      const P = this.P, T = this.Tg
      for (const key of ['lw', 'D', 'T', 'S', 'N', 'K']) P[key] += (T[key] - P[key]) * k
      for (let i = 0; i < 4; i++) { P.orn[i] += (T.orn[i] - P.orn[i]) * k; P.pat[i] += (T.pat[i] - P.pat[i]) * k }
      let done = true
      for (const key of ['lw', 'D', 'T', 'S', 'N', 'K']) if (Math.abs(P[key] - T[key]) > .001) done = false
      if (done) { this.P = JSON.parse(JSON.stringify(this.Tg)); this.Tg = null }
      this.build(); moved = true
    }
    this.yaw += (this.yawT - this.yaw) * (1 - Math.exp(-dt * 3))
    this.pitch += (this.pitchT - this.pitch) * (1 - Math.exp(-dt * 3))
    return moved
  }
}
