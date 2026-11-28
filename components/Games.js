'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Icon, Bar } from './ui'

const DURATION = 60
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const GAMES = [
  { id: 'multiplication', title: 'Tables de multiplication', desc: '60 secondes, de 2 × 2 à 11 × 11', h: '#C1B2F5', k: '#6A4FD0',
    gen: () => { const a = rnd(2, 11), b = rnd(2, 11); return { display: `${a} × ${b}`, answer: a * b } } },
  { id: 'calcul_mental', title: 'Calcul mental', desc: 'Additions, soustractions et multiplications', h: '#9EC5FF', k: '#2F67C9',
    gen: () => { const op = ['+', '−', '×'][rnd(0, 2)]; let a = rnd(10, 49), b = rnd(10, 49); if (op === '×') { a = rnd(2, 13); b = rnd(2, 13) } if (op === '−' && a < b) [a, b] = [b, a]; return { display: `${a} ${op} ${b}`, answer: op === '+' ? a + b : op === '−' ? a - b : a * b } } },
]

function Game({ userId, game, onBack, earnXP, onCelebrate }) {
  const [st, setSt] = useState('ready')
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(DURATION)
  const [q, setQ] = useState(null)
  const [inp, setInp] = useState('')
  const [rec, setRec] = useState(0)
  const [fb, setFb] = useState(null)
  const [combo, setCombo] = useState(0)
  const [best, setBest] = useState(0)
  const [pops, setPops] = useState([])
  const [beat, setBeat] = useState(false)
  const input = useRef(null)
  const scoreRef = useRef(0)

  useEffect(() => { (async () => {
    const { data } = await supabase.from('game_records').select('best_score').eq('user_id', userId).eq('game_type', game.id).maybeSingle()
    if (data) setRec(data.best_score)
  })() }, [userId, game.id])

  const next = useCallback(() => { setQ(game.gen()); setInp(''); setFb(null); setTimeout(() => input.current?.focus(), 30) }, [game])
  const start = () => { setSt('playing'); setScore(0); scoreRef.current = 0; setLeft(DURATION); setBeat(false); setCombo(0); setBest(0); next() }

  const finish = useCallback(async () => {
    setSt('done')
    const sc = scoreRef.current
    try {
      const { data } = await supabase.from('game_records').select('id, best_score').eq('user_id', userId).eq('game_type', game.id).maybeSingle()
      if (data) { if (sc > data.best_score) await supabase.from('game_records').update({ best_score: sc }).eq('id', data.id) }
      else await supabase.from('game_records').insert({ user_id: userId, game_type: game.id, best_score: sc })
      if (sc > rec && sc > 0) { setBeat(true); setRec(sc); onCelebrate?.() }
      await earnXP('game_played')
    } catch { /* le score reste affiché */ }
  }, [userId, game.id, rec, earnXP, onCelebrate])

  useEffect(() => {
    if (st !== 'playing') return
    if (left <= 0) { finish(); return }
    const t = setTimeout(() => setLeft(l => l - 1), 1000)
    return () => clearTimeout(t)
  }, [st, left, finish])

  const check = e => {
    e?.preventDefault()
    if (inp === '' || !q) return
    if (parseInt(inp, 10) === q.answer) {
      scoreRef.current += 1; setScore(scoreRef.current); setFb('ok')
      setCombo(c => { const n = c + 1; setBest(b => Math.max(b, n)); return n })
      const id = Date.now(); setPops(p => [...p.slice(-4), id]); setTimeout(() => setPops(p => p.filter(x => x !== id)), 700)
      setTimeout(next, 160)
    } else { setFb('no'); setCombo(0); setInp(''); setTimeout(() => setFb(null), 350) }
  }

  if (st === 'ready' || st === 'done') return (
    <main className="page narrow">
      <div><button className="back" onClick={onBack}><Icon name="left" size={16} />Tous les jeux</button></div>
      <section className="glass tint center" style={{ padding: '40px 24px', '--h': game.h, '--hk': game.k }}>
        {st === 'done' ? (
          <>
            <div className="eyebrow" style={{ color: game.k }}>{beat ? 'Nouveau record !' : 'Temps écoulé'}</div>
            <div className="num" style={{ font: '800 88px/1 var(--f-d)', letterSpacing: '-.05em', color: game.k }}>{score}</div>
            <p className="mu">bonne{score > 1 ? 's' : ''} réponse{score > 1 ? 's' : ''} en 60 secondes · meilleure série : {best} · record : {rec}</p>
            <div style={{ display: 'flex', gap: 10 }}><button className="btn" onClick={start}><Icon name="refresh" size={16} />Rejouer</button><button className="btn ghost" onClick={onBack}>Changer de jeu</button></div>
          </>
        ) : (
          <>
            <div className="eyebrow" style={{ color: game.k }}>Entraînement</div>
            <h1 className="h1">{game.title}</h1>
            <p className="mu">60 secondes pour enchaîner un maximum de bonnes réponses. Tape le résultat puis Entrée.</p>
            {rec > 0 && <span className="pill warn"><Icon name="trophy" size={14} />Ton record : {rec}</span>}
            <button className="btn" onClick={start} style={{ padding: '15px 34px' }}><span className="pi"><Icon name="play" size={12} /></span>C'est parti</button>
          </>
        )}
      </section>
    </main>
  )

  return (
    <main className="page narrow">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="pill num">Score : <b>{score}</b></span>{combo >= 3 && <span className="pill warn combo num" key={combo}><span className="flame sm" />Combo x{combo}</span>}</span>
        <span className="num" style={{ font: '800 30px var(--f-d)', color: left <= 10 ? 'var(--bad)' : 'var(--tx)' }}>{left}s</span>
      </div>
      <Bar value={left} max={DURATION} color={left > 20 ? '#0F7A5C' : left > 10 ? '#FFB648' : '#C2334A'} />
      <form className="glass tint center" style={{ padding: '48px 20px', '--h': game.h, position: 'relative' }} onSubmit={check}>
        {pops.map(id => <span key={id} className="plus1" style={{ color: game.k }} aria-hidden="true">+1</span>)}
        <div className="game-q">{q?.display} = ?</div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <input ref={input} className={`game-in ${fb || ''}`} type="number" inputMode="numeric" value={inp} onChange={e => setInp(e.target.value)} autoFocus aria-label="Ta réponse" />
          <button className="btn" type="submit">OK</button>
        </div>
      </form>
    </main>
  )
}

export default function Games({ userId, earnXP, onCelebrate }) {
  const [active, setActive] = useState(null)
  const [records, setRecords] = useState({})
  useEffect(() => { (async () => {
    const { data } = await supabase.from('game_records').select('game_type, best_score').eq('user_id', userId)
    const m = {}; (data || []).forEach(r => { m[r.game_type] = r.best_score }); setRecords(m)
  })() }, [userId, active])

  const g = GAMES.find(x => x.id === active)
  if (g) return <Game userId={userId} game={g} onBack={() => setActive(null)} earnXP={earnXP} onCelebrate={onCelebrate} />

  return (
    <main className="page">
      <section className="page-head"><div><h1 className="h1">Jeux</h1><p>Échauffe ton cerveau avant de réviser. Bats tes records.</p></div></section>
      <section className="grid2">
        {GAMES.map(x => (
          <button key={x.id} className="tile glass tint hover-lift" style={{ minHeight: 200, '--h': x.h }} onClick={() => setActive(x.id)}>
            <span style={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', right: -60, top: -70, background: x.h, filter: 'blur(36px)', opacity: .9, zIndex: -1 }} />
            <div className="num" style={{ font: '800 54px/1 var(--f-d)', color: x.k, letterSpacing: '-.04em' }}>{x.id === 'multiplication' ? '7 × 8' : '34 + 19'}</div>
            <div><div className="h2">{x.title}</div><div className="mu small">{x.desc}</div></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {records[x.id] > 0 ? <span className="pill warn"><Icon name="trophy" size={14} />Record : {records[x.id]}</span> : <span className="pill">Pas encore joué</span>}
              <span className="btn sm">Jouer</span>
            </div>
          </button>
        ))}
      </section>
    </main>
  )
}
