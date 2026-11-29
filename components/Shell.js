'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon, Scene } from './ui'

// L'essentiel seulement : les cours et les examens blancs (flashcards et jeux retirés du menu, le code est conservé)
const STUDENT_NAV = [
  { id: 'home', label: 'Accueil', icon: 'home' },
  { id: 'course', label: 'Cours', icon: 'book' },
  { id: 'exams', label: 'Examens', icon: 'target' },
  { id: 'progress', label: 'Progrès', icon: 'chart' },
]

export default function Shell({ user, page, onNav, onLogout, prof, nav = STUDENT_NAV, menuExtra, children }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  // Les éléments .tilt s'inclinent légèrement sous la souris
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cur = null
    const reset = el => { ['--rx', '--ry', '--glow'].forEach(p => el.style.removeProperty(p)) }
    const move = e => {
      const el = e.target.closest?.('.tilt')
      if (cur && cur !== el) { reset(cur); cur = null }
      if (!el) return
      cur = el
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      el.style.setProperty('--ry', `${((x - .5) * 6).toFixed(2)}deg`); el.style.setProperty('--rx', `${((.5 - y) * 5).toFixed(2)}deg`)
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); el.style.setProperty('--glow', '1')
    }
    const leave = () => { if (cur) { reset(cur); cur = null } }
    document.addEventListener('pointermove', move); document.addEventListener('pointerleave', leave)
    return () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave) }
  }, [])
  useEffect(() => {
    if (!open) return
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const initials = `${(user.first_name || '?')[0]}${(user.last_name || '')[0] || ''}`.toUpperCase()
  const go = id => { setOpen(false); onNav(id) }
  const active = id => page === id || (id === 'course' && (page === 'chapter' || page === 'pdf'))

  return (
    <div className="app">
      <Scene />
      <header className="topbar">
        <nav className="topnav glass" aria-label="Navigation principale">
          <button className="logo" onClick={() => go(nav[0].id)}><i>B</i>Brevet Booster</button>
          <div className="links">
            {nav.map(n => <button key={n.id} className={active(n.id) ? 'on' : ''} onClick={() => go(n.id)} aria-current={active(n.id) ? 'page' : undefined}><Icon name={n.icon} size={16} />{n.label}</button>)}
          </div>
          <div className="me" ref={ref}>
            <button className="ava" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Mon compte">{initials}</button>
            {open && (
              <div className="menu glass glass-strong" role="menu">
                <div className="who"><b>{user.first_name} {user.last_name || ''}</b><span>{user.role === 'admin' ? 'Administrateur' : `Identifiant : ${user.username}`}</span></div>
                {menuExtra?.map(m => <button key={m.id} role="menuitem" onClick={() => go(m.id)}><Icon name={m.icon} />{m.label}</button>)}
                {prof && (prof.whatsapp_url
                  ? <a role="menuitem" href={prof.whatsapp_url} target="_blank" rel="noreferrer"><Icon name="chat" />Écrire à {prof.first_name}</a>
                  : prof.phone && <div className="small mu" style={{ padding: '10px 12px' }}>Ton prof : {prof.first_name} · {prof.phone}</div>)}
                <button role="menuitem" onClick={() => { setOpen(false); onLogout() }}><Icon name="logout" />Se déconnecter</button>
              </div>
            )}
          </div>
        </nav>
      </header>
      {children}
      <nav className="tabbar glass glass-strong" aria-label="Navigation">
        {nav.slice(0, 5).map(n => <button key={n.id} className={active(n.id) ? 'on' : ''} onClick={() => go(n.id)} aria-current={active(n.id) ? 'page' : undefined}><Icon name={n.icon} size={20} />{n.short || n.label}</button>)}
      </nav>
    </div>
  )
}
