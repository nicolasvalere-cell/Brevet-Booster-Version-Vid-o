// Règles de jeu reprises de l'ancien site (mêmes valeurs, pour ne rien changer aux XP déjà gagnés).

export const XP_ACTIONS = {
  complete_chapter: { xp: 50, label: 'Chapitre terminé' },
  watch_video: { xp: 15, label: 'Vidéo vue' },
  open_pdf: { xp: 5, label: 'Fiche ouverte' },
  streak_day: { xp: 20, label: 'Série prolongée' },
  game_played: { xp: 10, label: 'Entraînement terminé' },
}

export const XP_LEVELS = [
  { level: 1, name: 'Débutant', min: 0 },
  { level: 2, name: 'Apprenti', min: 100 },
  { level: 3, name: 'Intermédiaire', min: 250 },
  { level: 4, name: 'Avancé', min: 500 },
  { level: 5, name: 'Expert', min: 1000 },
  { level: 6, name: 'Maître', min: 2000 },
  { level: 7, name: 'Légende', min: 3500 },
]
export const getLevel = xp => [...XP_LEVELS].reverse().find(l => xp >= l.min) || XP_LEVELS[0]
export const getNextLevel = xp => XP_LEVELS.find(l => xp < l.min) || null

// Date du brevet : réglage « brevet_date » (AAAA-MM-JJ) dans la table settings, sinon valeur par défaut.
export const DEFAULT_BREVET_DATE = '2027-06-24'
export function daysUntil(dateStr) {
  const d = new Date(`${dateStr || DEFAULT_BREVET_DATE}T08:00:00`)
  return Math.max(0, Math.ceil((d - new Date()) / 86400000))
}

export const EXAM_PASS = 8
export const EXAM_COOLDOWN_H = 36

export const FUN_FACTS = [
  "Al-Khwarizmi, savant du 9e siècle, a donné son nom au mot « algorithme ».",
  "Un googol, c'est 10 puissance 100. Le nom de Google vient de là.",
  '111 111 111 × 111 111 111 = 12 345 678 987 654 321.',
  "Le zéro tel qu'on l'utilise a été inventé en Inde, vers le 7e siècle.",
  "Le nombre d'or (environ 1,618) se retrouve dans les spirales des tournesols.",
  'La somme des angles d’un triangle fait toujours 180°.',
  "Pythagore n'a sans doute pas découvert « son » théorème : les Babyloniens l'utilisaient 1 000 ans avant.",
]

export const fmtTime = s => {
  if (!s) return '0 min'
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h} h ${m ? String(m).padStart(2, '0') : ''}`.trim() : `${m} min`
}

// Jour au format AAAA-MM-JJ, à l'heure de Paris (le jour change à minuit en France, pas à 1 h ou 2 h)
export const parisDay = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t))
export const todayISO = (offsetDays = 0) => parisDay(Date.now() + offsetDays * 86400000)

// Couleurs des modules (halo clair + couleur forte lisible sur blanc)
// Couleur de chaque module, sur cartes blanches : h = teinte douce (halos, fonds), k = couleur franche (textes, remplissages)
export const HUES = [
  { h: '#A9BEFF', k: '#3557D6' },
  { h: '#C8B8FF', k: '#6A4FD0' },
  { h: '#8FE3CF', k: '#0F7A5C' },
  { h: '#FFD98A', k: '#9A5F00' },
  { h: '#FFB3CB', k: '#C2335F' },
  { h: '#A8E6FF', k: '#1E7FA8' },
  { h: '#FFC2A1', k: '#B5501F' },
]
export const hueOf = i => HUES[((i % HUES.length) + HUES.length) % HUES.length]

// « 20- Théorème de Pythagore » → { num: '20', title: 'Théorème de Pythagore' }
export function splitTitle(t) {
  const m = String(t || '').match(/^\s*(\d+)\s*[-–.]\s*(.*)$/)
  return m ? { num: m[1], title: m[2].trim() } : { num: null, title: String(t || '').trim() }
}
// « MODULE 3 : Gestion de Données » → { tag: 'Module 3', title: 'Gestion de Données' }
export function splitSection(t) {
  const m = String(t || '').match(/^\s*MODULE\s*(\d+)\s*:\s*(.*)$/i)
  return m ? { tag: `Module ${m[1]}`, num: m[1], title: m[2].trim() } : { tag: 'Bienvenue', num: '0', title: String(t || '').trim() }
}

export function getVideoEmbed(url) {
  if (!url) return null
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/)
  if (yt) return { type: 'iframe', url: `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1` }
  if (url.includes('loom.com')) { const m = url.match(/loom\.com\/(?:share|embed)\/([a-f0-9]+)/); if (m) return { type: 'iframe', url: `https://www.loom.com/embed/${m[1]}` } }
  if (url.includes('mediadelivery.net')) return { type: 'iframe', url: url.replace('/play/', '/embed/') }
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return { type: 'mp4', url }
  return { type: 'iframe', url }
}

export function milestones({ doneVids, doneCh, pct, bestStreak, totalTime, xp }) {
  return [
    { id: 'm1', label: 'Première vidéo', desc: 'Regarde ta première vidéo', done: doneVids >= 1 },
    { id: 'm2', label: 'Premier chapitre', desc: 'Termine un chapitre entier', done: doneCh >= 1 },
    { id: 'm3', label: 'Série de 3 jours', desc: 'Connecte-toi 3 jours de suite', done: bestStreak >= 3 },
    { id: 'm4', label: '5 vidéos', desc: 'Regarde 5 vidéos', done: doneVids >= 5 },
    { id: 'm5', label: '1 heure de cours', desc: 'Passe 1 h sur la plateforme', done: totalTime >= 3600 },
    { id: 'm6', label: '10 vidéos', desc: 'Regarde 10 vidéos', done: doneVids >= 10 },
    { id: 'm7', label: '5 chapitres', desc: 'Termine 5 chapitres', done: doneCh >= 5 },
    { id: 'm8', label: 'Série de 7 jours', desc: 'Une semaine sans lâcher', done: bestStreak >= 7 },
    { id: 'm9', label: '1 000 XP', desc: 'Atteins 1 000 XP', done: xp >= 1000 },
    { id: 'm10', label: 'Mi-parcours', desc: 'Termine 50 % du programme', done: pct >= 50 },
    { id: 'm11', label: '5 heures', desc: '5 h passées à travailler', done: totalTime >= 18000 },
    { id: 'm12', label: 'Programme complet', desc: 'Termine 100 % du programme', done: pct >= 100 },
  ]
}
