'use client'
import { useEffect } from 'react'
import { Icon, Bar } from './ui'
import { ChapterCard } from './Home'
import { hueOf, splitTitle, splitSection, getVideoEmbed } from '../lib/gamification'

export function CourseIndex({ sections, doneVideos, doneChapters, focusSectionId, onOpenChapter }) {
  useEffect(() => {
    if (!focusSectionId) return
    const el = document.getElementById(`mod-${focusSectionId}`)
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }, [focusSectionId])
  const totalVids = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.length, 0), 0)
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)

  return (
    <main className="page">
      <section className="page-head">
        <div><h1 className="h1">Cours</h1><p className="num">{totalCh} chapitres · {totalVids} vidéos · 3 fiches PDF par chapitre</p></div>
      </section>

      {sections.map((s, i) => {
        const h = hueOf(i)
        const st = splitSection(s.title)
        const d = s.chapters.filter(c => doneChapters.has(c.id)).length
        return (
          <section key={s.id} id={`mod-${s.id}`} style={{ display: 'grid', gap: 12, '--h': h.h, '--hk': h.k, scrollMarginTop: 90 }}>
            <div className="sec-head glass tint">
              <span className="k">{st.num === '0' ? '00' : String(st.num).padStart(2, '0')}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="eyebrow" style={{ color: h.k }}>{st.tag}</div>
                <h2>{st.title}</h2>
              </div>
              <div style={{ width: 140, display: 'grid', gap: 6 }} className="small mu num">
                <Bar value={d} max={s.chapters.length} color={h.k} />{d}/{s.chapters.length} terminés
              </div>
            </div>
            <div className="ch-grid">
              {s.chapters.map(c => <ChapterCard key={c.id} c={c} doneVideos={doneVideos} done={doneChapters.has(c.id)} onClick={() => onOpenChapter(c.id)} />)}
            </div>
          </section>
        )
      })}
    </main>
  )
}

export function ChapterView({ section, sectionIndex, chapter, video, doneVideos, doneChapters, onSelectVideo, onToggleVideo, onToggleChapter, onOpenPdf, onBack, onPrev, onNext, hasPrev, hasNext }) {
  const h = hueOf(sectionIndex)
  const t = splitTitle(chapter.title)
  const st = splitSection(section.title)
  const embed = video ? getVideoEmbed(video.video_url) : null
  const vIdx = video ? chapter.videos.findIndex(v => v.id === video.id) : -1
  const isDone = video && doneVideos.has(video.id)
  const chDone = doneChapters.has(chapter.id)
  const docs = [
    { key: 'cours', label: 'Fiche de cours', url: chapter.pdf_url, cls: 'c1' },
    { key: 'exercices', label: 'Exercices', url: chapter.exercises_pdf_url, cls: 'c2' },
    { key: 'auto-eval', label: 'Auto-évaluation', url: chapter.eval_pdf_url, cls: 'c3' },
  ]

  return (
    <main className="page" style={{ '--h': h.h, '--hk': h.k }}>
      <div><button className="back" onClick={onBack}><Icon name="left" size={16} />Tous les cours</button></div>
      <section className="page-head" style={{ paddingTop: 0 }}>
        <div style={{ minWidth: 0 }}>
          <div className="eyebrow" style={{ color: h.k }}>{st.tag} · {st.title}</div>
          <h1 className="h1" style={{ marginTop: 6 }}>{t.num && <span style={{ color: h.k }}>{t.num}. </span>}{t.title}</h1>
        </div>
        <button className={`btn sm ${chDone ? 'ok' : 'ghost'}`} onClick={onToggleChapter}>
          <Icon name="check" size={15} stroke={2.6} />{chDone ? 'Chapitre terminé' : 'Marquer le chapitre terminé'}
        </button>
      </section>

      <div className="chapter">
        <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
          <div className="player">
            {!video ? <div className="empty"><div><b>Pas encore de vidéo ici.</b><br />Les fiches PDF sont disponibles en dessous.</div></div>
              : embed?.type === 'mp4' ? <video key={video.id} controls src={embed.url} />
              : embed ? <iframe key={video.id} src={embed.url} title={video.title} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              : <div className="empty"><div><b>Vidéo bientôt disponible.</b></div></div>}
          </div>
          {video && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <div className="small mu num">Vidéo {vIdx + 1} sur {chapter.videos.length}{video.duration_minutes > 0 ? ` · ${video.duration_minutes} min` : ''}</div>
                  <h2 className="h2" style={{ marginTop: 2 }}>{video.title}</h2>
                </div>
              </div>
              <div className="vnav">
                <button className="btn ghost" onClick={onPrev} disabled={!hasPrev}><Icon name="left" size={16} />Précédente</button>
                <button className={`btn ${isDone ? 'ok' : ''}`} onClick={onToggleVideo}><Icon name="check" size={16} stroke={2.6} />{isDone ? 'Vue' : "J'ai compris"}</button>
                <button className="btn ghost" onClick={onNext} disabled={!hasNext}>Suivante<Icon name="right" size={16} /></button>
              </div>
            </>
          )}
          <div style={{ display: 'grid', gap: 10 }}>
            <h3 className="h3">Fiches du chapitre</h3>
            <div className="docs">
              {docs.map(d => (
                <button key={d.key} className={`doc ${d.cls}`} disabled={!d.url} onClick={() => d.url && onOpenPdf(d.url, `${t.title} · ${d.label}`, d.key)}>
                  <em>PDF</em><b>{d.label}</b>
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="glass" style={{ display: 'grid' }} aria-label="Vidéos du chapitre">
          <div style={{ padding: '16px 18px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 className="h3">Vidéos</h3>
            <span className="small mu num">{chapter.videos.filter(v => doneVideos.has(v.id)).length}/{chapter.videos.length} vues</span>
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
