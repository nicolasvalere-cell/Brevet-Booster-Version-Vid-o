'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import Shell from './Shell'
import { Icon, Bar, Modal, Field, Toast } from './ui'
import { getLevel, fmtTime, splitSection } from '../lib/gamification'

const NAV = [
  { id: 'dash', label: 'Tableau de bord', short: 'Accueil', icon: 'grid' },
  { id: 'students', label: 'Élèves', icon: 'users' },
  { id: 'progress', label: 'Suivi', icon: 'chart' },
  { id: 'content', label: 'Contenu', icon: 'book' },
  { id: 'profs', label: 'Profs', icon: 'user' },
]
const ago = d => {
  if (!d) return '—'
  const df = Math.floor((new Date() - new Date(d)) / 86400000)
  return df <= 0 ? "Aujourd'hui" : df === 1 ? 'Hier' : df < 7 ? `Il y a ${df} j` : new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}
const rpcError = e => e?.message || 'Une erreur est survenue. Réessaie.'

export default function Admin({ user, onLogout }) {
  const [page, setPage] = useState('dash')
  const [students, setStudents] = useState([])
  const [profs, setProfs] = useState([])
  const [sections, setSections] = useState([])
  const [toast, setToast] = useState(null)
  const [profile, setProfile] = useState(null)
  const say = useCallback(m => { setToast(m); setTimeout(() => setToast(null), 2400) }, [])

  const load = useCallback(async () => {
    const [st, pr, se, ch, vi] = await Promise.all([
      supabase.from('users').select('id, first_name, last_name, username, role, active, prof_id, created_at').eq('role', 'student').order('created_at'),
      supabase.from('profs').select('*').order('created_at'),
      supabase.from('sections').select('*').order('sort_order'),
      supabase.from('chapters').select('*').order('sort_order'),
      supabase.from('videos').select('*').order('sort_order'),
    ])
    setStudents(st.data || []); setProfs(pr.data || [])
    const vids = vi.data || []
    const chs = (ch.data || []).map(c => ({ ...c, videos: vids.filter(v => v.chapter_id === c.id) }))
    setSections((se.data || []).filter(s => s.type === 'formation').map(s => ({ ...s, chapters: chs.filter(c => c.section_id === s.id) })))
  }, [])
  useEffect(() => { load() }, [load])

  return (
    <Shell user={user} page={page} onNav={id => { setProfile(null); setPage(id) }} onLogout={onLogout} nav={NAV}>
      {profile ? <StudentProfile student={profile} sections={sections} onBack={() => setProfile(null)} />
        : page === 'dash' ? <Dashboard students={students} sections={sections} onOpen={setProfile} />
        : page === 'students' ? <Students students={students} profs={profs} reload={load} say={say} />
        : page === 'progress' ? <Tracking students={students} sections={sections} onOpen={setProfile} />
        : page === 'content' ? <Content sections={sections} reload={load} say={say} />
        : <Profs profs={profs} students={students} reload={load} say={say} />}
      {toast && <Toast message={toast} />}
    </Shell>
  )
}

// ═══ Tableau de bord ═══
function Dashboard({ students, sections, onOpen }) {
  const [vp, setVp] = useState([]); const [streaks, setStreaks] = useState([])
  useEffect(() => { (async () => {
    const [a, b] = await Promise.all([supabase.from('video_progress').select('video_id, user_id, completed_at'), supabase.from('student_streaks').select('*')])
    setVp(a.data || []); setStreaks(b.data || [])
  })() }, [])
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const totalV = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.length, 0), 0)
  const active = students.filter(s => s.active)
  const week = Date.now() - 7 * 86400000
  const thisWeek = vp.filter(v => v.completed_at && new Date(v.completed_at) > week).length
  const inactive = active.filter(s => { const st = streaks.find(x => x.user_id === s.id); return !st?.last_login || (Date.now() - new Date(st.last_login)) / 86400000 >= 3 })
  const views = {}; vp.forEach(v => { views[v.video_id] = (views[v.video_id] || 0) + 1 })
  const top = sections.flatMap(s => s.chapters.map(c => ({ c, s, n: c.videos.reduce((a, v) => a + (views[v.id] || 0), 0) }))).sort((a, b) => b.n - a.n).slice(0, 5)

  return (
    <main className="page">
      <section className="page-head"><div><h1 className="h1">Tableau de bord</h1><p>Vue d'ensemble de tes élèves.</p></div></section>
      <section className="grid4">
        <div className="stat glass"><b className="num">{active.length}</b><span>élèves actifs</span></div>
        <div className="stat glass"><b className="num">{thisWeek}</b><span>vidéos vues cette semaine</span></div>
        <div className="stat glass"><b className="num">{totalCh}</b><span>chapitres · {totalV} vidéos</span></div>
        <div className="stat glass" style={{ background: inactive.length ? 'var(--bad-bg)' : undefined }}><b className="num" style={{ color: inactive.length ? 'var(--bad)' : undefined }}>{inactive.length}</b><span>sans connexion depuis 3 jours</span></div>
      </section>
      <section className="grid2">
        <div className="glass" style={{ padding: 8 }}>
          <h2 className="h3" style={{ padding: '12px 14px 4px' }}>À relancer</h2>
          <div className="rows">
            {inactive.map(s => { const st = streaks.find(x => x.user_id === s.id); return (
              <button key={s.id} className="row" style={{ width: '100%', textAlign: 'left' }} onClick={() => onOpen(s)}>
                <b>{s.first_name} {s.last_name || ''}</b><span className="pill bad">Dernière connexion : {ago(st?.last_login)}</span>
              </button>) })}
            {!inactive.length && <p className="mu small" style={{ padding: 14 }}>Tout le monde s'est connecté récemment.</p>}
          </div>
        </div>
        <div className="glass" style={{ padding: 8 }}>
          <h2 className="h3" style={{ padding: '12px 14px 4px' }}>Chapitres les plus regardés</h2>
          <div className="rows">
            {top.map(({ c, s, n }, i) => (
              <div key={c.id} className="row"><span style={{ minWidth: 0 }}><b className="num">{i + 1}.</b> {c.title}<br /><span className="small mu">{splitSection(s.title).title}</span></span><b className="num">{n} vues</b></div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

// ═══ Élèves ═══
function Students({ students, profs, reload, say }) {
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ first: '', last: '', username: '', password: '', prof: '' })
  const [pw, setPw] = useState(null)
  const [newPw, setNewPw] = useState('')
  const [del, setDel] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')

  const create = async () => {
    setErr('')
    const { error } = await supabase.rpc('admin_create_student', { p_first: f.first, p_last: f.last, p_username: f.username, p_password: f.password, p_prof: f.prof || null })
    if (error) { setErr(rpcError(error)); return }
    setAdd(false); setF({ first: '', last: '', username: '', password: '', prof: '' }); say('Élève ajouté'); reload()
  }
  const savePw = async () => {
    setErr('')
    const { error } = await supabase.rpc('admin_set_password', { p_id: pw.id, p_password: newPw })
    if (error) { setErr(rpcError(error)); return }
    setPw(null); setNewPw(''); say('Mot de passe modifié')
  }
  const toggle = async s => {
    const { error } = await supabase.rpc('admin_set_active', { p_id: s.id, p_active: !s.active })
    if (error) { say(rpcError(error)); return }
    say(s.active ? 'Compte désactivé' : 'Compte réactivé'); reload()
  }
  const remove = async () => {
    const { error } = await supabase.rpc('admin_delete_user', { p_id: del.id })
    if (error) { say(rpcError(error)); return }
    setDel(null); say('Élève supprimé'); reload()
  }
  const shown = students.filter(s => `${s.first_name} ${s.last_name || ''} ${s.username}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <main className="page">
      <section className="page-head">
        <div><h1 className="h1">Élèves</h1><p>{students.length} comptes · les mots de passe sont chiffrés et ne s'affichent plus.</p></div>
        <button className="btn" onClick={() => { setErr(''); setAdd(true) }}><Icon name="plus" size={16} />Ajouter un élève</button>
      </section>
      <input className="input" placeholder="Rechercher un élève" value={q} onChange={e => setQ(e.target.value)} aria-label="Rechercher un élève" style={{ maxWidth: 360 }} />
      <section className="glass" style={{ padding: 6 }}>
        <div className="rows">
          {shown.map(s => (
            <div key={s.id} className="row">
              <span style={{ minWidth: 0 }}><b>{s.first_name} {s.last_name || ''}</b><span className="small mu" style={{ marginLeft: 8 }}>@{s.username}</span>{s.prof_id && <span className="small mu"> · prof : {profs.find(p => p.id === s.prof_id)?.first_name || '?'}</span>}</span>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button className={`pill ${s.active ? 'ok' : 'bad'}`} onClick={() => toggle(s)} title="Changer le statut">{s.active ? 'Actif' : 'Désactivé'}</button>
                <button className="iconbtn" onClick={() => { setErr(''); setNewPw(''); setPw(s) }} aria-label={`Nouveau mot de passe pour ${s.first_name}`} title="Nouveau mot de passe"><Icon name="key" size={16} /></button>
                <button className="iconbtn" onClick={() => setDel(s)} aria-label={`Supprimer ${s.first_name}`} title="Supprimer"><Icon name="trash" size={16} /></button>
              </span>
            </div>
          ))}
          {!shown.length && <p className="mu small" style={{ padding: 14 }}>Aucun élève trouvé.</p>}
        </div>
      </section>

      {add && <Modal title="Nouvel élève" onClose={() => setAdd(false)}>
        {err && <div className="err">{err}</div>}
        <div className="grid2"><Field id="s-first" label="Prénom" value={f.first} onChange={e => setF({ ...f, first: e.target.value })} placeholder="Yasmine" /><Field id="s-last" label="Nom" value={f.last} onChange={e => setF({ ...f, last: e.target.value })} placeholder="B." /></div>
        <Field id="s-user" label="Identifiant de connexion" value={f.username} onChange={e => setF({ ...f, username: e.target.value })} placeholder="yasmine" autoCapitalize="none" />
        <Field id="s-pass" label="Mot de passe (6 caractères minimum)" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} placeholder="brevet2027" />
        <div className="field"><label htmlFor="s-prof">Professeur</label><select id="s-prof" className="input" value={f.prof} onChange={e => setF({ ...f, prof: e.target.value })}><option value="">Aucun</option>{profs.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name || ''}</option>)}</select></div>
        <p className="small mu">Note l'identifiant et le mot de passe pour les transmettre à l'élève : ils ne seront plus affichés ensuite.</p>
        <div className="modal-actions"><button className="btn ghost sm" onClick={() => setAdd(false)}>Annuler</button><button className="btn sm" onClick={create}>Créer le compte</button></div>
      </Modal>}

      {pw && <Modal title={`Nouveau mot de passe · ${pw.first_name}`} onClose={() => setPw(null)}>
        {err && <div className="err">{err}</div>}
        <Field id="s-newpw" label="Nouveau mot de passe (6 caractères minimum)" value={newPw} onChange={e => setNewPw(e.target.value)} autoFocus />
        <p className="small mu">L'identifiant reste « {pw.username} ».</p>
        <div className="modal-actions"><button className="btn ghost sm" onClick={() => setPw(null)}>Annuler</button><button className="btn sm" onClick={savePw}>Enregistrer</button></div>
      </Modal>}

      {del && <Modal title="Supprimer cet élève ?" onClose={() => setDel(null)}>
        <p><b>{del.first_name} {del.last_name || ''}</b> et toute sa progression seront supprimés définitivement. Pour simplement bloquer l'accès, désactive plutôt le compte.</p>
        <div className="modal-actions"><button className="btn ghost sm" onClick={() => setDel(null)}>Annuler</button><button className="btn sm" style={{ background: 'var(--bad)' }} onClick={remove}>Supprimer définitivement</button></div>
      </Modal>}
    </main>
  )
}

// ═══ Suivi ═══
function Tracking({ students, sections, onOpen }) {
  const [d, setD] = useState({ cp: [], st: [], pc: [], xp: [], tt: [] })
  useEffect(() => { (async () => {
    const [cp, st, pc, xp, tt] = await Promise.all([
      supabase.from('chapter_progress').select('user_id, chapter_id').eq('completed', true),
      supabase.from('student_streaks').select('*'),
      supabase.from('pdf_clicks').select('user_id'),
      supabase.from('student_xp').select('user_id, total_xp'),
      supabase.from('time_tracking').select('user_id, total_seconds'),
    ])
    setD({ cp: cp.data || [], st: st.data || [], pc: pc.data || [], xp: xp.data || [], tt: tt.data || [] })
  })() }, [])
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const rows = useMemo(() => students.map(s => {
    const ch = d.cp.filter(r => r.user_id === s.id).length
    const st = d.st.find(r => r.user_id === s.id)
    return { s, pct: totalCh ? Math.round((ch / totalCh) * 100) : 0, st, pdf: d.pc.filter(r => r.user_id === s.id).length, xp: d.xp.find(r => r.user_id === s.id)?.total_xp || 0, time: d.tt.filter(r => r.user_id === s.id).reduce((a, r) => a + (r.total_seconds || 0), 0), late: !st?.last_login || (Date.now() - new Date(st.last_login)) / 86400000 >= 3 }
  }), [students, d, totalCh])

  return (
    <main className="page">
      <section className="page-head"><div><h1 className="h1">Suivi des élèves</h1><p>Clique sur un élève pour voir sa fiche détaillée.</p></div></section>
      <section className="glass table-wrap">
        <table className="t">
          <thead><tr><th>Élève</th><th>Programme</th><th>Temps</th><th>Dernière connexion</th><th>Série</th><th>Fiches</th><th>XP</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.s.id} style={{ cursor: 'pointer', background: r.late ? 'rgba(255,179,199,.25)' : undefined }} onClick={() => onOpen(r.s)}>
                <td><b>{r.s.first_name} {r.s.last_name || ''}</b>{r.late && <div className="small" style={{ color: 'var(--bad)' }}>À relancer</div>}</td>
                <td style={{ minWidth: 140 }}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ flex: 1 }}><Bar value={r.pct} max={100} /></span><b>{r.pct} %</b></div></td>
                <td>{fmtTime(r.time)}</td>
                <td>{ago(r.st?.last_login)}</td>
                <td>{r.st?.current_streak || 0} j</td>
                <td>{r.pdf}</td>
                <td>{r.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  )
}

function StudentProfile({ student, sections, onBack }) {
  const [x, setX] = useState(null)
  useEffect(() => { (async () => {
    const id = student.id
    const [vp, cp, st, xp, tt, fm, fc, qr] = await Promise.all([
      supabase.from('video_progress').select('video_id').eq('user_id', id).eq('completed', true),
      supabase.from('chapter_progress').select('chapter_id').eq('user_id', id).eq('completed', true),
      supabase.from('student_streaks').select('*').eq('user_id', id).maybeSingle(),
      supabase.from('student_xp').select('total_xp').eq('user_id', id).maybeSingle(),
      supabase.from('time_tracking').select('total_seconds').eq('user_id', id),
      supabase.from('flashcard_mastery').select('id').eq('user_id', id).eq('mastered', true),
      supabase.from('flashcards').select('id'),
      supabase.from('quiz_results').select('*').eq('user_id', id).order('completed_at', { ascending: false }),
    ])
    setX({ v: (vp.data || []).length, c: (cp.data || []).length, st: st.data || {}, xp: xp.data?.total_xp || 0, t: (tt.data || []).reduce((a, r) => a + (r.total_seconds || 0), 0), fm: (fm.data || []).length, fc: (fc.data || []).length, q: qr.data || [] })
  })() }, [student.id])
  const totalCh = sections.reduce((a, s) => a + s.chapters.length, 0)
  const totalV = sections.reduce((a, s) => a + s.chapters.reduce((b, c) => b + c.videos.length, 0), 0)

  return (
    <main className="page">
      <div><button className="back" onClick={onBack}><Icon name="left" size={16} />Retour</button></div>
      <section className="page-head" style={{ paddingTop: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="ava" style={{ width: 56, height: 56, fontSize: 18 }}>{student.first_name[0]}{(student.last_name || '')[0] || ''}</span>
          <div><h1 className="h1" style={{ fontSize: 32 }}>{student.first_name} {student.last_name || ''}</h1><p>@{student.username}{x ? ` · ${getLevel(x.xp).name} · ${x.xp} XP` : ''}</p></div>
        </div>
      </section>
      {!x ? <p className="mu">Chargement…</p> : (
        <>
          <section className="grid4">
            <div className="stat glass"><b className="num">{totalCh ? Math.round((x.c / totalCh) * 100) : 0} %</b><span>{x.c}/{totalCh} chapitres</span></div>
            <div className="stat glass"><b className="num">{x.v}</b><span>vidéos vues sur {totalV}</span></div>
            <div className="stat glass"><b className="num">{x.fm}/{x.fc}</b><span>flashcards maîtrisées</span></div>
            <div className="stat glass"><b className="num">{[...new Set(x.q.filter(r => r.score >= 8).map(r => r.exam_name))].length}/10</b><span>examens validés</span></div>
          </section>
          <section className="grid2">
            <div className="glass" style={{ padding: 6 }}>
              <div className="rows">
                {[['Série en cours', `${x.st.current_streak || 0} jours`], ['Meilleure série', `${x.st.best_streak || 0} jours`], ['Temps total', fmtTime(x.t)], ['Dernière connexion', ago(x.st.last_login)], ['Connexions', x.st.total_logins || 0]].map(([k, v]) => <div key={k} className="row"><span className="mu">{k}</span><b className="num">{v}</b></div>)}
              </div>
            </div>
            <div className="glass" style={{ padding: 6 }}>
              <h2 className="h3" style={{ padding: '12px 14px 4px' }}>Examens blancs</h2>
              <div className="rows">
                {x.q.slice(0, 10).map(r => <div key={r.id} className="row"><span>{r.exam_name} <span className="small mu">· {ago(r.completed_at)}</span></span><span className={`pill ${r.score >= 8 ? 'ok' : 'bad'}`}>{r.score}/{r.total}</span></div>)}
                {!x.q.length && <p className="mu small" style={{ padding: 14 }}>Aucun examen passé.</p>}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

// ═══ Contenu ═══
function Content({ sections, reload, say }) {
  const [m, setM] = useState(null) // { kind, mode, item, parentId, values }
  const [busy, setBusy] = useState(false)
  const open = (kind, mode, item, parentId) => {
    const v = kind === 'section' ? { title: item?.title || '', emoji: item?.emoji || '📘' }
      : kind === 'chapter' ? { title: item?.title || '', pdf_url: item?.pdf_url || '', exercises_pdf_url: item?.exercises_pdf_url || '', eval_pdf_url: item?.eval_pdf_url || '' }
      : { title: item?.title || '', video_url: item?.video_url || '', duration_minutes: String(item?.duration_minutes || '') }
    setM({ kind, mode, item, parentId, values: v })
  }
  const table = k => (k === 'section' ? 'sections' : k === 'chapter' ? 'chapters' : 'videos')
  const save = async () => {
    if (!m.values.title.trim()) return
    setBusy(true)
    const v = { ...m.values }
    if (m.kind === 'video') v.duration_minutes = parseInt(v.duration_minutes, 10) || 0
    let error
    if (m.mode === 'edit') ({ error } = await supabase.from(table(m.kind)).update(v).eq('id', m.item.id))
    else {
      const siblings = m.kind === 'section' ? sections : m.kind === 'chapter' ? sections.find(s => s.id === m.parentId)?.chapters || [] : sections.flatMap(s => s.chapters).find(c => c.id === m.parentId)?.videos || []
      const extra = m.kind === 'section' ? { type: 'formation' } : m.kind === 'chapter' ? { section_id: m.parentId } : { chapter_id: m.parentId }
      ;({ error } = await supabase.from(table(m.kind)).insert({ ...v, ...extra, sort_order: siblings.length + 1 }))
    }
    setBusy(false)
    if (error) { say(rpcError(error)); return }
    setM(null); say(m.mode === 'edit' ? 'Modifié' : 'Ajouté'); reload()
  }
  const remove = async () => {
    const { error } = await supabase.from(table(m.kind)).delete().eq('id', m.item.id)
    if (error) { say(rpcError(error)); return }
    setM(null); say('Supprimé'); reload()
  }
  const move = async (kind, items, i, dir) => {
    const j = i + dir; if (j < 0 || j >= items.length) return
    await supabase.from(table(kind)).update({ sort_order: j + 1 }).eq('id', items[i].id)
    await supabase.from(table(kind)).update({ sort_order: i + 1 }).eq('id', items[j].id)
    reload()
  }
  const Arrows = ({ kind, items, i }) => (
    <span style={{ display: 'inline-flex' }}>
      <button className="iconbtn" style={{ width: 28, height: 28 }} disabled={i === 0} onClick={() => move(kind, items, i, -1)} aria-label="Monter"><Icon name="up" size={14} /></button>
      <button className="iconbtn" style={{ width: 28, height: 28 }} disabled={i === items.length - 1} onClick={() => move(kind, items, i, 1)} aria-label="Descendre"><Icon name="down" size={14} /></button>
    </span>
  )
  const labels = { title: 'Titre', emoji: 'Emoji', pdf_url: 'Lien du PDF Cours', exercises_pdf_url: 'Lien du PDF Exercices', eval_pdf_url: 'Lien du PDF Auto-évaluation', video_url: 'Lien de la vidéo (Bunny, YouTube ou MP4)', duration_minutes: 'Durée (minutes)' }
  const names = { section: 'module', chapter: 'chapitre', video: 'vidéo' }

  return (
    <main className="page">
      <section className="page-head">
        <div><h1 className="h1">Contenu</h1><p>Modules, chapitres, vidéos et fiches PDF.</p></div>
        <button className="btn" onClick={() => open('section', 'add')}><Icon name="plus" size={16} />Module</button>
      </section>
      {sections.map((s, si) => (
        <section key={s.id} className="glass" style={{ padding: 8 }}>
          <div className="row" style={{ borderBottom: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}><Arrows kind="section" items={sections} i={si} /><b className="h3">{s.title}</b></span>
            <span style={{ display: 'flex', gap: 6 }}><button className="btn sm ghost" onClick={() => open('section', 'edit', s)}><Icon name="pencil" size={14} />Modifier</button><button className="btn sm" onClick={() => open('chapter', 'add', null, s.id)}><Icon name="plus" size={14} />Chapitre</button></span>
          </div>
          <div style={{ display: 'grid', gap: 8, padding: '0 6px 6px' }}>
            {s.chapters.map((c, ci) => (
              <details key={c.id} className="glass glass-strong" style={{ borderRadius: 18, padding: '4px 6px' }}>
                <summary className="row" style={{ cursor: 'pointer', borderBottom: 0, listStyle: 'none' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }} onClick={e => e.preventDefault()}><Arrows kind="chapter" items={s.chapters} i={ci} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}><b>{c.title}</b> <span className="small mu">· {c.videos.length} vidéos · {[c.pdf_url, c.exercises_pdf_url, c.eval_pdf_url].filter(Boolean).length}/3 PDF</span></span>
                  <span style={{ display: 'flex', gap: 6 }} onClick={e => e.preventDefault()}><button className="btn sm ghost" onClick={() => open('chapter', 'edit', c)}><Icon name="pencil" size={14} /></button><button className="btn sm" onClick={() => open('video', 'add', null, c.id)}><Icon name="plus" size={14} />Vidéo</button></span>
                </summary>
                <div className="rows">
                  {c.videos.map((v, vi) => (
                    <div key={v.id} className="row" style={{ padding: '8px 10px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}><Arrows kind="video" items={c.videos} i={vi} /><span>{v.title}</span>{!v.video_url && <span className="pill warn">sans lien</span>}</span>
                      <button className="iconbtn" onClick={() => open('video', 'edit', v)} aria-label={`Modifier ${v.title}`}><Icon name="pencil" size={15} /></button>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}

      {m && <Modal title={`${m.mode === 'edit' ? 'Modifier' : 'Ajouter'} : ${names[m.kind]}`} onClose={() => setM(null)}>
        {Object.keys(m.values).map(k => <Field key={k} id={`c-${k}`} label={labels[k]} value={m.values[k]} type={k === 'duration_minutes' ? 'number' : 'text'} onChange={e => setM({ ...m, values: { ...m.values, [k]: e.target.value } })} />)}
        <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
          {m.mode === 'edit' ? <button className="btn sm ghost" style={{ color: 'var(--bad)' }} onClick={() => setM({ ...m, confirm: true })}><Icon name="trash" size={14} />Supprimer</button> : <span />}
          <span style={{ display: 'flex', gap: 10 }}><button className="btn ghost sm" onClick={() => setM(null)}>Annuler</button><button className="btn sm" onClick={save} disabled={busy}>Enregistrer</button></span>
        </div>
        {m.confirm && <div className="err" style={{ display: 'grid', gap: 10 }}>
          <span>Supprimer définitivement {m.kind === 'video' ? 'cette vidéo' : m.kind === 'chapter' ? 'ce chapitre et ses vidéos' : 'ce module, ses chapitres et ses vidéos'} ?</span>
          <span style={{ display: 'flex', gap: 8 }}><button className="btn sm" style={{ background: 'var(--bad)' }} onClick={remove}>Oui, supprimer</button><button className="btn sm ghost" onClick={() => setM({ ...m, confirm: false })}>Non</button></span>
        </div>}
      </Modal>}
    </main>
  )
}

// ═══ Profs ═══
function Profs({ profs, students, reload, say }) {
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ first_name: '', last_name: '', phone: '', whatsapp_url: '' })
  const create = async () => {
    if (!f.first_name.trim()) return
    const { error } = await supabase.from('profs').insert({ ...f, active: true })
    if (error) { say(rpcError(error)); return }
    setAdd(false); setF({ first_name: '', last_name: '', phone: '', whatsapp_url: '' }); say('Prof ajouté'); reload()
  }
  const remove = async p => { const { error } = await supabase.from('profs').delete().eq('id', p.id); if (error) { say(rpcError(error)); return } say('Prof supprimé'); reload() }
  const assign = async (s, profId) => { const { error } = await supabase.from('users').update({ prof_id: profId || null }).eq('id', s.id); if (error) { say(rpcError(error)); return } say('Prof assigné'); reload() }

  return (
    <main className="page">
      <section className="page-head"><div><h1 className="h1">Professeurs</h1><p>Le prof assigné apparaît sur l'accueil de l'élève, avec un bouton pour lui écrire.</p></div><button className="btn" onClick={() => setAdd(true)}><Icon name="plus" size={16} />Ajouter un prof</button></section>
      <section className="grid2">
        <div className="glass" style={{ padding: 6 }}>
          <h2 className="h3" style={{ padding: '12px 14px 4px' }}>Profs</h2>
          <div className="rows">
            {profs.map(p => <div key={p.id} className="row"><span><b>{p.first_name} {p.last_name || ''}</b>{p.phone && <span className="small mu"> · {p.phone}</span>}</span><button className="iconbtn" onClick={() => remove(p)} aria-label={`Supprimer ${p.first_name}`}><Icon name="trash" size={15} /></button></div>)}
            {!profs.length && <p className="mu small" style={{ padding: 14 }}>Aucun prof pour l'instant.</p>}
          </div>
        </div>
        <div className="glass" style={{ padding: 6 }}>
          <h2 className="h3" style={{ padding: '12px 14px 4px' }}>Assignation</h2>
          <div className="rows">
            {students.map(s => (
              <div key={s.id} className="row">
                <b>{s.first_name} {s.last_name || ''}</b>
                <select className="input" style={{ width: 'auto', padding: '8px 12px' }} value={s.prof_id || ''} onChange={e => assign(s, e.target.value)} aria-label={`Prof de ${s.first_name}`}>
                  <option value="">Aucun</option>{profs.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name || ''}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      </section>
      {add && <Modal title="Nouveau prof" onClose={() => setAdd(false)}>
        {[['first_name', 'Prénom', 'Nicolas'], ['last_name', 'Nom', 'V.'], ['phone', 'Téléphone', '06…'], ['whatsapp_url', 'Lien WhatsApp', 'https://wa.me/33…']].map(([k, l, ph]) => <Field key={k} id={`p-${k}`} label={l} value={f[k]} placeholder={ph} onChange={e => setF({ ...f, [k]: e.target.value })} />)}
        <div className="modal-actions"><button className="btn ghost sm" onClick={() => setAdd(false)}>Annuler</button><button className="btn sm" onClick={create}>Ajouter</button></div>
      </Modal>}
    </main>
  )
}
