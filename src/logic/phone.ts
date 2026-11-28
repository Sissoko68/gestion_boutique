/** Numéros du Mali : 8 chiffres, l'indicatif +223 est ajouté automatiquement. */
export const digitsOnly = (s: string) => (s ?? '').replace(/\D/g, '')
/** Garde les 8 chiffres nationaux (accepte aussi « +223 70 00 00 00 » ou « 22370000000 »). */
export const normalizePhone = (s: string) => { const d = digitsOnly(s); return d.startsWith('223') && d.length === 11 ? d.slice(3) : d }
export const isMaliPhone = (s: string) => /^\d{8}$/.test(normalizePhone(s))
export const fmtPhone = (s?: string) => { const d = normalizePhone(s ?? ''); return d.length === 8 ? '+223 ' + d.replace(/(\d{2})(?=\d)/g, '$1 ') : (s ?? '') }
/** Numéro au format international sans « + » (pour WhatsApp). */
export const waNumber = (s: string) => { const d = normalizePhone(s); return d.length === 8 ? '223' + d : d }
