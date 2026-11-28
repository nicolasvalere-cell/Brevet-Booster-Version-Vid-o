'use client'
import { useMemo } from 'react'
import { Icon, Bar } from './ui'
import { getLevel, getNextLevel, hueOf, splitTitle, splitSection, FUN_FACTS } from '../lib/gamification'

export default function Home({ user, sections, doneVideos, doneChapters, streak, xp, dueCount, exams, resume, daysLeft, prof, onNav, onResume, onOpenChapter }) {
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const doneCh = sections.reduce((a, s) => a + s.chapters.filter(c => doneChapters.has(c.id)).length, 0)
  const level = getLevel(xp), next = getNextLevel(xp)
  const hour = new Date().getHours()
  const hello = hour >= 5 && hour < 18 ? 'Bonjour' : 'Bonsoir'
  const fact = useMemo(() => FUN_FACTS[new Date().getDate() % FUN_FACTS.length], [])

  // Module en cours : celui de la prochaine vidéo, sinon le premier non terminé
  const curIdx = resume ? resume.sectionIndex : Math.max(0, sections.findIndex(s => s.chapters.some(c => !doneChapters.has(c.id))))
  const cur = sections[curIdx]
  const curHue = hueOf(curIdx)
  const curSt = cur ? splitSection(cur.title) : null
  const rt = resume ? splitTitle(resume.chapter.title) : null

  return (
    <main className="page">
      <section className="page-head">
        <div>
          <h1 className="h1">{hello} {user.first_name}, <em>{resume ? (resume.fresh ? 'on commence ?' : 'on continue ?') : 'bravo !'}</em></h1>
          <p>Brevet dans <b className="num" style={{ color: 'var(--tx)' }}>{daysLeft} jours</b> · <span className="num">{doneCh}/{totalCh}</span> chapitres terminés</p>
        </div>
      </section>

      {resume ? (
        <section className="resume-bar glass tint" style={{ '--h': curHue.h, '--hk': curHue.k }}>
          <button className="play-big" onClick={onResume} aria-label={`${resume.fresh ? 'Commencer' : 'Reprendre'} : ${resume.video.title}`}><Icon name="play" size={20} /></button>
          <div className="txt">
            <div className="eyebrow" style={{ color: curHue.k }}>{resume.fresh ? 'Pour bien démarrer' : 'Reprendre'} · {rt.num ? `chapitre ${rt.num}` : curSt?.tag} · vidéo {resume.vIdx + 1} sur {resume.vCount}</div>
            <b>{resume.video.title}</b>
            <span>{rt.title}{resume.video.duration_minutes > 0 ? ` · ${resume.video.duration_minutes} min` : ''}</span>
          </div>
          <div className="side">
            <span className="small mu num" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 80 }}><Bar value={resume.chapterDone} max={resume.vCount} color={curHue.k} /></span>{resume.chapterDone}/{resume.vCount}
            </span>
            <button className="btn" onClick={onResume}>{resume.fresh ? 'Commencer' : 'Continuer'}<Icon name="right" size={16} /></button>
          </div>
        </section>
      ) : (
        <section className="resume-bar glass tint" style={{ '--h': '#8FE3CF', '--hk': '#0F7A5C' }}>
          <span className="play-big" style={{ background: 'var(--ok)' }}><Icon name="trophy" size={22} /></span>
          <div className="txt"><div className="eyebrow" style={{ color: 'var(--ok)' }}>Programme terminé</div><b>Tu as vu toutes les vidéos.</b><span>Place à l'entraînement : examens blancs et flashcards.</span></div>
          <div className="side"><button className="btn" onClick={() => onNav('exams')}>Examens blancs<Icon name="right" size={16} /></button></div>
        </section>
      )}

      <section className="stats4" aria-label="Tes chiffres">
        <button className="stat-tile glass tint hover-lift" style={{ '--h': '#FFC2A1', '--hk': '#B5501F' }} onClick={() => onNav('progress')}>
          <span className="top"><span className="ico"><span className={`flame sm ${streak.current_streak ? '' : 'off'}`} /></span>Série en cours</span>
          <span className="v">{streak.current_streak || 0}<small> jour{(streak.current_streak || 0) > 1 ? 's' : ''}</small></span>
          <span className="s">Record : {streak.best_streak || 0} jour{(streak.best_streak || 0) > 1 ? 's' : ''}</span>
        </button>
        <button className="stat-tile glass tint hover-lift" style={{ '--h': '#8FE3CF', '--hk': '#0F7A5C' }} onClick={() => onNav('exams')}>
          <span className="top"><span className="ico"><Icon name="target" size={16} /></span>Examens blancs</span>
          <span className="v">{exams.done}<small>/{exams.total || 10}</small></span>
          <span className="s">{exams.nextLabel}</span>
        </button>
        <button className="stat-tile glass tint hover-lift" style={{ '--h': '#FFB3C7', '--hk': '#C2335F' }} onClick={() => onNav('flashcards')}>
          <span className="top"><span className="ico"><Icon name="cards" size={16} /></span>Flashcards du jour</span>
          <span className="v">{dueCount}</span>
          <span className="s">{dueCount ? `à revoir aujourd'hui` : 'Tout est à jour'}</span>
        </button>
        <button className="stat-tile glass tint hover-lift" style={{ '--h': '#C1B2F5', '--hk': '#6A4FD0' }} onClick={() => onNav('progress')}>
          <span className="top"><span className="ico"><Icon name="star" size={16} /></span>Niveau {level.level} · {level.name}</span>
          <span className="v">{xp}<small> XP</small></span>
          <Bar value={next ? xp - level.min : 1} max={next ? next.min - level.min : 1} color="#6A4FD0" />
        </button>
      </section>

      <section style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
          <h2 className="h2">Ton programme</h2>
          <button className="back" onClick={() => onNav('course')}>Tous les cours <Icon name="right" size={14} /></button>
        </div>
        <div className={`mods ${sections.length === 7 ? 'seven' : ''}`}>
          {sections.map((s, i) => {
            const st = splitSection(s.title), h = hueOf(i)
            const d = s.chapters.filter(c => doneChapters.has(c.id)).length
            return (
              <button key={s.id} className={`mod glass tint hover-lift ${i === curIdx ? 'cur' : ''}`} style={{ '--h': h.h, '--hk': h.k }} onClick={() => onNav('course', { sectionId: s.id })}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <span className="k">{st.num === '0' ? 'Intro' : String(st.num).padStart(2, '0')}</span>
                  {i === curIdx && <span className="status now">En cours</span>}
                </div>
                <div className="t">{st.title}</div>
                <div style={{ display: 'grid', gap: 6 }}><Bar value={d} max={s.chapters.length} /><span className="meta num">{d}/{s.chapters.length} chapitre{s.chapters.length > 1 ? 's' : ''}</span></div>
              </button>
            )
          })}
        </div>
      </section>

      {cur && (
        <section style={{ display: 'grid', gap: 12, '--h': curHue.h, '--hk': curHue.k }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div className="eyebrow" style={{ color: curHue.k }}>Module en cours · {curSt.tag}</div>
              <h2 className="h2" style={{ marginTop: 4 }}>{curSt.title}</h2>
            </div>
            <button className="back" onClick={() => onNav('course', { sectionId: cur.id })}>Voir le module <Icon name="right" size={14} /></button>
          </div>
          <div className="ch-grid">
            {cur.chapters.map(c => <ChapterCard key={c.id} c={c} doneVideos={doneVideos} done={doneChapters.has(c.id)} now={resume?.chapter.id === c.id} onClick={() => onOpenChapter(c.id)} />)}
          </div>
        </section>
      )}

      <section className={prof ? 'grid2' : ''}>
        {prof && (
          <div className="tile glass" style={{ minHeight: 0, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <span className="ava" style={{ width: 46, height: 46, fontSize: 16, background: 'linear-gradient(135deg,#2F67C9,#8FB8EE)' }}>{prof.first_name[0]}</span>
            <div style={{ flex: 1, minWidth: 0 }}><div className="lab mu">Ton professeur</div><div className="h3">{prof.first_name} {prof.last_name || ''}</div></div>
            {prof.whatsapp_url ? <a className="btn sm ghost" href={prof.whatsapp_url} target="_blank" rel="noreferrer"><Icon name="chat" size={15} />Écrire</a> : prof.phone ? <span className="small mu">{prof.phone}</span> : null}
          </div>
        )}
        <div className="tile glass" style={{ minHeight: 0, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <span className="ico" style={{ '--hk': '#9A5F00' }}><Icon name="sparkle" size={16} /></span>
          <p className="mu" style={{ flex: 1 }}><b style={{ color: 'var(--tx)' }}>Le savais-tu ? </b>{fact}</p>
        </div>
      </section>
    </main>
  )
}

// Carte chapitre partagée entre l'accueil et la page Cours
export function ChapterCard({ c, doneVideos, done, now, onClick }) {
  const t = splitTitle(c.title)
  const dv = c.videos.filter(v => doneVideos.has(v.id)).length
  const started = now || dv > 0
  return (
    <button className="ch-card glass tint hover-lift" onClick={onClick}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="n">{t.num || ''}</span>
        <span className={`status ${done ? 'ok' : started ? 'now' : ''}`}>{done ? 'Terminé' : started ? 'En cours' : 'À faire'}</span>
      </span>
      <span className="t">{t.title}</span>
      <span style={{ display: 'grid', gap: 6 }}>
        <Bar value={dv} max={c.videos.length || 1} />
        <span className="small mu num">{dv}/{c.videos.length} vidéo{c.videos.length > 1 ? 's' : ''} · 3 fiches</span>
      </span>
    </button>
  )
}
