'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Icon, Bar, Ring } from './ui'
import { HUES, todayISO } from '../lib/gamification'

const INTERVALS = [1, 3, 7, 14, 30]
const norm = c => String(c || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export default function Flashcards({ userId, onDueChange, onCelebrate }) {
  const [cards, setCards] = useState([])
  const [mastery, setMastery] = useState({})
  const [loaded, setLoaded] = useState(false)
  const [deck, setDeck] = useState(null)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(0)
  const [done, setDone] = useState(false)

  const load = useCallback(async () => {
    const [{ data: c }, { data: m }] = await Promise.all([
      supabase.from('flashcards').select('*').order('sort_order'),
      supabase.from('flashcard_mastery').select('*').eq('user_id', userId),
    ])
    setCards(c || [])
    const mm = {}; (m || []).forEach(r => { if (r?.flashcard_id) mm[r.flashcard_id] = r }); setMastery(mm)
    setLoaded(true)
  }, [userId])
  useEffect(() => { load() }, [load])

  // Catégories regroupées sans tenir compte des accents (« Algebre » et « Algèbre » = une seule)
  const cats = useMemo(() => {
    const map = new Map()
    cards.forEach(c => { const k = norm(c.category); if (!map.has(k)) map.set(k, { key: k, label: c.category, cards: [] }); const e = map.get(k); if (/[^\x00-\x7F]/.test(c.category)) e.label = c.category; e.cards.push(c) })
    return [...map.values()]
  }, [cards])
  const hueFor = useCallback(cat => HUES[Math.max(0, cats.findIndex(c => c.key === norm(cat))) % HUES.length], [cats])

  const today = todayISO()
  const isDue = c => { const m = mastery[c.id]; return !m || !m.mastered || !m.next_review || m.next_review <= today }
  const due = cards.filter(isDue)
  const masteredCount = cards.filter(c => mastery[c.id]?.mastered).length
  useEffect(() => { if (loaded) onDueChange?.(due.length) }, [loaded, due.length, onDueChange])

  const start = list => { if (!list.length) return; setDeck(shuffle(list)); setIdx(0); setFlipped(false); setKnown(0); setDone(false) }

  const mark = async ok => {
    const card = deck[idx]
    const ex = mastery[card.id]
    let row
    if (ok) {
      const cur = INTERVALS.indexOf(ex?.interval_days || 0)
      const nextI = INTERVALS[Math.min(cur + 1, INTERVALS.length - 1)]
      row = { user_id: userId, flashcard_id: card.id, mastered: true, interval_days: nextI, next_review: new Date(Date.now() + nextI * 86400000).toISOString().split('T')[0], review_count: (ex?.review_count || 0) + 1 }
      setKnown(k => k + 1)
    } else {
      row = { user_id: userId, flashcard_id: card.id, mastered: false, interval_days: 1, next_review: new Date(Date.now() + 86400000).toISOString().split('T')[0], review_count: (ex?.review_count || 0) + 1 }
      setDeck(d => [...d, card])
    }
    setMastery(m => ({ ...m, [card.id]: { ...ex, ...row } }))
    try {
      if (ex?.id) await supabase.from('flashcard_mastery').update(row).eq('id', ex.id)
      else { const { data } = await supabase.from('flashcard_mastery').insert(row).select().single(); if (data) setMastery(m => ({ ...m, [card.id]: data })) }
    } catch { /* la session continue même hors ligne */ }
    if (ok && idx + 1 >= deck.length) { setDone(true); onCelebrate?.() }
    else { setFlipped(false); setTimeout(() => setIdx(i => i + 1), 180) }
  }

  if (!loaded) return <main className="page narrow"><p className="mu">Chargement des cartes…</p></main>

  if (deck && done) {
    const total = deck.length
    const pct = total ? Math.round((known / total) * 100) : 0
    return (
      <main className="page narrow">
        <section className="glass center" style={{ padding: '40px 24px' }}>
          <Ring pct={pct} size={140} a="#0F7A5C" b="#5FD0B5" />
          <h1 className="h1">Série terminée !</h1>
          <p className="mu">{known} carte{known > 1 ? 's' : ''} sue{known > 1 ? 's' : ''} du premier coup. Tu maîtrises maintenant {masteredCount} cartes sur {cards.length}.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {due.length > 0 && <button className="btn" onClick={() => start(due)}>Continuer ({due.length})</button>}
            <button className="btn ghost" onClick={() => setDeck(null)}>Retour aux flashcards</button>
          </div>
        </section>
      </main>
    )
  }

  if (deck) {
    const card = deck[idx]
    if (!card) return null
    const ex = mastery[card.id]
    const cur = INTERVALS.indexOf(ex?.interval_days || 0)
    const nextI = INTERVALS[Math.min(cur + 1, INTERVALS.length - 1)]
    const h = hueFor(card.category)
    return (
      <main className="page narrow">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <button className="back" onClick={() => setDeck(null)}><Icon name="left" size={16} />Quitter</button>
          <span className="small mu num">Carte {Math.min(idx + 1, deck.length)} sur {deck.length} · <b style={{ color: 'var(--ok)' }}>{known} sue{known > 1 ? 's' : ''}</b></span>
        </div>
        <Bar value={idx} max={deck.length} />
        <div className="fc-wrap">
          <button className={`fc ${flipped ? 'flip' : ''}`} style={{ '--h': h.h }} onClick={() => setFlipped(f => !f)} aria-label={flipped ? 'Revoir la question' : 'Voir la réponse'}>
            <div className="face front">
              <span className="eyebrow" style={{ color: h.k }}>{card.category}</span>
              <div className="fc-q">{card.front}</div>
              <span className="small mu">Touche la carte pour voir la réponse</span>
            </div>
            <div className="face back">
              <span className="eyebrow" style={{ color: '#E6FFF7' }}>Réponse</span>
              <div className="fc-q">{card.back}</div>
              <span className="small" style={{ opacity: .85 }}>Sois honnête avec toi-même</span>
            </div>
          </button>
        </div>
        {flipped ? (
          <div className="fc-acts">
            <button className="no" onClick={() => mark(false)}>À revoir<small>Elle revient demain</small></button>
            <button className="yes" onClick={() => mark(true)}>Je savais<small>Revient dans {nextI} jour{nextI > 1 ? 's' : ''}</small></button>
          </div>
        ) : (
          <button className="btn block ghost" onClick={() => setFlipped(true)}>Voir la réponse</button>
        )}
      </main>
    )
  }

  return (
    <main className="page">
      <section className="page-head">
        <div><h1 className="h1">Flashcards</h1><p>Les formules du brevet, revues au bon moment.</p></div>
      </section>
      <section className="resume-bar glass tint" style={{ '--h': '#FFB3C7', '--hk': '#C2335F', padding: '18px 20px 18px 18px' }}>
        <button className="play-big" onClick={() => start(due)} disabled={!due.length} aria-label="Commencer la révision" style={due.length ? undefined : { opacity: .4 }}><Icon name="play" size={20} /></button>
        <div className="txt">
          <div className="eyebrow" style={{ color: '#C2335F' }}>Révision du jour</div>
          <b>{due.length ? `${due.length} carte${due.length > 1 ? 's' : ''} à revoir` : 'Tout est révisé, reviens demain !'}</b>
          <span className="num">{masteredCount}/{cards.length} maîtrisées</span>
        </div>
        <div className="side">
          <span style={{ width: 110 }}><Bar value={masteredCount} max={cards.length} color="#C2335F" /></span>
          <button className="btn" onClick={() => start(due)} disabled={!due.length}>Commencer<Icon name="right" size={16} /></button>
        </div>
      </section>
      <section style={{ display: 'grid', gap: 12 }}>
        <h2 className="h2">Par thème</h2>
        <div className="mods">
          {cats.map((c, i) => {
            const h = HUES[i % HUES.length]
            const m = c.cards.filter(x => mastery[x.id]?.mastered).length
            return (
              <button key={c.key} className="mod glass tint hover-lift" style={{ '--h': h.h, '--hk': h.k, minHeight: 112 }} onClick={() => start(c.cards)}>
                <div className="t" style={{ fontSize: 15 }}>{c.label}</div>
                <div style={{ display: 'grid', gap: 6 }}><Bar value={m} max={c.cards.length} /><span className="meta num">{m}/{c.cards.length}</span></div>
              </button>
            )
          })}
        </div>
      </section>
    </main>
  )
}
