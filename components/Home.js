'use client'
import { Icon, Bar, Ring, CountUp } from './ui'
import { ModulePanel } from './Course'
import { hueOf, splitTitle, splitSection } from '../lib/gamification'

// Accueil en 3 temps : 1. reprendre la vidéo, 2. voir où on en est, 3. la suite du module en cours.
export default function Home({ user, sections, doneVideos, doneChapters, streak, exams, resume, daysLeft, onNav, onResume, onOpenChapter }) {
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const doneCh = sections.reduce((a, s) => a + s.chapters.filter(c => doneChapters.has(c.id)).length, 0)
  const hour = new Date().getHours()
  const hello = hour >= 5 && hour < 18 ? 'Bonjour' : 'Bonsoir'

  const curIdx = resume ? resume.sectionIndex : Math.max(0, sections.findIndex(s => s.chapters.some(c => !doneChapters.has(c.id))))
  const cur = sections[curIdx]
  const curSt = cur ? splitSection(cur.title) : null
  const rt = resume ? splitTitle(resume.chapter.title) : null
  const s = streak.current_streak || 0

  return (
    <main className="page rise">
      <section className="page-head">
        <div>
          <h1 className="h1">{hello} {user.first_name}, <em>{resume ? (resume.fresh ? 'on commence ?' : 'on continue ?') : 'bravo !'}</em></h1>
          <p>Brevet dans <b className="num">{daysLeft} jours</b>. Une vidéo par jour suffit pour avancer.</p>
        </div>
      </section>

      <section className="home-top">
        {resume ? (
          <div className="hero resume tilt">
            <span className="bignum" aria-hidden="true">{rt.num || ''}</span>
            <div className="txt">
              <span className="k">{resume.fresh ? 'Pour bien démarrer' : 'Reprendre là où tu en étais'} · {curSt?.num === '0' ? 'Bienvenue' : curSt?.tag}</span>
              <h2>{rt.title}</h2>
              <span className="sub">Vidéo {resume.vIdx + 1} sur {resume.vCount} · {resume.video.title}{resume.video.duration_minutes > 0 ? ` · ${resume.video.duration_minutes} min` : ''}</span>
              <div className="acts">
                <button className="btn lg" onClick={onResume}>{resume.fresh ? 'Commencer' : 'Continuer'}<Icon name="right" size={18} /></button>
                <span className="mini num"><Bar value={resume.chapterDone} max={resume.vCount} />{resume.chapterDone}/{resume.vCount} vues</span>
              </div>
            </div>
            <button className="playbtn" onClick={onResume} aria-label={`${resume.fresh ? 'Commencer' : 'Reprendre'} : ${resume.video.title}`}><Icon name="play" size={34} /></button>
          </div>
        ) : (
          <div className="hero resume">
            <div className="txt">
              <span className="k">Programme terminé</span>
              <h2>Tu as vu toutes les vidéos.</h2>
              <span className="sub">Place à l'entraînement : les examens blancs t'attendent.</span>
              <div className="acts"><button className="btn lg" onClick={() => onNav('exams')}>Examens blancs<Icon name="right" size={18} /></button></div>
            </div>
            <span className="playbtn" aria-hidden="true"><Icon name="trophy" size={34} /></span>
          </div>
        )}

        <div className="prog glass">
          <div className="prog-top">
            <Ring pct={totalCh ? (doneCh / totalCh) * 100 : 0} size={86} />
            <div>
              <div className="eyebrow">Ta progression</div>
              <b className="num"><CountUp value={doneCh} /> chapitres sur {totalCh}</b>
              <button className="back" style={{ padding: '4px 0 0' }} onClick={() => onNav('progress')}>Voir le détail <Icon name="right" size={13} /></button>
            </div>
          </div>
          <div className="prog-stats">
            <button className="pstat" onClick={() => onNav('progress')}>
              <span className="v num"><span className={`flame sm ${s ? '' : 'off'}`} /><CountUp value={s} /><small>jour{s > 1 ? 's' : ''}</small></span>
              <span className="l">de série</span>
            </button>
            <button className="pstat" onClick={() => onNav('exams')}>
              <span className="v num"><CountUp value={exams.done} /><small>/{exams.total || 10}</small></span>
              <span className="l">examens blancs</span>
            </button>
          </div>
        </div>
      </section>

      {cur && (
        <section style={{ display: 'grid', gap: 12 }}>
          <div className="sec-title">
            <h2>La suite de ton module</h2>
            <button className="back" onClick={() => onNav('course', { sectionId: cur.id })}>Tout le programme <Icon name="right" size={14} /></button>
          </div>
          <ModulePanel section={cur} index={curIdx} doneVideos={doneVideos} doneChapters={doneChapters} currentId={resume?.chapter.id} onOpenChapter={onOpenChapter} />
        </section>
      )}
    </main>
  )
}
