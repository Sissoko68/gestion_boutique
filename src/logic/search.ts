import { ShopData } from '../types'
export interface Hit { page: string; title: string; sub: string }

/** Recherche globale dans les données de la boutique, limitée aux pages autorisées. */
export function searchAll(d: ShopData, q: string, allowed: string[], limit = 8): Hit[] {
  const s = q.trim().toLowerCase()
  if (!s) return []
  const has = (...v: (string | number | undefined)[]) => v.join(' ').toLowerCase().includes(s)
  const hits: Hit[] = []
  d.products.forEach(p => has(p.name, p.category, p.barcode) && hits.push({ page: 'products', title: p.name, sub: `${p.category ?? ''} · stock ${p.stock}` }))
  d.clients.forEach(c => has(c.name, c.phone, c.email) && hits.push({ page: 'clients', title: c.name, sub: c.phone || c.email }))
  d.suppliers.forEach(c => has(c.name, c.phone, c.email) && hits.push({ page: 'suppliers', title: c.name, sub: c.phone || c.email }))
  d.sales.forEach(o => { const who = d.clients.find(c => c.id === o.partyId)?.name; const items = o.lines.map(l => l.name).join(', ')
    has(who, items, o.date, o.payment, o.id) && hits.push({ page: 'sales', title: `Vente : ${items}`, sub: `${who ?? ''} · ${o.date}` }) })
  d.purchases.forEach(o => { const who = d.suppliers.find(c => c.id === o.partyId)?.name; const items = o.lines.map(l => l.name).join(', ')
    has(who, items, o.date, o.payment, o.id) && hits.push({ page: 'purchases', title: `Achat : ${items}`, sub: `${who ?? ''} · ${o.date}` }) })
  d.txs.forEach(x => has(x.label, x.type, x.date) && hits.push({ page: x.type === 'recette' ? 'incomes' : 'expenses', title: x.label, sub: `${x.type} · ${x.date}` }))
  return hits.filter(h => allowed.includes(h.page)).slice(0, limit)
}
