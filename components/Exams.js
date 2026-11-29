'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Icon, Bar, Ring, Stars } from './ui'
import { EXAM_PASS, EXAM_COOLDOWN_H } from '../lib/gamification'

const examNum = n => parseInt(String(n).match(/\d+/)?.[0] || 0, 10)
export const sortExams = names => [...new Set(names)].sort((a, b) => examNum(a) - examNum(b))
const starsFor = s => (s >= 9 ? 3 : s >= EXAM_PASS ? 2 : 1)

// Statut d'un examen (mêmes règles que l'ancien site : 8/10 pour valider, 36 h de pause après un échec)
export function examStatus(names, results, i) {
  const name = names[i]
  const er = results.filter(r => r.exam_name === name)
  const best = er.length ? Math.max(...er.map(r => r.score)) : null
  const total = er[0]?.total || 10
  if (er.some(r => r.score >= EXAM_PASS)) return { status: 'done', best, total }
  if (i > 0 && !results.some(r => r.exam_name === names[i - 1] && r.score >= EXAM_PASS)) return { status: 'locked' }
  const fails = er.filter(r => r.score < EXAM_PASS).sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
  if (fails.length) {
    const unlock = new Date(new Date(fails[0].completed_at).getTime() + EXAM_COOLDOWN_H * 3600000)
    if (new Date() < unlock) return { status: 'wait', hours: Math.ceil((unlock - new Date()) / 3600000), best, total }
  }
  return { status: 'open', best, total }
}

export function examSummary(names, results) {
  const st = names.map((_, i) => examStatus(names, results, i))
  const done = st.filter(s => s.status === 'done').length
  const ni = st.findIndex(s => s.status !== 'done')
  let nextLabel = names.length ? 'Tous les niveaux validés' : 'Bientôt disponibles'
  if (ni >= 0) nextLabel = st[ni].status === 'wait' ? `Niveau ${ni + 1} dans ${st[ni].hours} h` : `Niveau ${ni + 1} disponible`
  return { done, total: names.length, nextLabel }
}

const diffOf = i => (i < 3 ? { label: 'Facile', cls: 'ok' } : i < 6 ? { label: 'Moyen', cls: 'warn' } : { label: 'Difficile', cls: 'bad' })
const fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Exams({ userId, earnXP, onResultsChange, onCelebrate }) {
  const [names, setNames] = useState([])
  const [results, setResults] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [active, setActive] = useState(null)
  const [qs, setQs] = useState([])
  const [qi, setQi] = useState(0)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [timer, setTimer] = useState(0)
  const [err, setErr] = useState('')

  const loadResults = useCallback(async () => {
    const { data: r } = await supabase.from('quiz_results').select('*').eq('user_id', userId).order('completed_at', { ascending: false })
    setResults(r || []); onResultsChange?.(r || [])
  }, [userId, onResultsChange])

  useEffect(() => { (async () => {
    const { data: q } = await supabase.from('quiz_questions').select('exam_name')
    setNames(sortExams((q || []).map(d => d.exam_name)))
    await loadResults(); setLoaded(true)
  })() }, [loadResults])

  useEffect(() => {
    if (!active || submitted) return
    const t = setInterval(() => setTimer(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [active, submitted])

  const start = async name => {
    const { data } = await supabase.from('quiz_questions').select('*').eq('exam_name', name).order('sort_order')
    setQs(data || []); setActive(name); setQi(0); setAnswers({}); setSubmitted(false); setTimer(0); setErr('')
  }

  const submit = async () => {
    const missing = qs.filter(q => !answers[q.id]).length
    if (missing) { setErr(`Il te reste ${missing} question${missing > 1 ? 's' : ''} sans réponse.`); const first = qs.findIndex(q => !answers[q.id]); if (first >= 0) setQi(first); return }
    setSubmitted(true)
    const sc = qs.filter(q => answers[q.id] === q.correct_answer).length
    try {
      await supabase.from('quiz_results').insert({ user_id: userId, exam_name: active, score: sc, total: qs.length })
      await earnXP('game_played')
      await loadResults()
    } catch { /* résultat affiché quand même */ }
    if (sc >= EXAM_PASS) onCelebrate?.()
  }

  if (!loaded) return <main className="page narrow"><p className="mu">Chargement des examens…</p></main>

  // ── Résultat ──
  if (active && submitted) {
    const sc = qs.filter(q => answers[q.id] === q.correct_answer).length
    const ok = sc >= EXAM_PASS
    return (
      <main className="page narrow">
        <section className="glass center" style={{ padding: '36px 24px' }}>
          <Ring pct={(sc / (qs.length || 10)) * 100} size={150} a={ok ? '#0F7A5C' : '#C2334A'} b={ok ? '#5FD0B5' : '#FF8A9B'}>{sc}<small>/{qs.length}</small></Ring>
          <h1 className="h1">{ok ? 'Niveau validé !' : 'Pas encore…'}</h1>
          {ok && <div style={{ fontSize: 28 }}><Stars n={starsFor(sc)} /></div>}
          <p className="mu">{ok ? `Bravo, tu débloques le niveau suivant. Temps : ${fmtT(timer)}.` : `Il faut ${EXAM_PASS}/10 pour valider. Relis la correction : tu pourras retenter dans ${EXAM_COOLDOWN_H} h.`}</p>
          <button className="btn" onClick={() => setActive(null)}>Retour au parcours</button>
        </section>
        <h2 className="h3">Correction</h2>
        {qs.map((q, i) => {
          const good = answers[q.id] === q.correct_answer
          return (
            <article key={q.id} className="glass" style={{ padding: 20, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span className={`pill ${good ? 'ok' : 'bad'}`}>{good ? 'Juste' : 'Faux'}</span>
                <b style={{ flex: 1 }}>{i + 1}. {q.question}</b>
              </div>
              {['a', 'b', 'c', 'd'].map(k => {
                const isC = k === q.correct_answer, isCh = k === answers[q.id]
                return <div key={k} className={`opt ${isC ? 'good' : isCh ? 'wrong' : ''}`} style={{ cursor: 'default' }}><span className="k">{k.toUpperCase()}</span>{q[`option_${k}`]}</div>
              })}
              {q.explanation && <div className="explain"><b>Explication · </b>{q.explanation}</div>}
            </article>
          )
        })}
      </main>
    )
  }

  // ── Quiz ──
  if (active) {
    const q = qs[qi]
    if (!q) return <main className="page narrow"><button className="back" onClick={() => setActive(null)}><Icon name="left" size={16} />Retour</button><p className="mu">Cet examen n'a pas encore de questions.</p></main>
    const answered = Object.keys(answers).length
    return (
      <main className="page narrow">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <button className="back" onClick={() => setActive(null)}><Icon name="left" size={16} />Quitter</button>
          <span className="pill num"><Icon name="clock" size={14} />{fmtT(timer)}</span>
        </div>
        <Bar value={qi + 1} max={qs.length} />
        <section className="glass" style={{ padding: 24, display: 'grid', gap: 14 }}>
          <div className="eyebrow">{active} · question {qi + 1} sur {qs.length}</div>
          <h1 className="h2" style={{ fontSize: 21, lineHeight: 1.35 }}>{q.question}</h1>
          <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label="Réponses">
            {['a', 'b', 'c', 'd'].map(k => (
              <button key={k} role="radio" aria-checked={answers[q.id] === k} className={`opt ${answers[q.id] === k ? 'sel' : ''}`} onClick={() => { setAnswers(a => ({ ...a, [q.id]: k })); setErr('') }}>
                <span className="k">{k.toUpperCase()}</span>{q[`option_${k}`]}
              </button>
            ))}
          </div>
        </section>
        {err && <div className="err" role="alert">{err}</div>}
        <div className="vnav" style={{ gridTemplateColumns: '1fr 2fr' }}>
          <button className="btn ghost" onClick={() => setQi(i => Math.max(0, i - 1))} disabled={qi === 0}><Icon name="left" size={16} />Précédente</button>
          {qi < qs.length - 1
            ? <button className="btn" onClick={() => setQi(i => i + 1)}>Suivante<Icon name="right" size={16} /></button>
            : <button className="btn ok" onClick={submit}><Icon name="check" size={16} stroke={2.6} />Terminer ({answered}/{qs.length})</button>}
        </div>
        <div className="chips" aria-label="Aller à une question">
          {qs.map((x, i) => <button key={x.id} className={`chip num ${i === qi ? 'on' : answers[x.id] ? 'answered' : ''}`}  onClick={() => setQi(i)}>{i + 1}</button>)}
        </div>
      </main>
    )
  }

  // ── Parcours ──
  const st = names.map((_, i) => examStatus(names, results, i))
  const done = st.filter(s => s.status === 'done').length
  return (
    <main className="page narrow">
      <section className="page-head">
        <div><h1 className="h1">Examens blancs</h1><p>{EXAM_PASS}/10 pour valider un niveau · {EXAM_COOLDOWN_H} h de pause après un échec</p></div>
        <div className="glass" style={{ padding: '10px 16px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 110 }}><Bar value={done} max={names.length || 1} /></span><b className="num">{done}/{names.length}</b>
        </div>
      </section>
      <div className="road" style={{ '--road': names.length > 1 ? Math.min(1, done / (names.length - 1)) : 0 }}>
        {names.map((n, i) => {
          const s = st[i], d = diffOf(i)
          const clickable = s.status === 'open'
          return (
            <button key={n} className={`lvl glass ${clickable ? 'hover-lift' : ''} ${s.status}`} onClick={() => clickable && start(n)} disabled={!clickable} style={{ cursor: clickable ? 'pointer' : 'default' }}>
              <span className="node">{s.status === 'done' ? <Icon name="check" size={18} stroke={3} /> : s.status === 'wait' ? <Icon name="clock" size={18} /> : s.status === 'locked' ? <Icon name="lock" size={16} /> : i + 1}</span>
              <span className="info">
                <b>Niveau {i + 1}</b>
                <span className="small mu">
                  {s.status === 'done' && `Validé · meilleur score ${s.best}/${s.total}`}
                  {s.status === 'open' && (s.best != null ? `Meilleur score ${s.best}/${s.total} · à toi de jouer` : '10 questions · à toi de jouer')}
                  {s.status === 'wait' && `Réessaie dans ${s.hours} h · meilleur score ${s.best}/${s.total}`}
                  {s.status === 'locked' && `Valide le niveau ${i} pour débloquer`}
                </span>
              </span>
              {s.status === 'done' ? <Stars n={starsFor(s.best)} /> : <span className={`pill ${d.cls}`}>{d.label}</span>}
            </button>
          )
        })}
      </div>
      {names.length > 0 && done === names.length && (
        <section className="glass center" style={{ padding: 28 }}>
          <Icon name="trophy" size={40} />
          <h2 className="h2">Tous les niveaux validés. Tu es prêt pour le brevet !</h2>
        </section>
      )}
    </main>
  )
}
