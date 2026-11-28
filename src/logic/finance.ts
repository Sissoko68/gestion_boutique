import { Row, ShopData } from '../types'
import { sum } from '../utils'
export const nameOf = (d: ShopData, kind: 'client' | 'supplier', id: string) => (kind === 'client' ? d.clients : d.suppliers).find(p => p.id === id)?.name ?? '—'
export const totalRows = (rows: Row[]) => sum(rows.map(r => r.amount))
const byTime = (a: Row, b: Row) => b.at.localeCompare(a.at)

/** Recettes = ventes encaissées + règlements de clients (automatiques) + recettes saisies à la main. */
export function incomeRows(d: ShopData): Row[] {
  return [
    ...d.sales.filter(o => !o.cancelled && o.paid > 0).map(o => ({ id: o.id, at: o.at, date: o.date, label: `Vente – ${nameOf(d, 'client', o.partyId)}`, amount: o.paid, method: o.payment, auto: true })),
    ...d.payments.filter(p => p.kind === 'client').map(p => ({ id: p.id, at: p.at, date: p.date, label: `Règlement de dette – ${nameOf(d, 'client', p.partyId)}`, amount: p.amount, method: p.method, auto: true })),
    ...d.txs.filter(t => t.type === 'recette').map(t => ({ id: t.id, at: t.createdAt ?? t.date, date: t.date, label: t.label, amount: t.amount, method: t.method ?? 'Espèces', auto: false }))
  ].sort(byTime)
}
/** Dépenses = achats payés + règlements de fournisseurs + remboursements de retours (automatiques) + dépenses saisies à la main. */
export function expenseRows(d: ShopData): Row[] {
  return [
    ...d.purchases.filter(o => !o.cancelled && o.paid > 0).map(o => ({ id: o.id, at: o.at, date: o.date, label: `Achat – ${nameOf(d, 'supplier', o.partyId)}`, amount: o.paid, method: o.payment, auto: true })),
    ...d.payments.filter(p => p.kind === 'supplier').map(p => ({ id: p.id, at: p.at, date: p.date, label: `Règlement fournisseur – ${nameOf(d, 'supplier', p.partyId)}`, amount: p.amount, method: p.method, auto: true })),
    ...d.returns.map(r => ({ id: r.id, at: r.at, date: r.date, label: `Remboursement client – ${r.name} ×${r.qty}`, amount: r.amount, method: r.method, auto: true })),
    ...d.txs.filter(t => t.type === 'depense').map(t => ({ id: t.id, at: t.createdAt ?? t.date, date: t.date, label: t.label, amount: t.amount, method: t.method ?? 'Espèces', auto: false }))
  ].sort(byTime)
}
