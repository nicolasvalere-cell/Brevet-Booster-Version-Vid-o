'use client'
import { useState } from 'react'
import { Scene, Icon } from './ui'

export default function Login({ onLogin, initialError }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState(initialError || '')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  const submit = async e => {
    e.preventDefault()
    if (!u.trim() || !p) { setErr('Entre ton identifiant et ton mot de passe.'); return }
    setErr(''); setBusy(true)
    const msg = await onLogin(u.trim(), p)
    if (msg) setErr(msg)
    setBusy(false)
  }

  return (
    <main className="login">
      <Scene />
      <form className="login-card glass glass-strong" onSubmit={submit} noValidate>
        <div className="logo" style={{ fontSize: 20 }}><i>B</i>Brevet Booster</div>
        <div>
          <h1 className="h1" style={{ fontSize: 34 }}>Content de te revoir.</h1>
          <p className="mu" style={{ marginTop: 8 }}>Connecte-toi pour reprendre là où tu t'étais arrêté.</p>
        </div>
        {err && <div className="err" role="alert">{err}</div>}
        <div className="field">
          <label htmlFor="login-user">Identifiant</label>
          <input id="login-user" className="input" autoComplete="username" autoCapitalize="none" value={u} onChange={e => { setU(e.target.value); setErr('') }} placeholder="yasmine" />
        </div>
        <div className="field">
          <label htmlFor="login-pass">Mot de passe</label>
          <div style={{ position: 'relative' }}>
            <input id="login-pass" className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={p} onChange={e => { setP(e.target.value); setErr('') }} placeholder="Ton mot de passe" style={{ paddingRight: 52 }} />
            <button type="button" className="iconbtn" onClick={() => setShow(s => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} style={{ position: 'absolute', right: 6, top: 6 }}>
              <Icon name={show ? 'x' : 'key'} size={16} />
            </button>
          </div>
        </div>
        <button className="btn block" type="submit" disabled={busy} style={{ padding: 15, fontSize: 15 }}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="small mu" style={{ textAlign: 'center' }}>Identifiants oubliés ? Demande-les à ton professeur.</p>
      </form>
    </main>
  )
}
