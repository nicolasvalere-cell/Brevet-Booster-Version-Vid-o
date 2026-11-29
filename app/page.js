'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, usernameToEmail } from '../lib/supabase'
import { XP_ACTIONS, getLevel, daysUntil, todayISO } from '../lib/gamification'
import Shell from '../components/Shell'
import Login from '../components/Login'
import Home from '../components/Home'
import { CourseIndex, ChapterView, PdfViewer } from '../components/Course'
import Flashcards from '../components/Flashcards'
import Exams, { examSummary, sortExams } from '../components/Exams'
import Games from '../components/Games'
import Progress from '../components/Progress'
import Admin from '../components/Admin'
import { Loader, Toast, XpPop, Confetti } from '../components/ui'

export default function App() {
  const [booting, setBooting] = useState(true)
  const [user, setUser] = useState(null)
  const [loginError, setLoginError] = useState('')

  const enter = useCallback(async authUser => {
    const { data: row } = await supabase.from('users').select('id, first_name, last_name, username, role, active, prof_id').eq('id', authUser.id).maybeSingle()
    if (!row) { await supabase.auth.signOut(); return 'Compte introuvable. Contacte ton professeur.' }
    if (row.role !== 'admin' && row.active === false) { await supabase.auth.signOut(); return 'Ce compte est désactivé. Contacte ton professeur.' }
    setUser(row)
    return ''
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) { const msg = await enter(data.session.user); if (msg) setLoginError(msg) }
      setBooting(false)
    })
  }, [enter])

  const login = async (username, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password })
    if (error) return /banned/i.test(error.message) ? 'Ce compte est désactivé. Contacte ton professeur.' : 'Identifiant ou mot de passe incorrect.'
    return enter(data.user)
  }
  const logout = async () => { await supabase.auth.signOut(); setUser(null) }

  if (booting) return <Loader />
  if (!user) return <Login onLogin={login} initialError={loginError} />
  if (user.role === 'admin') return <Admin user={user} onLogout={logout} />
  return <Student user={user} onLogout={logout} />
}

function Student({ user, onLogout }) {
  const [ready, setReady] = useState(false)
  const [sections, setSections] = useState([])
  const [settings, setSettings] = useState({})
  const [prof, setProf] = useState(null)
  const [doneVideos, setDoneVideos] = useState(new Set())
  const [videoDates, setVideoDates] = useState({})
  const [doneChapters, setDoneChapters] = useState(new Set())
  const [streak, setStreak] = useState({})
  const [xp, setXp] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [activeDays, setActiveDays] = useState([])
  const [dueCount, setDueCount] = useState(0)
  const [examNames, setExamNames] = useState([])
  const [examResults, setExamResults] = useState([])
  const [route, setRoute] = useState({ page: 'home' })
  const [toast, setToast] = useState(null)
  const [xpPop, setXpPop] = useState(null)
  const [party, setParty] = useState(0)
  const xpRef = useRef(0)
  const uid = user.id

  const say = useCallback(m => { setToast(m); setTimeout(() => setToast(null), 2400) }, [])
  const celebrate = useCallback(() => { setParty(Date.now()); setTimeout(() => setParty(0), 2600) }, [])

  // ── Chargement ──
  useEffect(() => { (async () => {
    const [se, ch, vi, st, vp, cp, sx, tt, fc, fm, qq, qr] = await Promise.all([
      supabase.from('sections').select('*').order('sort_order'),
      supabase.from('chapters').select('*').order('sort_order'),
      supabase.from('videos').select('*').order('sort_order'),
      supabase.from('settings').select('*'),
      supabase.from('video_progress').select('video_id, completed_at').eq('user_id', uid).eq('completed', true),
      supabase.from('chapter_progress').select('chapter_id').eq('user_id', uid).eq('completed', true),
      supabase.from('student_xp').select('total_xp').eq('user_id', uid).maybeSingle(),
      supabase.from('time_tracking').select('session_date, total_seconds').eq('user_id', uid),
      supabase.from('flashcards').select('id'),
      supabase.from('flashcard_mastery').select('flashcard_id, mastered, next_review').eq('user_id', uid),
      supabase.from('quiz_questions').select('exam_name'),
      supabase.from('quiz_results').select('*').eq('user_id', uid).order('completed_at', { ascending: false }),
    ])
    const vids = vi.data || []
    const chs = (ch.data || []).map(c => ({ ...c, videos: vids.filter(v => v.chapter_id === c.id) }))
    setSections((se.data || []).filter(s => s.type === 'formation').map(s => ({ ...s, chapters: chs.filter(c => c.section_id === s.id) })))
    const sm = {}; (st.data || []).forEach(s => { sm[s.key] = s.value }); setSettings(sm)
    setDoneVideos(new Set((vp.data || []).map(r => r.video_id)))
    const vd = {}; (vp.data || []).forEach(r => { vd[r.video_id] = r.completed_at }); setVideoDates(vd)
    setDoneChapters(new Set((cp.data || []).map(r => r.chapter_id)))
    xpRef.current = sx.data?.total_xp || 0; setXp(xpRef.current)
    setTotalTime((tt.data || []).reduce((a, r) => a + (r.total_seconds || 0), 0))
    setActiveDays((tt.data || []).filter(r => r.total_seconds > 0).map(r => r.session_date))
    const today = todayISO(); const mm = {}; (fm.data || []).forEach(r => { mm[r.flashcard_id] = r })
    setDueCount((fc.data || []).filter(c => { const m = mm[c.id]; return !m || !m.mastered || !m.next_review || m.next_review <= today }).length)
    setExamNames(sortExams((qq.data || []).map(r => r.exam_name)))
    setExamResults(qr.data || [])
    if (user.prof_id) { const { data: p } = await supabase.from('profs').select('*').eq('id', user.prof_id).maybeSingle(); setProf(p || null) }
    setReady(true)
  })() }, [uid, user.prof_id])

  // ── XP ──
  const earnXP = useCallback(async key => {
    const a = XP_ACTIONS[key]; if (!a) return
    xpRef.current += a.xp; setXp(xpRef.current)
    setXpPop({ ...a, t: Date.now() }); setTimeout(() => setXpPop(p => (p && Date.now() - p.t >= 2000 ? null : p)), 2100)
    try {
      await supabase.from('xp_history').insert({ user_id: uid, action: key, xp_earned: a.xp })
      const { data } = await supabase.from('student_xp').select('id, total_xp').eq('user_id', uid).maybeSingle()
      const total = (data?.total_xp || 0) + a.xp
      xpRef.current = Math.max(xpRef.current, total); setXp(xpRef.current)
      if (data) await supabase.from('student_xp').update({ total_xp: total, level: getLevel(total).level }).eq('id', data.id)
      else await supabase.from('student_xp').insert({ user_id: uid, total_xp: total, level: getLevel(total).level })
    } catch { /* l'XP affiché reste correct pour la session */ }
  }, [uid])

  // ── Série de jours (une fois par jour) ──
  const streakDone = useRef(false)
  useEffect(() => { if (streakDone.current) return; streakDone.current = true; (async () => {
    const today = todayISO(), now = new Date().toISOString()
    try {
      const { data: ex } = await supabase.from('student_streaks').select('*').eq('user_id', uid).maybeSingle()
      if (!ex) {
        const row = { user_id: uid, current_streak: 1, best_streak: 1, total_logins: 1, last_login: today, last_login_time: now }
        await supabase.from('student_streaks').insert(row); setStreak(row); return
      }
      if (ex.last_login === today) { setStreak(ex); await supabase.from('student_streaks').update({ last_login_time: now }).eq('id', ex.id); return }
      const yest = todayISO(-1)
      const cur = ex.last_login === yest ? (ex.current_streak || 0) + 1 : 1
      const row = { current_streak: cur, best_streak: Math.max(cur, ex.best_streak || 0), total_logins: (ex.total_logins || 0) + 1, last_login: today, last_login_time: now }
      await supabase.from('student_streaks').update(row).eq('id', ex.id)
      setStreak({ ...ex, ...row })
      if (cur > 1) earnXP('streak_day')
    } catch { setStreak({ current_streak: 0 }) }
  })() }, [uid, earnXP])

  // ── Temps de travail : ne compte que le temps actif ──
  // L'élève est actif s'il a bougé la souris, tapé, fait défiler ou touché l'écran dans les 2 dernières minutes,
  // ou s'il a cliqué dans le lecteur vidéo (il regarde une vidéo ; limité à 20 min sans autre geste).
  // Un seul onglet compte à la fois ; le temps est envoyé toutes les minutes et quand l'élève quitte la page.
  useEffect(() => {
    const TICK = 15, IDLE = 120000, VIDEO = 20 * 60000, KEY = 'bb-onglet-chrono'
    const tabId = Math.random().toString(36).slice(2)
    let lastAct = Date.now(), pending = 0, sending = false
    const act = () => { lastAct = Date.now() }
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart']
    events.forEach(e => window.addEventListener(e, act, { passive: true }))
    // Un seul onglet « chronomètre » : celui qui a pris la main récemment
    const leader = () => {
      try {
        const cur = JSON.parse(localStorage.getItem(KEY) || 'null')
        if (!cur || cur.id === tabId || Date.now() - cur.t > 3 * TICK * 1000) { localStorage.setItem(KEY, JSON.stringify({ id: tabId, t: Date.now() })); return true }
        return false
      } catch { return true }
    }
    const flush = async () => {
      if (sending || pending < 1) return
      sending = true
      const secs = pending, today = todayISO(); pending = 0
      try {
        const { data } = await supabase.from('time_tracking').select('id, total_seconds').eq('user_id', uid).eq('session_date', today).maybeSingle()
        if (data) await supabase.from('time_tracking').update({ total_seconds: data.total_seconds + secs, last_ping: new Date().toISOString() }).eq('id', data.id)
        else await supabase.from('time_tracking').insert({ user_id: uid, session_date: today, total_seconds: secs, last_ping: new Date().toISOString() })
        setTotalTime(t => t + secs)
        setActiveDays(a => a.includes(today) ? a : [...a, today])
      } catch { pending += secs } finally { sending = false }
    }
    const tick = () => {
      if (document.visibilityState !== 'visible' || !leader()) return
      const idle = Date.now() - lastAct, inVideo = document.activeElement?.tagName === 'IFRAME'
      if (idle < IDLE || (inVideo && idle < VIDEO)) pending += TICK
      if (pending >= 60) flush()
    }
    const leave = () => { if (document.visibilityState === 'hidden') flush() }
    const i = setInterval(tick, TICK * 1000)
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('pagehide', flush)
    return () => {
      clearInterval(i); flush()
      events.forEach(e => window.removeEventListener(e, act))
      document.removeEventListener('visibilitychange', leave); window.removeEventListener('pagehide', flush)
      try { if (JSON.parse(localStorage.getItem(KEY) || 'null')?.id === tabId) localStorage.removeItem(KEY) } catch {}
    }
  }, [uid])

  // ── Navigation ──
  const allChapters = useMemo(() => sections.flatMap((s, si) => s.chapters.map(c => ({ c, s, si }))), [sections])
  const flatVideos = useMemo(() => allChapters.flatMap(({ c }) => c.videos.map(v => ({ v, c }))), [allChapters])
  const nav = useCallback((page, params = {}) => { setRoute({ page, ...params }); window.scrollTo({ top: 0, behavior: 'smooth' }) }, [])
  const openChapter = useCallback((chapterId, videoId) => {
    const e = allChapters.find(x => x.c.id === chapterId); if (!e) return
    const v = videoId ? e.c.videos.find(x => x.id === videoId) : e.c.videos.find(x => !doneVideos.has(x.id)) || e.c.videos[0]
    nav('chapter', { chapterId, videoId: v?.id || null })
  }, [allChapters, doneVideos, nav])

  // Reprendre : la vidéo qui suit la dernière vue, sinon la première non vue
  const resume = useMemo(() => {
    if (!flatVideos.length) return null
    let start = 0, latest = null
    flatVideos.forEach((x, i) => { const d = videoDates[x.v.id]; if (d && doneVideos.has(x.v.id) && (!latest || d > latest)) { latest = d; start = i + 1 } })
    const pick = flatVideos.slice(start).find(x => !doneVideos.has(x.v.id)) || flatVideos.find(x => !doneVideos.has(x.v.id))
    if (!pick) return null
    const e = allChapters.find(x => x.c.id === pick.c.id)
    return { video: pick.v, chapter: pick.c, sectionIndex: e?.si ?? 0, vIdx: pick.c.videos.findIndex(v => v.id === pick.v.id), vCount: pick.c.videos.length, chapterDone: pick.c.videos.filter(v => doneVideos.has(v.id)).length, fresh: doneVideos.size === 0 }
  }, [flatVideos, videoDates, doneVideos, allChapters])

  // ── Actions de progression ──
  const completeChapter = useCallback(async chapterId => {
    setDoneChapters(s => new Set(s).add(chapterId))
    try {
      const { data } = await supabase.from('chapter_progress').select('id').eq('user_id', uid).eq('chapter_id', chapterId).maybeSingle()
      if (data) await supabase.from('chapter_progress').update({ completed: true }).eq('id', data.id)
      else await supabase.from('chapter_progress').insert({ user_id: uid, chapter_id: chapterId, completed: true })
    } catch { /* ignoré */ }
    earnXP('complete_chapter'); celebrate(); say('Chapitre terminé, bravo !')
  }, [uid, earnXP, celebrate, say])

  const toggleVideo = useCallback(async video => {
    if (doneVideos.has(video.id)) {
      setDoneVideos(s => { const n = new Set(s); n.delete(video.id); return n })
      await supabase.from('video_progress').delete().eq('user_id', uid).eq('video_id', video.id)
      return
    }
    const next = new Set(doneVideos).add(video.id)
    setDoneVideos(next); setVideoDates(d => ({ ...d, [video.id]: new Date().toISOString() }))
    try {
      const { data } = await supabase.from('video_progress').select('id').eq('user_id', uid).eq('video_id', video.id).maybeSingle()
      if (data) await supabase.from('video_progress').update({ completed: true, completed_at: new Date().toISOString() }).eq('id', data.id)
      else await supabase.from('video_progress').insert({ user_id: uid, video_id: video.id, completed: true, completed_at: new Date().toISOString() })
    } catch { /* ignoré */ }
    earnXP('watch_video')
    const ch = allChapters.find(x => x.c.videos.some(v => v.id === video.id))?.c
    if (ch && !doneChapters.has(ch.id) && ch.videos.every(v => next.has(v.id))) completeChapter(ch.id)
  }, [doneVideos, doneChapters, uid, earnXP, allChapters, completeChapter])

  const toggleChapter = useCallback(async chapterId => {
    if (doneChapters.has(chapterId)) {
      setDoneChapters(s => { const n = new Set(s); n.delete(chapterId); return n })
      await supabase.from('chapter_progress').delete().eq('user_id', uid).eq('chapter_id', chapterId)
    } else completeChapter(chapterId)
  }, [doneChapters, uid, completeChapter])

  const openPdf = useCallback((url, title, type) => {
    supabase.from('pdf_clicks').insert({ user_id: uid, pdf_type: type, chapter_title: title }).then(() => {}, () => {})
    earnXP('open_pdf')
    setRoute(r => ({ page: 'pdf', url, title, from: r }))
    window.scrollTo({ top: 0 })
  }, [uid, earnXP])

  const onExamResults = useCallback(r => setExamResults(r), [])
  const onDue = useCallback(n => setDueCount(n), [])

  if (!ready) return <Loader />

  const daysLeft = daysUntil(settings.brevet_date)
  const exams = examSummary(examNames, examResults)
  let content = null
  const p = route.page
  if (p === 'home') content = <Home user={user} sections={sections} doneVideos={doneVideos} doneChapters={doneChapters} streak={streak} xp={xp} dueCount={dueCount} exams={exams} resume={resume} daysLeft={daysLeft} prof={prof} onNav={nav} onResume={() => resume && openChapter(resume.chapter.id, resume.video.id)} onOpenChapter={(id, vid) => openChapter(id, vid)} />
  else if (p === 'course') content = <CourseIndex key={route.sectionId || 'all'} sections={sections} doneVideos={doneVideos} doneChapters={doneChapters} focusSectionId={route.sectionId} currentSectionIndex={resume?.sectionIndex ?? 0} currentChapterId={resume?.chapter.id} onOpenChapter={id => openChapter(id)} />
  else if (p === 'chapter') {
    const e = allChapters.find(x => x.c.id === route.chapterId)
    if (e) {
      const video = e.c.videos.find(v => v.id === route.videoId) || null
      const fi = video ? flatVideos.findIndex(x => x.v.id === video.id) : -1
      const go = d => { const t = flatVideos[fi + d]; if (t) nav('chapter', { chapterId: t.c.id, videoId: t.v.id }) }
      const nx = allChapters[allChapters.findIndex(x => x.c.id === e.c.id) + 1]
      content = <ChapterView section={e.s} sectionIndex={e.si} chapter={e.c} video={video} doneVideos={doneVideos} doneChapters={doneChapters}
        nextChapter={nx ? { chapter: nx.c, sectionIndex: nx.si } : null} onOpenChapter={id => openChapter(id)}
        onSelectVideo={vid => nav('chapter', { chapterId: e.c.id, videoId: vid })} onToggleVideo={() => video && toggleVideo(video)} onToggleChapter={() => toggleChapter(e.c.id)}
        onOpenPdf={openPdf} onBack={() => nav('course', { sectionId: e.s.id })} onPrev={() => go(-1)} onNext={() => go(1)} hasPrev={fi > 0} hasNext={fi >= 0 && fi < flatVideos.length - 1} />
    }
  }
  else if (p === 'pdf') content = <PdfViewer url={route.url} title={route.title} onBack={() => setRoute(route.from || { page: 'course' })} />
  else if (p === 'flashcards') content = <Flashcards userId={uid} onDueChange={onDue} onCelebrate={celebrate} />
  else if (p === 'exams') content = <Exams userId={uid} earnXP={earnXP} onResultsChange={onExamResults} onCelebrate={celebrate} />
  else if (p === 'games') content = <Games userId={uid} earnXP={earnXP} onCelebrate={celebrate} />
  else if (p === 'progress') content = <Progress sections={sections} doneVideos={doneVideos} doneChapters={doneChapters} xp={xp} streak={streak} totalTime={totalTime} exams={exams} videoDates={videoDates} activeDays={activeDays} brevetDate={settings.brevet_date} daysLeft={daysLeft} />

  return (
    <Shell user={user} page={p} onNav={id => nav(id)} onLogout={onLogout} prof={prof} >
      {content || <main className="page"><p className="mu">Page introuvable.</p></main>}
      {toast && <Toast message={toast} />}
      {xpPop && <XpPop key={xpPop.t} xp={xpPop.xp} label={xpPop.label} />}
      {party ? <Confetti seed={party} /> : null}
    </Shell>
  )
}
