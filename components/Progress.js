'use client'
import { Icon, Ring, Bar } from './ui'
import { getLevel, getNextLevel, milestones, fmtTime, hueOf, splitSection } from '../lib/gamification'

export default function Progress({ sections, doneVideos, doneChapters, xp, streak, totalTime }) {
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
      <section className="page-head"><div><h1 className="h1">Mes progrès</h1><p>Tout ce que tu as déjà accompli.</p></div></section>
      <section className="bento">
        <div className="tile glass t-resume" style={{ flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <span className="halo" style={{ background: '#9EC5FF' }} />
          <Ring pct={pct} size={150} />
          <div style={{ display: 'grid', gap: 6, minWidth: 0 }}>
            <div className="eyebrow">Programme du brevet</div>
            <h2 style={{ margin: 0 }} className="num">{dCh} chapitres sur {totalCh}</h2>
            <p className="mu num">{dV} vidéos vues sur {totalV}</p>
          </div>
        </div>
        <div className="stat-tile glass" style={{ '--hk': '#C2551F' }}><span className="top"><span className="ico"><span className={`flame sm ${streak.current_streak ? '' : 'off'}`} /></span>Série</span><span className="v">{streak.current_streak || 0}<small> jours</small></span><span className="s">Record : {streak.best_streak || 0} jours</span></div>
        <div className="stat-tile glass" style={{ '--hk': '#2F67C9' }}><span className="top"><span className="ico"><Icon name="clock" size={16} /></span>Temps de travail</span><span className="v">{fmtTime(totalTime)}</span><span className="s num">{streak.total_logins || 0} connexions</span></div>
        <div className="tile glass" style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div className="lab">Niveau {level.level} · {level.name}</div><b className="num">{xp} XP</b></div>
          <Bar value={next ? xp - level.min : 1} max={next ? next.min - level.min : 1} color="linear-gradient(90deg,#FFC94D,#FF8A5B)" />
          <div className="sub mu">{next ? `${next.min - xp} XP avant ${next.name}` : 'Niveau maximum'}</div>
        </div>
      </section>

      <section style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><h2 className="h3">Objectifs</h2><span className="small mu num">{unlocked}/{ms.length} débloqués</span></div>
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
    </main>
  )
}
