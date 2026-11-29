'use client'
import { useEffect, useMemo, useRef, useState } from 'react'

const P = {
  home: <><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></>,
  book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /></>,
  cards: <><rect x="3" y="6" width="13" height="15" rx="3" /><path d="M8 3h10a3 3 0 0 1 3 3v12" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  game: <><rect x="2.5" y="6.5" width="19" height="11" rx="4" /><path d="M7 12h4M9 10v4" /><circle cx="15.5" cy="11" r=".9" /><circle cx="17.5" cy="13" r=".9" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></>,
  play: <><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" /></>,
  check: <><path d="M5 12.5 10 17.5 19 7" /></>,
  x: <><path d="M6 6l12 12M18 6 6 18" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  left: <><path d="M15 5l-7 7 7 7" /></>,
  right: <><path d="M9 5l7 7-7 7" /></>,
  logout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>,
  pencil: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  up: <><path d="M6 15l6-6 6 6" /></>,
  down: <><path d="M6 9l6 6 6-6" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  chat: <><path d="M4 19.5 5.5 15A8 8 0 1 1 9 18.5z" /></>,
  star: <><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5A3 3 0 0 1 16 10M12 13v4M8 21h8M9.5 17h5" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8M16 7l2 2M18 5l2 2" /></>,
  grid: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>,
  sparkle: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></>,
}

export function Icon({ name, size = 18, stroke = 2, style, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style} className={className}>
      {P[name]}
    </svg>
  )
}

// L'anneau part de 0 puis se remplit jusqu'à sa valeur (transition CSS sur --p)
export function Ring({ pct = 0, size = 120, a, b, children }) {
  const target = Math.max(0, Math.min(100, Math.round(pct)))
  const [p, setP] = useState(0)
  useEffect(() => { const t = requestAnimationFrame(() => setP(target)); return () => cancelAnimationFrame(t) }, [target])
  const style = { '--p': p, '--rs': `${size}px` }
  if (a) style['--ra'] = a
  if (b) style['--rb'] = b
  return <div className="ring" style={style}><b>{children ?? <>{Math.round(pct)}<small>%</small></>}</b></div>
}

export function Bar({ value = 0, max = 1, color, height }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return <div className="bar" style={height ? { height } : undefined}><i style={{ width: `${pct}%`, ...(color ? { background: color } : {}) }} /></div>
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="modal glass" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 className="h2">{title}</h2>
          <button className="iconbtn" onClick={onClose} aria-label="Fermer"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, id, ...rest }) {
  return <div className="field"><label htmlFor={id}>{label}</label><input id={id} className="input" {...rest} /></div>
}

export function Toast({ message }) {
  return <div className="toast" role="status"><Icon name="check" size={16} stroke={3} />{message}</div>
}

export function XpPop({ xp, label }) {
  return (
    <div className="xp glass glass-strong" role="status">
      <span className="orb">+{xp}</span>
      <div><b>+{xp} XP</b><span className="mu small">{label}</span></div>
    </div>
  )
}

export function Confetti({ seed }) {
  const bits = useMemo(() => {
    const colors = ['#9EC5FF', '#FFD36E', '#8FE3CF', '#FFB3C7', '#C1B2F5', '#2F67C9']
    return Array.from({ length: 70 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      dur: 1.4 + Math.random() * 1.2,
      color: colors[i % colors.length],
      rot: Math.random() * 360,
    }))
  }, [seed])
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }} />)}
    </div>
  )
}

// Fond : halos colorés + poussière d'étoiles qui monte doucement (en pause si l'onglet est caché)
export function Scene() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current; if (!c) return
    const x = c.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let w = 0, h = 0, P = [], raf = 0
    const size = () => {
      w = c.width = window.innerWidth * dpr; h = c.height = window.innerHeight * dpr
      const n = Math.round(Math.min(110, (window.innerWidth * window.innerHeight) / 12000))
      P = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.3 + .3) * dpr, v: (Math.random() * .18 + .04) * dpr, t: Math.random() * 6.28, s: Math.random() * .02 + .01 }))
    }
    const draw = () => {
      x.clearRect(0, 0, w, h)
      for (const p of P) {
        if (!still) { p.y -= p.v; p.t += p.s; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w } }
        const a = .25 + .6 * Math.abs(Math.sin(p.t))
        x.fillStyle = `rgba(225,220,255,${a.toFixed(2)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill()
      }
      if (!still && document.visibilityState === 'visible') raf = requestAnimationFrame(draw)
    }
    const vis = () => { cancelAnimationFrame(raf); if (document.visibilityState === 'visible') draw() }
    size(); draw()
    window.addEventListener('resize', size); document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <div className="scene" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><span className="blob b4" /><canvas ref={ref} /></div>
}

// Nombre qui défile de 0 jusqu'à sa valeur
export function CountUp({ value = 0, duration = 900 }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(value); return }
    let raf, t0
    const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / duration); setN(Math.round(value * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{n}</>
}

export function Loader() {
  return <div className="loader"><Scene /><i aria-label="Chargement" /></div>
}

export function Stars({ n = 0 }) {
  return <span className="stars" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 3`}>{[1, 2, 3].map(s => <span key={s} className={s <= n ? '' : 'off'}>★</span>)}</span>
}
