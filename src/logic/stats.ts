import { Op, ShopData } from '../types'
import { sum } from '../utils'
import { expenseRows, incomeRows, totalRows } from './finance'

/** Chiffres clés. Bénéfice = marge sur les ventes − remises − retours + recettes manuelles − dépenses manuelles. */
export const stats = (d: ShopData) => {
  const sales = d.sales.filter(o => !o.cancelled), purchases = d.purchases.filter(o => !o.cancelled)
  const manual = (t: 'recette' | 'depense') => sum(d.txs.filter(x => x.type === t).map(x => x.amount))
  const margin = sum(sales.flatMap(s => s.lines).map(l => (l.price - l.cost) * l.qty)) - sum(sales.map(s => s.discount || 0)) - sum(d.returns.map(r => (r.unitPrice - r.unitCost) * r.qty))
  const recettes = totalRows(incomeRows(d)), depenses = totalRows(expenseRows(d))
  const clientPaid = sum(d.payments.filter(p => p.kind === 'client').map(p => p.amount)), supplierPaid = sum(d.payments.filter(p => p.kind === 'supplier').map(p => p.amount))
  return {
    sales: sum(sales.map(s => s.total)) - sum(d.returns.map(r => r.amount)), purchases: sum(purchases.map(p => p.total)),
    recettes, depenses, cash: recettes - depenses, profit: margin + manual('recette') - manual('depense'),
    receivables: sum(sales.map(s => s.total - s.paid)) - clientPaid, payables: sum(purchases.map(p => p.total - p.paid)) - supplierPaid,
    tax: sum(sales.map(s => s.tax || 0)), low: d.products.filter(p => p.stock <= p.min).length
  }
}

/** Total des ventes par jour sur les `days` derniers jours. */
export const salesByDay = (sales: Op[], days = 7) =>
  [...Array(days)].map((_, i) => {
    const date = new Date(); date.setDate(date.getDate() - (days - 1) + i)
    const key = date.toISOString().slice(0, 10)
    return { date, total: sum(sales.filter(o => !o.cancelled && o.date === key).map(o => o.total)) }
  })

/** Bénéfice par produit : quantité vendue, chiffre d'affaires, coût, marge. */
export function productProfit(d: ShopData) {
  const t: Record<string, { name: string; qty: number; revenue: number; cost: number }> = {}
  d.sales.filter(o => !o.cancelled).forEach(o => o.lines.forEach(l => {
    const r = (t[l.productId] ??= { name: l.name, qty: 0, revenue: 0, cost: 0 })
    r.qty += l.qty; r.revenue += l.qty * l.price; r.cost += l.qty * l.cost
  }))
  d.returns.forEach(x => { const r = t[x.productId]; if (r) { r.qty -= x.qty; r.revenue -= x.qty * x.unitPrice; r.cost -= x.qty * x.unitCost } })
  return Object.values(t).map(r => ({ ...r, margin: r.revenue - r.cost })).sort((a, b) => b.margin - a.margin)
}
export const topProducts = (d: ShopData, n = 5): [string, number][] => productProfit(d).sort((a, b) => b.revenue - a.revenue).slice(0, n).map(r => [r.name, r.revenue])

/** Données restreintes à une période (dates AAAA-MM-JJ incluses). */
export function slicePeriod(d: ShopData, from?: string, to?: string): ShopData {
  const ok = (x: string) => (!from || x >= from) && (!to || x <= to)
  return { ...d, sales: d.sales.filter(o => ok(o.date)), purchases: d.purchases.filter(o => ok(o.date)), txs: d.txs.filter(t => ok(t.date)), payments: d.payments.filter(p => ok(p.date)), returns: d.returns.filter(r => ok(r.date)) }
}
export type PeriodKind = 'today' | '7d' | '30d' | 'month' | 'all'
export function periodRange(kind: PeriodKind, now = new Date()): [string | undefined, string | undefined] {
  const iso = (x: Date) => x.toISOString().slice(0, 10), to = iso(now)
  if (kind === 'all') return [undefined, undefined]
  if (kind === 'today') return [to, to]
  if (kind === 'month') return [to.slice(0, 8) + '01', to]
  const f = new Date(now); f.setDate(f.getDate() - (kind === '7d' ? 6 : 29)); return [iso(f), to]
}
