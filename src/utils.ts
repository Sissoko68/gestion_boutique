let cur = 'FCFA', loc = 'fr-FR', h12 = false
/** Mis à jour par le Provider selon la boutique et les préférences. */
export const setLocale = (currency: string, lang: string, hour12: boolean) => { cur = currency; loc = lang === 'en' ? 'en-GB' : 'fr-FR'; h12 = hour12 }
export const uid = () => Math.random().toString(36).slice(2, 10)
export const nowIso = () => new Date().toISOString()
export const today = () => nowIso().slice(0, 10)
export const fmt = (n: number) => Math.round(n).toLocaleString(loc) + ' ' + cur
/** Date et heure exactes (avec secondes) d'un enregistrement. */
export const fmtTime = (iso?: string) => iso ? new Date(iso).toLocaleString(loc, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: h12 }) : '—'
export const fmtDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString(loc) : '—'
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const addMonths = (iso: string, n: number) => { const d = new Date(iso); d.setMonth(d.getMonth() + n); return d.toISOString() }
export const daysLeft = (iso: string, now = Date.now()) => Math.ceil((new Date(iso).getTime() - now) / 86400000)
