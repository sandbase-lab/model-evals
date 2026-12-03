/* Landing kit runtime (lk-): reveals sections as they scroll in, moves the page glow to each section's
 * colours, counts numbers up, draws chart lines, and drives the floating section pill (it appears after
 * the hero, names the current section and opens a list to jump to any of them). Same file in every
 * Skill that uses the kit. window.LandingKit.mount(el) returns { inspect, destroy }. */
(function () {
  'use strict'
  function mount(root) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    var secs = Array.prototype.slice.call(root.querySelectorAll('[data-lk-sec]'))
    var reveals = Array.prototype.slice.call(root.querySelectorAll('[data-lk-reveal]'))
    var pill = root.querySelector('[data-lk-pill]'), pillLabel = pill && pill.querySelector('[data-lk-pill-label]')
    var labelled = secs.filter(function (s) { return s.hasAttribute('data-lk-label') })
    var state = { revealed: 0, label: '', glow: '', counted: 0, pill: false }
    root.classList.add('lk-js')
    function count(el) {
      var raw = el.getAttribute('data-lk-count'), m = /^([^0-9-]*)(-?[\d,]*\.?\d+)(.*)$/.exec(raw)
      if (!m || reduce) return
      var target = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, comma = m[2].indexOf(',') >= 0, t0 = performance.now()
      var fmt = function (v) { var s = v.toFixed(dec); return comma ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s }
      ;(function step(now) {
        var k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3)
        el.textContent = m[1] + fmt(target * e) + m[3]
        if (k < 1) requestAnimationFrame(step); else el.textContent = raw
      })(t0)
      state.counted++
    }
    function show(el) {
      if (el.classList.contains('is-in')) return
      el.classList.add('is-in'); state.revealed++
      Array.prototype.forEach.call(el.querySelectorAll('[data-lk-count]'), count)
    }
    var io = window.IntersectionObserver ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }) : null
    reveals.forEach(function (el) { if (io && !reduce) io.observe(el); else show(el) })
    // Current section: the last one whose top has passed 45% of the viewport.
    function onScroll() {
      var vh = window.innerHeight, cur = null, glow = null
      for (var i = 0; i < secs.length; i++) {
        var r = secs[i].getBoundingClientRect()
        if (r.top <= vh * 0.45) { if (secs[i].hasAttribute('data-lk-label')) cur = secs[i]; if (secs[i].hasAttribute('data-lk-glow')) glow = secs[i] }
      }
      var top = root.getBoundingClientRect().top
      var on = top <= vh * 0.6 && root.getBoundingClientRect().bottom > vh * 0.3
      if (pill && on !== state.pill) { state.pill = on; pill.classList.toggle('is-on', on); if (!on) pill.classList.remove('is-open') }
      var label = cur ? cur.getAttribute('data-lk-label') : (labelled[0] ? labelled[0].getAttribute('data-lk-label') : '')
      if (label !== state.label) {
        state.label = label
        if (pillLabel) pillLabel.textContent = label
        if (pill) Array.prototype.forEach.call(pill.querySelectorAll('ol button'), function (b) { b.classList.toggle('is-on', b.textContent === label) })
      }
      var g = glow ? glow.getAttribute('data-lk-glow') : ''
      if (g && g !== state.glow) { state.glow = g; var c = g.split(','); root.style.setProperty('--lk-g1', c[0]); root.style.setProperty('--lk-g2', c[1]) }
    }
    var ticking = false
    function onScrollRaf() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; onScroll() }) }
    window.addEventListener('scroll', onScrollRaf, { passive: true })
    window.addEventListener('resize', onScrollRaf)
    if (pill) {
      pill.querySelector('.lk-pill-btn').addEventListener('click', function () {
        var open = !pill.classList.contains('is-open'); pill.classList.toggle('is-open', open)
        this.setAttribute('aria-expanded', String(open))
      })
      Array.prototype.forEach.call(pill.querySelectorAll('ol button'), function (b, i) {
        b.addEventListener('click', function () {
          pill.classList.remove('is-open')
          var t = labelled[i]; if (t) window.scrollTo({ top: window.scrollY + t.getBoundingClientRect().top, behavior: reduce ? 'auto' : 'smooth' })
        })
      })
    }
    onScroll()
    function inspect() { return { sections: secs.length, reveals: reveals.length, revealed: state.revealed, counted: state.counted, label: state.label, glow: state.glow, pill: state.pill, labels: labelled.map(function (s) { return s.getAttribute('data-lk-label') }) } }
    function destroy() { io && io.disconnect(); window.removeEventListener('scroll', onScrollRaf); window.removeEventListener('resize', onScrollRaf) }
    return { inspect: inspect, destroy: destroy, state: state }
  }
  function auto() {
    var els = document.querySelectorAll('[data-lk]')
    for (var i = 0; i < els.length; i++) if (!els[i].__lk) els[i].__lk = mount(els[i])
  }
  window.LandingKit = { mount: mount }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto)
  else auto()
})()
