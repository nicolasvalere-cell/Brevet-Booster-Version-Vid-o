'use client'
import { useEffect } from 'react'
import { Icon, Bar, Ring } from './ui'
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
          <h1>{t.num && <span style={{ color: h.k }}>{t.num}. </span>}{t.title}</h1>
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
