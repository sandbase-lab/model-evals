/* spider-cursor runtime: a procedural spider that walks after the pointer over a hero section and
 * spins silk between the things it passes. Drawn on a 2D canvas: eight two-segment legs solved with
 * inverse kinematics, feet that stay planted and step in two alternating groups, a striped body that
 * turns to face where it walks, and silk strands that sag and sway. It lowers itself on a thread when
 * the page opens, follows the pointer while it moves and wanders between the page's anchors when it
 * rests. A click (or tap) fixes the current strand. No dependencies, no media files.
 * window.SpiderCursor.mount(el, options) returns { inspect, probe, destroy, state }. */
(function () {
  'use strict'
  var SKINS = {
    tiger: { body: '#5a3a22', mark: '#e9d2a8', band: '#d9b98c', leg: '#3b2516', eye: '#120a05', sheen: 'rgba(255,236,200,.35)' },
    widow: { body: '#141216', mark: '#d8263b', band: '#3a3540', leg: '#0e0c10', eye: '#000000', sheen: 'rgba(255,255,255,.28)' },
    garden: { body: '#c69a2c', mark: '#2e2a1c', band: '#f2df8a', leg: '#5b4a1c', eye: '#1a1408', sheen: 'rgba(255,250,210,.4)' },
  }
  // Two-segment inverse kinematics: the knee for a hip, a foot and segment lengths a, b, bent to side s.
  function knee(hx, hy, fx, fy, a, b, s) {
    var dx = fx - hx, dy = fy - hy, d = Math.max(1e-3, Math.min(a + b - 1e-3, Math.hypot(dx, dy)))
    var c = (a * a + d * d - b * b) / (2 * a * d), ang = Math.atan2(dy, dx) + s * Math.acos(Math.max(-1, Math.min(1, c)))
    return [hx + Math.cos(ang) * a, hy + Math.sin(ang) * a]
  }
  function mount(root, opts) {
    var o = { skin: 'tiger', size: 1.35, speed: 280, keep: 46, idleMs: 2600, strand: 240, maxStrands: 22, silk: 'rgba(255,255,255,.75)' }
    for (var k in opts || {}) if (opts[k] != null) o[k] = opts[k]
    var skin = SKINS[o.skin] || SKINS.tiger
    var canvas = root.querySelector('[data-sc-canvas]'), ctx = canvas.getContext('2d')
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    var S = o.size, W = 0, H = 0, dpr = 1
    // Legs in the body frame (x forward, y to the right): hip, rest foot, femur and tibia length.
    var LEGS = []
    var hipX = [9, 4, -1, -6], restX = [72, 30, -20, -64], restY = [54, 72, 72, 56]
    for (var side = -1; side <= 1; side += 2) for (var i = 0; i < 4; i++) LEGS.push({ side: side, i: i, hip: [hipX[i] * S, side * 7 * S], rest: [restX[i] * S, side * restY[i] * S], a: 46 * S, b: 54 * S, group: (i + (side > 0 ? 1 : 0)) % 2, foot: null, from: null, to: null, t: 1 })
    var state = { ready: false, mode: 'drop', x: 0, y: 0, angle: Math.PI / 2, vx: 0, vy: 0, steps: 0, attaches: 0, lastInput: 0, target: null }
    var strands = [], drag = null, anchors = [], wanderAt = 0, dropY = 0, t0 = performance.now(), last = t0, time = 0
    function resize() {
      var r = root.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      anchors = Array.prototype.map.call(root.querySelectorAll('[data-sc-anchor]'), function (el) {
        var b = el.getBoundingClientRect()
        return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height }
      })
    }
    function toWorld(p) { var c = Math.cos(state.angle), s = Math.sin(state.angle); return [state.x + p[0] * c - p[1] * s, state.y + p[0] * s + p[1] * c] }
    function placeFeet() { LEGS.forEach(function (l) { l.foot = toWorld(l.rest); l.t = 1 }) }
    // Where silk can attach near a point: the nearest corner or edge point of an anchor within reach.
    function anchorNear(x, y, reach) {
      var best = null, bd = reach
      anchors.forEach(function (a) {
        var px = Math.max(a.x, Math.min(a.x + a.w, x)), py = Math.max(a.y, Math.min(a.y + a.h, y)), d = Math.hypot(px - x, py - y)
        if (d < bd) { bd = d; best = [px, py] }
      })
      return best
    }
    function spinneret() { return toWorld([-62 * S, 0]) }
    function attach() {
      var p = spinneret()
      if (drag && Math.hypot(p[0] - drag[0], p[1] - drag[1]) > 24) {
        strands.push({ a: drag, b: p, born: time, sag: 0.04 + Math.random() * 0.06 })
        if (strands.length > o.maxStrands) strands.shift()
        state.attaches++
      }
      drag = p
    }
    resize()
    state.x = W * 0.62; state.y = -60; dropY = Math.min(H * 0.42, 320)
    drag = [state.x, 0]
    if (reduce) { state.y = dropY; state.mode = 'rest' }
    placeFeet()
    function setTarget(x, y) { state.target = [x, y]; state.lastInput = performance.now(); if (state.mode !== 'drop') state.mode = 'follow' }
    function local(e) { var r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r] }
    function onMove(e) { if (reduce) return; var p = local(e); if (p[0] < 0 || p[1] < 0 || p[0] > p[2].width || p[1] > p[2].height) return; if (e.pointerType === 'touch' && !(e.buttons & 1) && e.type === 'pointermove') return; setTarget(p[0], p[1]) }
    function onDown(e) { if (reduce) return; var p = local(e); if (p[0] < 0 || p[1] < 0 || p[0] > p[2].width || p[1] > p[2].height) return; setTarget(p[0], p[1]); if (state.mode !== 'drop') attach() }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('resize', resize)
    function stepLegs(dt) {
      var moving = Math.hypot(state.vx, state.vy), lead = Math.min(0.18, 14 / Math.max(1, moving))
      LEGS.forEach(function (l) {
        if (l.t < 1) {
          l.t = Math.min(1, l.t + dt / 0.085)
          var e = l.t * l.t * (3 - 2 * l.t)
          l.foot = [l.from[0] + (l.to[0] - l.from[0]) * e, l.from[1] + (l.to[1] - l.from[1]) * e]
          l.lift = Math.sin(Math.PI * l.t)
        } else l.lift = 0
      })
      var stepping = [0, 0]
      LEGS.forEach(function (l) { if (l.t < 1) stepping[l.group]++ })
      LEGS.forEach(function (l) {
        if (l.t < 1) return
        var want = toWorld(l.rest), hip = toWorld(l.hip)
        want = [want[0] + state.vx * lead, want[1] + state.vy * lead]
        var off = Math.hypot(want[0] - l.foot[0], want[1] - l.foot[1])
        // A foot about to over-stretch steps at once; otherwise the two groups take turns.
        var strained = Math.hypot(l.foot[0] - hip[0], l.foot[1] - hip[1]) > (l.a + l.b) * 0.94
        if ((off > 26 * S && !stepping[1 - l.group]) || strained) { l.from = l.foot; l.to = want; l.t = 0; stepping[l.group]++; state.steps++ }
      })
    }
    function update(dt) {
      time += dt
      var now = performance.now()
      if (state.mode === 'drop') {
        state.y += (dropY - state.y) * (1 - Math.exp(-dt / 0.35))
        if (dropY - state.y < 4) { state.y = dropY; state.mode = state.target ? 'follow' : 'wander'; drag = [state.x, 0]; attach() }
        placeFeet(); return
      }
      if (state.mode === 'rest') return
      if (state.mode === 'follow' && now - state.lastInput > o.idleMs) state.mode = 'wander'
      if (state.mode === 'wander' && (!state.target || now > wanderAt)) {
        var a = anchors.length ? anchors[Math.floor(Math.random() * anchors.length)] : null
        state.target = a ? [a.x + a.w * Math.random(), a.y + a.h * (Math.random() < 0.5 ? 0 : 1)] : [W * (0.2 + 0.6 * Math.random()), H * (0.25 + 0.5 * Math.random())]
        wanderAt = now + 2600 + Math.random() * 2400
      }
      var tx = state.target[0] - state.x, ty = state.target[1] - state.y, d = Math.hypot(tx, ty)
      var keep = state.mode === 'follow' ? o.keep * S : 8
      var sp = state.mode === 'follow' ? o.speed : o.speed * 0.45
      var want = d > keep ? Math.min(sp, (d - keep) * 4) : 0
      var dvx = (tx / (d || 1)) * want - state.vx, dvy = (ty / (d || 1)) * want - state.vy, acc = 1 - Math.exp(-dt / 0.16)
      state.vx += dvx * acc; state.vy += dvy * acc
      state.x = Math.max(-40, Math.min(W + 40, state.x + state.vx * dt)); state.y = Math.max(-40, Math.min(H + 40, state.y + state.vy * dt))
      var v = Math.hypot(state.vx, state.vy)
      if (v > 12 || d > keep + 4) {
        var face = v > 12 ? Math.atan2(state.vy, state.vx) : Math.atan2(ty, tx)
        var da = Math.atan2(Math.sin(face - state.angle), Math.cos(face - state.angle))
        state.angle += da * (1 - Math.exp(-dt / 0.12))
      }
      stepLegs(dt)
      var sp2 = spinneret()
      if (drag && Math.hypot(sp2[0] - drag[0], sp2[1] - drag[1]) > o.strand) attach()
      else if (drag && Math.hypot(sp2[0] - drag[0], sp2[1] - drag[1]) > 90) { var an = anchorNear(sp2[0], sp2[1], 18); if (an) attach() }
    }
    function curve(a, b, sag, sway) {
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1])
      ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx + sway, my + len * sag + Math.abs(sway) * 0.4, b[0], b[1])
    }
    function drawSilk() {
      ctx.lineCap = 'round'
      strands.forEach(function (s, i) {
        var age = time - s.born, alpha = Math.min(1, age / 0.3) * (i < strands.length - o.maxStrands + 4 ? 0.45 : 1)
        ctx.globalAlpha = alpha; ctx.strokeStyle = o.silk; ctx.lineWidth = 1.1
        ctx.beginPath(); curve(s.a, s.b, s.sag, Math.sin(time * 1.3 + i) * 3); ctx.stroke()
        ctx.fillStyle = o.silk
        ctx.beginPath(); ctx.arc(s.a[0], s.a[1], 1.6, 0, 7); ctx.arc(s.b[0], s.b[1], 1.6, 0, 7); ctx.fill()
      })
      ctx.globalAlpha = 1
      if (drag) { var p = spinneret(); ctx.strokeStyle = o.silk; ctx.lineWidth = 1; ctx.beginPath(); curve(drag, p, state.mode === 'drop' ? 0 : 0.02, 0); ctx.stroke() }
    }
    function leg(l, shadow) {
      var hip = toWorld(l.hip), f = l.foot, kn = knee(hip[0], hip[1], f[0], f[1], l.a, l.b, l.side)
      var lift = (l.lift || 0) * 8 * S
      if (shadow) { ctx.beginPath(); ctx.moveTo(hip[0] + 6, hip[1] + 10); ctx.lineTo(kn[0] + 10, kn[1] + 16); ctx.lineTo(f[0] + 4 + lift, f[1] + 6 + lift); ctx.stroke(); return }
      var kx = kn[0], ky = kn[1] - lift * 0.6
      ctx.strokeStyle = skin.leg; ctx.lineWidth = 5.6 * S
      ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(kx, ky); ctx.stroke()
      ctx.lineWidth = 3.8 * S
      ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(f[0], f[1] - lift); ctx.stroke()
      // Banded joints.
      ctx.strokeStyle = skin.band; ctx.lineWidth = 5 * S
      var seg = function (ax, ay, bx, by, t0, t1) { ctx.beginPath(); ctx.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0); ctx.lineTo(ax + (bx - ax) * t1, ay + (by - ay) * t1); ctx.stroke() }
      seg(hip[0], hip[1], kx, ky, 0.5, 0.58); seg(hip[0], hip[1], kx, ky, 0.9, 1)
      ctx.lineWidth = 3.4 * S; seg(kx, ky, f[0], f[1] - lift, 0.42, 0.5); seg(kx, ky, f[0], f[1] - lift, 0.8, 0.86)
    }
    function body() {
      ctx.save(); ctx.translate(state.x, state.y); ctx.rotate(state.angle); ctx.scale(S * 1.2, S * 1.2)
      // Abdomen with chevrons, then the cephalothorax, the eyes and the fangs.
      var g = ctx.createRadialGradient(-26, -8, 4, -24, 0, 30)
      g.addColorStop(0, skin.mark); g.addColorStop(0.18, skin.body); g.addColorStop(1, skin.leg)
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-26, 0, 26, 19, 0, 0, 7); ctx.fill()
      ctx.strokeStyle = skin.mark; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'
      for (var c = 0; c < 4; c++) { var x = -10 - c * 9, w = 12 - c * 1.6; ctx.beginPath(); ctx.moveTo(x - 4, -w); ctx.lineTo(x + 2, 0); ctx.lineTo(x - 4, w); ctx.stroke() }
      ctx.fillStyle = skin.mark; ctx.beginPath(); ctx.ellipse(-24, 0, 3.4, 9, 0, 0, 7); ctx.fill()
      var h = ctx.createRadialGradient(6, -4, 2, 6, 0, 16)
      h.addColorStop(0, skin.band); h.addColorStop(0.35, skin.body); h.addColorStop(1, skin.leg)
      ctx.fillStyle = h; ctx.beginPath(); ctx.ellipse(6, 0, 15, 12, 0, 0, 7); ctx.fill()
      ctx.fillStyle = skin.eye
      ;[[17, -4, 2.2], [17, 4, 2.2], [14, -7, 1.5], [14, 7, 1.5], [19, -1.4, 1.4], [19, 1.4, 1.4]].forEach(function (e) { ctx.beginPath(); ctx.arc(e[0], e[1], e[2], 0, 7); ctx.fill() })
      ctx.fillStyle = skin.sheen; ctx.beginPath(); ctx.ellipse(-30, -8, 10, 4, -0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(4, -5, 6, 2.4, -0.2, 0, 7); ctx.fill()
      ctx.fillStyle = skin.leg; ctx.beginPath(); ctx.ellipse(22, -3, 4, 2.2, 0.3, 0, 7); ctx.ellipse(22, 3, 4, 2.2, -0.3, 0, 7); ctx.fill()
      ctx.restore()
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
      drawSilk()
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 3 * S
      LEGS.forEach(function (l) { leg(l, true) })
      var sh = ctx.createRadialGradient(state.x + 8, state.y + 16, 4, state.x + 8, state.y + 16, 50 * S)
      sh.addColorStop(0, 'rgba(0,0,0,.28)'); sh.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(state.x + 8, state.y + 16, 50 * S, 0, 7); ctx.fill()
      LEGS.forEach(function (l) { leg(l, false) })
      body()
    }
    var raf = 0, visible = true
    var io = window.IntersectionObserver ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting }) : null
    io && io.observe(root)
    function frame(now) {
      raf = requestAnimationFrame(frame)
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
      if (!visible) return
      update(dt); draw()
    }
    draw()
    raf = requestAnimationFrame(frame)
    state.ready = true
    root.classList.add('sc-live')
    function inspect() {
      var planted = LEGS.filter(function (l) { return l.t >= 1 }).length
      var d = state.target ? Math.hypot(state.target[0] - state.x, state.target[1] - state.y) : null
      return { ready: state.ready, mode: state.mode, x: +state.x.toFixed(1), y: +state.y.toFixed(1), angle: +state.angle.toFixed(3), speed: +Math.hypot(state.vx, state.vy).toFixed(1), dist: d == null ? null : +d.toFixed(1), steps: state.steps, planted: planted, legs: LEGS.length, strands: strands.length, attaches: state.attaches, anchors: anchors.length }
    }
    // Share of canvas pixels the spider and its silk cover (sampled), for checks.
    function probe() { var px = ctx.getImageData(0, 0, canvas.width, canvas.height).data, n = 0, k = 0; for (var i = 3; i < px.length; i += 4 * 97) { k++; if (px[i] > 20) n++ } return +(n / k).toFixed(4) }
    function destroy() {
      cancelAnimationFrame(raf); io && io.disconnect()
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown); window.removeEventListener('resize', resize)
    }
    return { inspect: inspect, probe: probe, destroy: destroy, state: state }
  }
  function auto() {
    var els = document.querySelectorAll('[data-spider-cursor]')
    for (var i = 0; i < els.length; i++) {
      if (els[i].__sc) continue
      var s = els[i].querySelector('script[type="application/json"]')
      els[i].__sc = mount(els[i], s ? JSON.parse(s.textContent) : {})
    }
  }
  window.SpiderCursor = { mount: mount, skins: Object.keys(SKINS), knee: knee }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto)
  else auto()
})()
