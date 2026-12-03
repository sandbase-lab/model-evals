/*! ui-finishes 0.1.0 | MIT
 * Only needed for .uf-roll: wraps the label in two stacked copies so it can roll on hover.
 * The second copy is aria-hidden; without this script the button shows its plain label.
 */
(() => {
  'use strict'
  const wire = () => {
    for (const el of document.querySelectorAll('.uf-roll:not([data-uf-ready])')) {
      const label = el.querySelector('.uf-roll-label') || [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
      if (!label) continue
      const text = label.textContent.trim()
      const box = document.createElement('span'); box.className = 'uf-roll-text'
      const a = document.createElement('span'); a.textContent = text
      const b = document.createElement('span'); b.textContent = text; b.setAttribute('aria-hidden', 'true')
      box.append(a, b)
      label.replaceWith(box)
      el.dataset.ufReady = '1'
    }
  }
  window.uiFinishes = { refresh: wire }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire)
  else wire()
})()
