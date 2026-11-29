'use client'
import { useEffect, useRef } from 'react'
import { Icon, Bar } from './ui'
import { hueOf, splitSection } from '../lib/gamification'

// Les modules en cartes disposées en cercle, qui tournent lentement en 3D.
// On peut la faire tourner à la main (glisser), avec les flèches, ou cliquer une carte pour l'amener devant.
export default function Orbit({ sections, doneChapters, selected, onSelect }) {
  const stage = useRef(null), cards = useRef([])
  const st = useRef({ ang: 0, target: null, drag: null, moved: 0, hold: 0, hover: false, rad: 180 })
  const n = sections.length, step = 360 / Math.max(1, n)
  const front = i => -i * step

  // Amène la carte choisie devant (par le chemin le plus court)
  useEffect(() => {
    const s = st.current, base = front(selected)
    s.target = base + Math.round((s.ang - base) / 360) * 360
    s.hold = 420
  }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = st.current
    s.ang = front(selected)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const radius = () => { const w = stage.current?.clientWidth || 600; const cw = cards.current[0]?.offsetWidth || 150; s.rad = Math.max(120, Math.min(260, (w - cw) / 2 - 6)) }
    const draw = () => cards.current.forEach((c, k) => {
      if (!c) return
      const a = k * step + s.ang, f = (Math.cos(a * Math.PI / 180) + 1) / 2
      c.style.transform = `rotateY(${a.toFixed(2)}deg) translateZ(${s.rad}px) rotateY(${(-a).toFixed(2)}deg) rotateX(12deg)`
      // Les cartes restent opaques (on ne voit pas celles de derrière à travers) ; l'arrière s'assombrit et se floute
      c.style.opacity = f < .25 ? (.45 + 2.2 * f).toFixed(3) : '1'
      c.style.filter = `brightness(${(.55 + .45 * f).toFixed(3)})${f < .4 ? ` blur(${((.4 - f) * 4).toFixed(1)}px)` : ''}`
      c.style.pointerEvents = f < .2 ? 'none' : ''
      c.tabIndex = f > .85 ? 0 : -1
    })
    let raf, last = performance.now()
    const tick = t => {
      const dt = Math.min(48, t - last) / 16.7; last = t
      if (s.target !== null) { s.ang += (s.target - s.ang) * .12; if (Math.abs(s.target - s.ang) < .05) { s.ang = s.target; s.target = null } }
      else if (!s.drag && !s.hover && !still) { if (s.hold > 0) s.hold -= dt; else s.ang -= .06 * dt }
      draw(); raf = requestAnimationFrame(tick)
    }
    radius(); draw(); raf = requestAnimationFrame(tick)
    window.addEventListener('resize', radius)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', radius) }
  }, [n]) // eslint-disable-line react-hooks/exhaustive-deps

  const down = e => { const s = st.current; s.drag = { x: e.clientX, a: s.ang }; s.moved = 0; s.target = null; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const move = e => { const s = st.current; if (!s.drag) return; const dx = e.clientX - s.drag.x; s.moved = Math.max(s.moved, Math.abs(dx)); s.ang = s.drag.a + dx * .4 }
  const up = e => {
    const s = st.current; if (!s.drag) return; s.drag = null; s.hold = 300
    if (s.moved < 6) {
      const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset?.k != null && cards.current.includes(x))
      if (el) onSelect(+el.dataset.k)
    } else {
      // Après un glissement, la carte la plus en avant devient la carte choisie
      const k = ((Math.round(-s.ang / step) % n) + n) % n
      onSelect(k)
    }
  }
  const go = d => onSelect(((selected + d) % n + n) % n)

  return (
    <div className="orbit">
      <div className="orbit-stage" ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerEnter={e => { if (e.pointerType === 'mouse') st.current.hover = true }} onPointerLeave={() => { st.current.hover = false }}>
        <div className="orbit-ring">
          {sections.map((sec, i) => {
            const t = splitSection(sec.title), h = hueOf(i)
            const d = sec.chapters.filter(c => doneChapters.has(c.id)).length
            return (
              <button key={sec.id} ref={el => { cards.current[i] = el }} data-k={i} className={`orbit-card ${i === selected ? 'sel' : ''}`} style={{ '--h': h.h, '--hk': h.k }}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(i) } }} aria-label={`${t.tag} : ${t.title}`} aria-pressed={i === selected}>
                <span className="k">{t.num === '0' ? 'Intro' : String(t.num).padStart(2, '0')}</span>
                <span className="t">{t.title}</span>
                <span style={{ display: 'grid', gap: 5 }}><Bar value={d} max={sec.chapters.length} /><span className="m num">{d}/{sec.chapters.length} chapitre{sec.chapters.length > 1 ? 's' : ''}</span></span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="orbit-ctrl">
        <button className="iconbtn" onClick={() => go(-1)} aria-label="Module précédent"><Icon name="left" size={18} /></button>
        <div className="orbit-dots">
          {sections.map((sec, i) => <button key={sec.id} className={i === selected ? 'on' : ''} onClick={() => onSelect(i)} aria-label={`Aller au module ${i}`} />)}
        </div>
        <button className="iconbtn" onClick={() => go(1)} aria-label="Module suivant"><Icon name="right" size={18} /></button>
      </div>
    </div>
  )
}
