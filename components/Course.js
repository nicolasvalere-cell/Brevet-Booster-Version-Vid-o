'use client'
import { useState } from 'react'
import { Icon, Ring } from './ui'
import Orbit from './Orbit'
import { hueOf, splitTitle, splitSection, getVideoEmbed } from '../lib/gamification'

// Programme : l'orbite des modules en haut, la liste des chapitres du module choisi en dessous.
export function CourseIndex({ sections, doneVideos, doneChapters, focusSectionId, currentSectionIndex = 0, currentChapterId, onOpenChapter }) {
  const start = Math.max(0, focusSectionId ? sections.findIndex(s => s.id === focusSectionId) : currentSectionIndex)
  const [sel, setSel] = useState(start)
  const totalVids = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.length, 0), 0)
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const s = sections[sel]

  return (
    <main className="page">
      <section className="page-head">
        <div><h1 className="h1">Ton programme</h1><p className="num">{sections.length} modules · {totalCh} chapitres · {totalVids} vidéos. Choisis un module, puis un chapitre.</p></div>
      </section>
      {sections.length > 0 && <Orbit sections={sections} doneChapters={doneChapters} selected={sel} onSelect={setSel} />}
      {s && <ModulePanel key={s.id} section={s} index={sel} doneVideos={doneVideos} doneChapters={doneChapters} currentId={currentChapterId} onOpenChapter={onOpenChapter} />}
    </main>
  )
}

// Carte blanche d'un module : titre, anneau d'avancement, puis une ligne par chapitre
export function ModulePanel({ section, index, doneVideos, doneChapters, currentId, onOpenChapter }) {
  const h = hueOf(index), st = splitSection(section.title)
  const d = section.chapters.filter(c => doneChapters.has(c.id)).length
  return (
    <section className="panel glass rise" style={{ '--h': h.h, '--hk': h.k }}>
      <div className="panel-head">
        <div className="tt">
          <div className="eyebrow" style={{ color: h.k }}>{st.num === '0' ? 'Bienvenue' : st.tag}</div>
          <h2>{st.title}</h2>
        </div>
        <Ring pct={section.chapters.length ? (d / section.chapters.length) * 100 : 0} size={64} a={h.k} b={h.h}><span style={{ fontSize: 14 }}>{d}/{section.chapters.length}</span></Ring>
      </div>
      {section.chapters.map(c => {
        const t = splitTitle(c.title)
        const dv = c.videos.filter(v => doneVideos.has(v.id)).length
        const done = doneChapters.has(c.id), cur = !done && (c.id === currentId || (!currentId && dv > 0))
        const nDocs = [c.pdf_url, c.exercises_pdf_url, c.eval_pdf_url].filter(Boolean).length
        return (
          <button key={c.id} className={`chrow ${done ? 'done' : ''} ${cur ? 'cur' : ''}`} onClick={() => onOpenChapter(c.id)}>
            <span className="n">{done ? <Icon name="check" size={16} stroke={3} /> : t.num || <Icon name="sparkle" size={15} />}</span>
            <span style={{ minWidth: 0 }}>
              <span className="t">{t.title}</span>
              <span className="s num">{dv}/{c.videos.length} vidéo{c.videos.length > 1 ? 's' : ''}{nDocs ? ` · ${nDocs} fiche${nDocs > 1 ? 's' : ''}` : ''}</span>
            </span>
            <span className="st">{done ? <><Icon name="check" size={13} stroke={3} /><span>Terminé</span></> : cur ? <><Icon name="play" size={11} /><span>Continuer</span></> : <><span>Commencer</span><Icon name="right" size={14} /></>}</span>
          </button>
        )
      })}
    </section>
  )
}

export function ChapterView({ section, sectionIndex, chapter, video, doneVideos, doneChapters, nextChapter, onOpenChapter, onSelectVideo, onToggleVideo, onToggleChapter, onOpenPdf, onBack, onPrev, onNext, hasPrev, hasNext }) {
  const h = hueOf(sectionIndex)
  const t = splitTitle(chapter.title)
  const st = splitSection(section.title)
  const embed = video ? getVideoEmbed(video.video_url) : null
  const vIdx = video ? chapter.videos.findIndex(v => v.id === video.id) : -1
  const isDone = video && doneVideos.has(video.id)
  const chDone = doneChapters.has(chapter.id)
  const seen = chapter.videos.filter(v => doneVideos.has(v.id)).length
  const docs = [
    { key: 'cours', label: 'Fiche de cours', hint: "L'essentiel à retenir", url: chapter.pdf_url, icon: 'book', k: '#2F67C9' },
    { key: 'exercices', label: 'Exercices', hint: "Pour t'entraîner", url: chapter.exercises_pdf_url, icon: 'pencil', k: '#9A5F00' },
    { key: 'auto-eval', label: 'Auto-évaluation', hint: 'Pour vérifier que tu as compris', url: chapter.eval_pdf_url, icon: 'target', k: '#0F7A5C' },
  ].filter(d => d.url)
  const nt = nextChapter ? splitTitle(nextChapter.chapter.title) : null
  const nh = nextChapter ? hueOf(nextChapter.sectionIndex) : null
  // Bouton principal : valide la vidéo puis enchaîne (vidéo suivante du chapitre, sinon chapitre suivant)
  const nextInChapter = vIdx >= 0 ? chapter.videos[vIdx + 1] : null
  const mainLabel = !isDone
    ? (nextInChapter ? "J'ai compris, vidéo suivante" : "J'ai compris")
    : (nextInChapter ? 'Vidéo suivante' : nextChapter ? 'Chapitre suivant' : 'Chapitre terminé')
  const understood = () => {
    if (!isDone) onToggleVideo()
    if (nextInChapter) onSelectVideo(nextInChapter.id)
    else if (isDone && nextChapter) onOpenChapter(nextChapter.chapter.id)
  }

  return (
    <main className="page" style={{ '--h': h.h, '--hk': h.k }}>
      <header className="ch-head">
        <div style={{ minWidth: 0, display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button className="back" onClick={onBack} style={{ padding: 0 }}><Icon name="left" size={16} />Cours</button>
            <span className="modchip">{st.num === '0' ? 'Bienvenue' : `${st.tag} · ${st.title}`}</span>
          </div>
          <h1>{t.num && <span style={{ color: h.h }}>{t.num}. </span>}{t.title}</h1>
        </div>
      </header>

      <div className="chapter">
        <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
          <div className="player">
            {!video ? <div className="empty"><div><b>Pas encore de vidéo ici.</b><br />Les fiches sont disponibles à droite.</div></div>
              : embed?.type === 'mp4' ? <video key={video.id} controls src={embed.url} />
              : embed ? <iframe key={video.id} src={embed.url} title={video.title} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              : <div className="empty"><div><b>Vidéo bientôt disponible.</b></div></div>}
          </div>

          {video && (
            <section className="now-card glass tint">
              <div className="now-top">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="eyebrow" style={{ color: h.k }}>Vidéo {vIdx + 1} sur {chapter.videos.length}{video.duration_minutes > 0 ? ` · ${video.duration_minutes} min` : ''}</div>
                  <h2>{video.title}</h2>
                </div>
                {isDone && <button className="seen-pill" onClick={onToggleVideo} title="Retirer « vue »"><Icon name="check" size={13} stroke={3} />Vue</button>}
              </div>
              <div className="segs" role="list" aria-label="Vidéos du chapitre">
                {chapter.videos.map((v, i) => (
                  <button key={v.id} role="listitem" className={`seg ${doneVideos.has(v.id) ? 'done' : ''} ${v.id === video.id ? 'now' : ''}`} onClick={() => onSelectVideo(v.id)} title={`${i + 1}. ${v.title}`} aria-label={`Vidéo ${i + 1} : ${v.title}`} />
                ))}
              </div>
              <div className="now-acts">
                <button className="iconbtn big" onClick={onPrev} disabled={!hasPrev} aria-label="Vidéo précédente" title="Vidéo précédente"><Icon name="left" size={18} /></button>
                <button className="btn main" onClick={understood}>
                  {!isDone && <Icon name="check" size={16} stroke={2.6} />}
                  <span className="lbl-long">{mainLabel}</span>
                  <span className="lbl-short">{!isDone ? "J'ai compris" : nextInChapter ? 'Suivante' : nextChapter ? 'Chapitre suivant' : 'Terminé'}</span>
                  {(nextInChapter || nextChapter) && <Icon name="right" size={16} />}
                </button>
                <button className="iconbtn big" onClick={onNext} disabled={!hasNext} aria-label="Vidéo suivante" title="Vidéo suivante"><Icon name="right" size={18} /></button>
              </div>
            </section>
          )}

          {nextChapter && (
            <button className="next-ch glass tint hover-lift" style={{ '--h': nh.h, '--hk': nh.k }} onClick={() => onOpenChapter(nextChapter.chapter.id)}>
              <span className="nn">{nt.num || <Icon name="sparkle" size={18} />}</span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <span className="eyebrow" style={{ color: nh.k }}>Chapitre suivant</span>
                <b>{nt.title}</b>
                <span className="small mu">{nextChapter.chapter.videos.length} vidéos · {[nextChapter.chapter.pdf_url, nextChapter.chapter.exercises_pdf_url, nextChapter.chapter.eval_pdf_url].filter(Boolean).length} fiches</span>
              </span>
              <Icon name="right" size={20} />
            </button>
          )}
        </div>

        <aside className="side glass" aria-label="Ce chapitre">
          <div className="side-head tint">
            <Ring pct={chapter.videos.length ? (seen / chapter.videos.length) * 100 : 0} size={58} a={h.k} b={h.h}>{seen}<small>/{chapter.videos.length}</small></Ring>
            <div><b>Ce chapitre</b><span className="small mu">{chDone ? 'Terminé, bravo !' : `${seen} vidéo${seen > 1 ? 's' : ''} vue${seen > 1 ? 's' : ''} sur ${chapter.videos.length}`}</span></div>
          </div>

          <div className="eps">
            {chapter.videos.map((v, i) => {
              const d = doneVideos.has(v.id), now = video?.id === v.id
              return (
                <button key={v.id} className={`ep ${d ? 'done' : ''} ${now ? 'now' : ''}`} onClick={() => onSelectVideo(v.id)} aria-current={now ? 'true' : undefined}>
                  <span className="n">{now ? <Icon name="play" size={11} /> : d ? <Icon name="check" size={13} stroke={3} /> : i + 1}</span>
                  <span style={{ fontWeight: now ? 700 : 500 }}>{v.title}</span>
                  <span className="d num">{v.duration_minutes > 0 ? `${v.duration_minutes} min` : ''}</span>
                </button>
              )
            })}
            {!chapter.videos.length && <p className="small mu" style={{ padding: 12 }}>Aucune vidéo pour ce chapitre.</p>}
          </div>

          {docs.length > 0 && (
            <div className="side-sec">
              <div className="side-title">Fiches du chapitre</div>
              <div className="doc-tiles">
                {docs.map(d => (
                  <button key={d.key} className={`doc-tile ${d.key}`} onClick={() => onOpenPdf(d.url, `${t.title} · ${d.label}`, d.key)} title={d.hint}>
                    <span className="ico"><Icon name={d.icon} size={16} /></span>
                    <b>{d.label}</b>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="side-sec">
            <button className={`btn block ${chDone ? 'ok' : 'ghost'}`} onClick={onToggleChapter}>
              <Icon name="check" size={15} stroke={2.6} />{chDone ? 'Chapitre terminé' : 'Marquer le chapitre terminé'}
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}


// Les liens Google Docs / Drive « edit » ou « view » refusent l'affichage intégré : on passe par « preview ».
function embeddable(url) {
  const u = String(url || '')
  if (/docs\.google\.com\/(document|presentation|spreadsheets)\/d\//.test(u) || /drive\.google\.com\/file\/d\//.test(u)) {
    return u.replace(/\/(edit|view|pub)([/?#].*)?$/, '/preview').replace(/\/d\/([^/?#]+)(?:[?#].*)?$/, '/d/$1/preview')
  }
  return /\.pdf($|[?#])/i.test(u) ? `${u.split('#')[0]}#toolbar=1&view=FitH` : u
}

export function PdfViewer({ url, title, onBack }) {
  return (
    <main className="page">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <button className="back" onClick={onBack}><Icon name="left" size={16} />Retour au chapitre</button>
        <a className="btn sm ghost" href={url} target="_blank" rel="noreferrer"><Icon name="external" size={15} />Ouvrir en plein écran</a>
      </div>
      <h1 className="h2">{title}</h1>
      <div className="pdf-frame glass"><iframe src={embeddable(url)} title={title} /></div>
    </main>
  )
}
