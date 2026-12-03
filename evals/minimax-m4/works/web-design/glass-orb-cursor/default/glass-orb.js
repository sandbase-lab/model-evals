/* glass-orb-cursor runtime: a wobbling soap-glass orb that follows the pointer over a hero, drawn in
 * one WebGL fragment shader. The orb is a soft-edged blob whose outline wobbles with noise; inside it
 * the scene behind (a lit floor with ripple rings and a soft horizon) is refracted through a curved
 * surface, and a thin-film colour band runs round the rim like a soap bubble. It lags behind the
 * pointer on a spring, stretches with speed, swells while the button is held and leaves rings on the
 * floor when it moves fast or is clicked. Page text and cards sit above the canvas. No dependencies.
 * window.GlassOrb.mount(el, options) returns { inspect, probe, destroy, state }. */
(function () {
  'use strict'
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
  var FS = [
    'precision highp float;',
    'uniform vec2 uRes;uniform vec2 uC;uniform vec2 uV;uniform float uR,uT,uFilm,uRefract,uDark;',
    'uniform vec3 uTop,uBot,uRing;uniform vec4 uRip[6];',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    // The scene behind the orb: a vertical gradient, a floor below the horizon with rings round the orb
    // and the click ripples, and the orb's soft shadow.
    'vec3 scene(vec2 q){',
    ' vec2 uv=q/uRes;float hz=.56;vec3 col=mix(uBot,uTop,smoothstep(0.,1.,uv.y));',
    ' if(uv.y<hz){float depth=(hz-uv.y)/hz;vec2 fc=vec2(uC.x,uRes.y*mix(hz,0.,.62));',
    '  vec2 d=(q-fc)*vec2(1.,1./max(.18,depth*1.6));float r=length(d)/uRes.y;',
    '  float rings=.5+.5*sin(r*70.-uT*1.2);col=mix(col,uRing,(.05+.06*depth)*rings*smoothstep(.9,.05,r));',
    '  for(int i=0;i<6;i++){vec4 rp=uRip[i];if(rp.w<=0.)continue;float rr=length((q-rp.xy)*vec2(1.,2.6))/uRes.y;',
    '   float age=uT-rp.z;float wave=exp(-pow((rr-age*.32)*28.,2.))*exp(-age*1.4)*rp.w;col=mix(col,uRing,.35*wave);}',
    '  float sh=length((q-vec2(uC.x,fc.y))*vec2(1.,3.2))/max(1.,uR*1.4);col*=1.-.32*smoothstep(1.,.0,sh)*smoothstep(0.,.4,depth);',
    '  col+=vec3(.025)*smoothstep(.0,.5,depth)*step(.985,fract(uv.x*28.+(q.x-uRes.x*.5)/uRes.y*depth*6.));}',
    ' col+=.035*vec3(1.)*exp(-pow((uv.y-hz)*30.,2.));return col;}',
    'void main(){',
    ' vec2 q=gl_FragCoord.xy;vec3 bg=scene(q);',
    ' vec2 d=q-uC;float sp=length(uV);vec2 dir=sp>1.?uV/sp:vec2(1.,0.);',
    // Stretch along the motion, then wobble the outline with time-varying noise.
    ' float st=1.+min(.2,sp*.0004);vec2 a=vec2(dot(d,dir)/st,dot(d,vec2(-dir.y,dir.x))*st);',
    ' vec2 cs=a/max(1.,length(a));float wob=(n(cs*1.7+vec2(uT*.45,uT*.31))-.5)*.2+(n(cs*3.3+vec2(4.-uT*.6,uT*.5))-.5)*.08;',
    ' float R=uR*(1.+wob);float rl=length(a)/R;',
    ' if(rl>1.04){gl_FragColor=vec4(bg,1.);return;}',
    ' float z=sqrt(max(0.,1.-rl*rl));vec3 N=normalize(vec3(a/R,z+.0001));',
    ' float fr=pow(1.-z,1.5);',
    ' vec3 refr=scene(q-N.xy*uR*uRefract*(1.-z*.5));',
    ' float film=fr*3.+N.x*.6+N.y*.4+uT*.15;vec3 irid=mix(vec3(1.),.5+.5*cos(6.2832*(film*uFilm+vec3(0.,.33,.67))),.75);',
    ' vec3 col=mix(refr*(1.03+uDark*.1),irid*mix(refr,vec3(1.),.55+.25*(1.-uDark)),clamp(fr*1.1,0.,.8));',
    ' vec3 L=normalize(vec3(-.5,.6,.65));float spec=pow(max(0.,dot(reflect(-L,N),vec3(0,0,1))),40.);',
    ' col+=spec*.9+vec3(1.)*pow(fr,6.)*.25;',
    ' float edge=smoothstep(1.04,.99,rl);gl_FragColor=vec4(mix(bg,col,edge),1.);}',
  ].join('\n')
  function hex(c) { var v = parseInt(c.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255] }
  function mount(root, opts) {
    var o = { top: '#eef0f2', bottom: '#cfd3d8', ring: '#9aa2ab', radius: 0.17, film: 0.9, refract: 0.32, dark: false, lag: 0.18, swell: 1.45 }
    for (var k in opts || {}) if (opts[k] != null) o[k] = opts[k]
    var canvas = root.querySelector('[data-go-canvas]')
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    var state = { ready: false, mode: 'webgl', x: 0, y: 0, vx: 0, vy: 0, r: 0, press: 0, ripples: 0, follows: 0, lastInput: 0, error: null }
    var gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true })
    var W = 0, H = 0, dpr = 1, tx = 0, ty = 0, down = false, rip = [], t0 = performance.now(), last = t0, time = 0, lastRip = -9
    function resize() {
      var r = root.getBoundingClientRect(); dpr = Math.min(1.5, window.devicePixelRatio || 1); W = r.width; H = r.height
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height)
    }
    var prog = null, U = {}
    if (gl) {
      var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
      try {
        prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
        gl.useProgram(prog)
        var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        ;['uRes', 'uC', 'uV', 'uR', 'uT', 'uFilm', 'uRefract', 'uDark', 'uTop', 'uBot', 'uRing', 'uRip'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n) })
      } catch (e) { state.error = String(e.message || e).slice(0, 200); gl = null }
    }
    if (!gl) { state.mode = 'static'; root.classList.add('go-static') }
    resize()
    state.x = tx = W * 0.5; state.y = ty = H * 0.48
    function local(e) { var r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r] }
    function inside(p) { return p[0] >= 0 && p[1] >= 0 && p[0] <= p[2].width && p[1] <= p[2].height }
    function onMove(e) { var p = local(e); if (!inside(p)) return; if (e.pointerType === 'touch' && !down) return; tx = p[0]; ty = p[1]; state.lastInput = performance.now(); state.follows++ }
    function ripple(x, y, s) { rip.push([x, y, time, s]); if (rip.length > 6) rip.shift(); state.ripples++ }
    function onDown(e) { var p = local(e); if (!inside(p)) return; down = true; tx = p[0]; ty = p[1]; state.lastInput = performance.now(); ripple(p[0], p[1], 1) }
    function onUp() { down = false }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    window.addEventListener('resize', resize)
    var dom = root.querySelector('[data-go-fallback]')
    function update(dt) {
      time += dt
      var idle = performance.now() - state.lastInput > 3500
      if (idle && !reduce) { tx = W * (0.5 + 0.16 * Math.sin(time * 0.35)); ty = H * (0.46 + 0.08 * Math.sin(time * 0.53)) }
      if (reduce) { tx = W * 0.5; ty = H * 0.48 }
      // A damped spring toward the target: lag, overshoot and a velocity that stretches the orb.
      var k = 1 / (o.lag * o.lag), c = 2 / o.lag
      state.vx += ((tx - state.x) * k - state.vx * c) * dt; state.vy += ((ty - state.y) * k - state.vy * c) * dt
      state.x += state.vx * dt; state.y += state.vy * dt
      state.press += ((down ? 1 : 0) - state.press) * (1 - Math.exp(-dt / 0.18))
      var base = Math.min(W, H) * o.radius * (W < 700 ? 1.25 : 1)
      state.r = base * (1 + (o.swell - 1) * state.press)
      var sp = Math.hypot(state.vx, state.vy)
      if (sp > 1400 && time - lastRip > 0.35) { ripple(state.x, state.y, Math.min(1, sp / 3000)); lastRip = time }
    }
    function draw() {
      if (!gl) { if (dom) { dom.style.transform = 'translate(' + (state.x - state.r) + 'px,' + (state.y - state.r) + 'px)'; dom.style.width = dom.style.height = 2 * state.r + 'px' } return }
      var top = hex(o.top), bot = hex(o.bottom), ring = hex(o.ring)
      gl.uniform2f(U.uRes, canvas.width, canvas.height)
      gl.uniform2f(U.uC, state.x * dpr, (H - state.y) * dpr); gl.uniform2f(U.uV, state.vx, -state.vy)
      gl.uniform1f(U.uR, state.r * dpr); gl.uniform1f(U.uT, reduce ? 0 : time); gl.uniform1f(U.uFilm, o.film); gl.uniform1f(U.uRefract, o.refract); gl.uniform1f(U.uDark, o.dark ? 1 : 0)
      gl.uniform3fv(U.uTop, top); gl.uniform3fv(U.uBot, bot); gl.uniform3fv(U.uRing, ring)
      var arr = new Float32Array(24)
      rip.forEach(function (r, i) { arr.set([r[0] * dpr, (H - r[1]) * dpr * 1, r[2], r[3]], i * 4) })
      // Ripples spread on the floor below the orb, not at the pointer height.
      for (var i = 0; i < rip.length; i++) arr[i * 4 + 1] = canvas.height * 0.56 * 0.38
      gl.uniform4fv(U.uRip, arr)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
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
    update(0); draw()
    raf = requestAnimationFrame(frame)
    state.ready = true
    root.classList.add('go-live')
    function inspect() { return { ready: state.ready, mode: state.mode, x: +state.x.toFixed(1), y: +state.y.toFixed(1), target: [Math.round(tx), Math.round(ty)], r: +state.r.toFixed(1), speed: +Math.hypot(state.vx, state.vy).toFixed(1), press: +state.press.toFixed(3), ripples: state.ripples, follows: state.follows, error: state.error } }
    // A 32 x 18 grid of brightness and colourfulness (max - min channel) of the drawn frame.
    function probe() {
      if (!gl) return null
      var w = canvas.width, h = canvas.height, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
      var out = []
      for (var gy = 0; gy < 18; gy++) for (var gx = 0; gx < 32; gx++) {
        var x = Math.floor((gx + 0.5) / 32 * w), y = h - 1 - Math.floor((gy + 0.5) / 18 * h), i = (y * w + x) * 4
        out.push([px[i], px[i + 1], px[i + 2]])
      }
      return out
    }
    function destroy() {
      cancelAnimationFrame(raf); io && io.disconnect()
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('resize', resize)
    }
    return { inspect: inspect, probe: probe, destroy: destroy, state: state }
  }
  function auto() {
    var els = document.querySelectorAll('[data-glass-orb]')
    for (var i = 0; i < els.length; i++) {
      if (els[i].__go) continue
      var s = els[i].querySelector('script[type="application/json"]')
      els[i].__go = mount(els[i], s ? JSON.parse(s.textContent) : {})
    }
  }
  window.GlassOrb = { mount: mount }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto)
  else auto()
})()
