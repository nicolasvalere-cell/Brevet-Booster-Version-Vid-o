'use client'
import { Icon, Bar, CountUp } from './ui'
import { getLevel, getNextLevel, milestones, fmtTime, hueOf, splitSection, DEFAULT_BREVET_DATE, parisDay } from '../lib/gamification'

const DAY = 86400000
const isoDay = d => parisDay(new Date(d).getTime())
const frDate = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
const gap = days => days >= 60 ? `${Math.round(days / 30)} mois` : days >= 14 ? `${Math.round(days / 7)} semaines` : `${days} jour${days > 1 ? 's' : ''}`

// Score « prêt pour le brevet » : 50 % cours vus, 30 % examens blancs validés, 20 % régularité
// (jours actifs sur les 14 derniers jours ; 10 jours sur 14 = 100 %).
// Date d'arrivée : rythme de vidéos des 4 dernières semaines, comparé à la date du brevet.
function readiness({ dV, totalV, dCh, totalCh, exams, videoDates, activeDays, brevetDate }) {
  const now = Date.now()
  const days = new Set(activeDays)
  Object.values(videoDates).forEach(d => d && days.add(isoDay(d)))
  const active14 = [...days].filter(d => now - new Date(`${d}T12:00:00`) <= 14 * DAY).length
  const cours = totalCh ? dCh / totalCh : 0
  const exam = exams.total ? exams.done / exams.total : 0
  const regul = Math.min(1, active14 / 10)
  const score = Math.round(100 * (.5 * cours + .3 * exam + .2 * regul))

  const brevet = new Date(`${brevetDate || DEFAULT_BREVET_DATE}T08:00:00`)
  const left = totalV - dV
  const perWeek = Object.values(videoDates).filter(d => d && now - new Date(d) <= 28 * DAY).length / 4
  const weeksLeft = Math.max(1, (brevet - now) / (7 * DAY))
  let tip
  if (left <= 0) tip = { ok: true, text: <>Programme terminé ! Concentre-toi maintenant sur les <b>examens blancs</b>.</> }
  else if (perWeek <= 0) tip = { ok: false, text: <>Regarde quelques vidéos cette semaine : on pourra alors calculer ta <b>date d'arrivée</b>.</> }
  else {
    const finish = new Date(now + (left / perWeek) * 7 * DAY), ahead = Math.round((brevet - finish) / DAY)
    tip = ahead >= 0
      ? { ok: true, text: <>À ce rythme, tu termines le programme le <b>{frDate(finish)}</b>, {gap(ahead)} avant le brevet.</> }
      : { ok: false, text: <>À ce rythme, tu finirais après le brevet. Vise <b>{Math.ceil(left / weeksLeft)} vidéos par semaine</b> pour terminer à temps.</> }
  }
  return { score, cours, exam, regul, active14, tip }
}

function ReadyGauge(props) {
  const r = readiness(props)
  const parts = [
    { label: 'Cours vus', v: r.cours, color: '#6E5BFF' },
    { label: 'Examens blancs', v: r.exam, color: '#A64BFF' },
    { label: 'Régularité', v: r.regul, color: '#FF5FA2', hint: `${r.active14} jour${r.active14 > 1 ? 's' : ''} actif${r.active14 > 1 ? 's' : ''} sur 14` },
  ]
  return (
    <section className="ready" aria-label="Prêt pour le brevet">
      <div className="gauge" style={{ '--s': r.score }}>
        <svg viewBox="0 0 340 190" aria-hidden="true">
          <defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stopColor="#6E5BFF" /><stop offset=".55" stopColor="#A64BFF" /><stop offset="1" stopColor="#FF5FA2" /></linearGradient></defs>
          <path className="arc" d="M30 170 A140 140 0 0 1 310 170" stroke="rgba(255,255,255,.14)" />
          <path className="arc val" pathLength="100" d="M30 170 A140 140 0 0 1 310 170" stroke="url(#gg)" />
          <g className="needle"><line x1="170" y1="170" x2="170" y2="62" stroke="#fff" strokeWidth="4" strokeLinecap="round" /><circle cx="170" cy="170" r="10" fill="#fff" /></g>
          <text x="30" y="190" className="gtick" textAnchor="middle">0</text><text x="310" y="190" className="gtick" textAnchor="middle">100</text>
        </svg>
        <div className="gtxt"><b className="num"><CountUp value={r.score} duration={1800} /> %</b><span>prêt pour le brevet</span></div>
      </div>
      <div className="ready-parts glass">
        {parts.map(p => (
          <div key={p.label} title={p.hint}>
            <span>{p.label}</span>
            <span className="bar"><i style={{ width: `${Math.round(p.v * 100)}%`, background: p.color }} /></span>
            <b className="num">{Math.round(p.v * 100)} %</b>
          </div>
        ))}
      </div>
      <div className={`ready-tip glass ${r.tip.ok ? 'ok' : 'warn'}`}>
        <span className="ti">{r.tip.ok ? <Icon name="check" size={16} stroke={3} /> : <Icon name="clock" size={16} />}</span>
        <span>{r.tip.text}</span>
      </div>
    </section>
  )
}

export default function Progress({ sections, doneVideos, doneChapters, xp, streak, totalTime, exams = { done: 0, total: 0 }, videoDates = {}, activeDays = [], brevetDate, daysLeft }) {
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const totalV = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.length, 0), 0)
  const dCh = sections.reduce((a, s) => a + s.chapters.filter(c => doneChapters.has(c.id)).length, 0)
  const dV = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.filter(v => doneVideos.has(v.id)).length, 0), 0)
  const pct = totalCh ? (dCh / totalCh) * 100 : 0
  const level = getLevel(xp), next = getNextLevel(xp)
  const ms = milestones({ doneVids: dV, doneCh: dCh, pct, bestStreak: streak.best_streak || 0, totalTime, xp })
  const unlocked = ms.filter(m => m.done).length

  return (
    <main className="page">
      <section className="page-head"><div><h1 className="h1">Prêt pour le brevet ?</h1><p>Brevet dans <b className="num">{daysLeft} jours</b> · mis à jour chaque jour</p></div></section>

      <ReadyGauge dV={dV} totalV={totalV} dCh={dCh} totalCh={totalCh} exams={exams} videoDates={videoDates} activeDays={activeDays} brevetDate={brevetDate} />

      <section className="grid4 rise">
        <div className="stat-tile glass"><span className="top"><span className="ico"><Icon name="book" size={16} /></span>Programme</span><span className="v num">{dCh}<small>/{totalCh}</small></span><span className="s num">{dV} vidéos vues sur {totalV}</span></div>
        <div className="stat-tile glass" style={{ '--hk': '#C2551F' }}><span className="top"><span className="ico"><span className={`flame sm ${streak.current_streak ? '' : 'off'}`} /></span>Série</span><span className="v num">{streak.current_streak || 0}<small> jours</small></span><span className="s">Record : {streak.best_streak || 0} jours</span></div>
        <div className="stat-tile glass" style={{ '--hk': '#3557D6' }}><span className="top"><span className="ico"><Icon name="clock" size={16} /></span>Temps de travail</span><span className="v">{fmtTime(totalTime)}</span><span className="s num">{streak.total_logins || 0} connexions</span></div>
        <div className="stat-tile glass" style={{ '--hk': '#6A4FD0' }}><span className="top"><span className="ico"><Icon name="star" size={16} /></span>Niveau {level.level}</span><span className="v num">{xp}<small> XP</small></span><Bar value={next ? xp - level.min : 1} max={next ? next.min - level.min : 1} color="linear-gradient(90deg,#FFC94D,#FF8A5B)" /></div>
      </section>

      <section className="glass" style={{ padding: 8 }}>
        <h2 className="h3" style={{ padding: '12px 14px 4px' }}>Par module</h2>
        <div className="rows">
          {sections.map((s, i) => {
            const st = splitSection(s.title), h = hueOf(i)
            const d = s.chapters.filter(c => doneChapters.has(c.id)).length
            return (
              <div key={s.id} className="row">
                <span style={{ flex: '1 1 220px', minWidth: 0 }}><b style={{ color: h.k }}>{st.num === '0' ? 'Intro' : `M${st.num}`}</b> · {st.title}</span>
                <span style={{ flex: '1 1 200px', display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ flex: 1 }}><Bar value={d} max={s.chapters.length} color={h.k} /></span><span className="small mu num">{d}/{s.chapters.length}</span></span>
              </div>
            )
          })}
        </div>
      </section>

      <section style={{ display: 'grid', gap: 12 }}>
        <div className="sec-title"><h2>Objectifs</h2><span className="small mu num">{unlocked}/{ms.length} débloqués</span></div>
        <div className="mods">
          {ms.map((m, i) => {
            const h = hueOf(i)
            return (
              <div key={m.id} className={`mod glass ${m.done ? '' : 'locked'}`} style={{ '--hk': h.k, minHeight: 116 }}>
                <span style={{ width: 34, height: 34, borderRadius: 12, display: 'grid', placeItems: 'center', background: m.done ? h.k : 'var(--track)', color: m.done ? '#fff' : 'var(--mu)' }}>
                  <Icon name={m.done ? 'star' : 'lock'} size={16} />
                </span>
                <div><div className="t">{m.label}</div><div className="meta">{m.desc}</div></div>
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}
