import { Op, Shop } from '../types'
import { fmtPhone } from './phone'
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
const n = (x: number, cur: string) => `${Math.round(x).toLocaleString('fr-FR')} ${esc(cur)}`
/** Reçu / facture imprimable (page HTML : « Imprimer » puis « Enregistrer en PDF »). */
export function receiptHtml(shop: Shop, op: Op, partyName: string, kind: 'sales' | 'purchases', when: string): string {
  const cur = shop.currency || 'FCFA', title = kind === 'sales' ? 'Reçu de vente' : 'Bon d’achat'
  const rows = op.lines.map(l => `<tr><td>${esc(l.name)}</td><td class="r">${l.qty}</td><td class="r">${n(l.price, cur)}</td><td class="r">${n(l.qty * l.price, cur)}</td></tr>`).join('')
  const extra = (label: string, v: number) => v ? `<tr><td colspan="3" class="r">${label}</td><td class="r">${n(v, cur)}</td></tr>` : ''
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title><style>
body{font-family:Arial,sans-serif;max-width:380px;margin:16px auto;color:#000}h1,h2,p{margin:4px 0}h2{font-size:16px}table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}
th,td{border-bottom:1px solid #999;padding:4px;text-align:left}.r{text-align:right}.c{text-align:center}.t td{font-weight:bold}.x{color:#b00;font-weight:bold;text-align:center;border:2px solid #b00;padding:4px;margin:8px 0}</style></head><body>
<h1 class="c">${esc(shop.name)}</h1><p class="c">${esc(shop.address)} ${esc(fmtPhone(shop.phone))}</p><h2 class="c">${title} n° ${esc(op.id.toUpperCase())}</h2>
${op.cancelled ? '<div class="x">ANNULÉ</div>' : ''}<p>Date : ${esc(when)}</p><p>${kind === 'sales' ? 'Client' : 'Fournisseur'} : ${esc(partyName)}</p><p>Paiement : ${esc(op.payment)}</p>
<table><tr><th>Article</th><th class="r">Qté</th><th class="r">Prix</th><th class="r">Total</th></tr>${rows}
${extra('Sous-total', op.discount || op.tax ? op.subtotal : 0)}${extra('Remise', -(op.discount || 0))}${extra('TVA', op.tax)}
<tr class="t"><td colspan="3" class="r">TOTAL</td><td class="r">${n(op.total, cur)}</td></tr><tr><td colspan="3" class="r">Payé</td><td class="r">${n(op.paid, cur)}</td></tr>
${op.total - op.paid > 0 ? `<tr class="t"><td colspan="3" class="r">Reste à payer</td><td class="r">${n(op.total - op.paid, cur)}</td></tr>` : ''}</table>
<p class="c" style="margin-top:14px">Merci de votre confiance !</p></body></html>`
}
