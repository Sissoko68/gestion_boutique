import { Line, Op, OpKind, ShopData } from '../types'
import { nowIso, sum, uid } from '../utils'
import { opTotals } from './money'

export const PAYMENTS = ['Espèces', 'Orange Money', 'Moov Money', 'Wave', 'Virement', 'Autre']
export const totalOf = (lines: Line[]) => sum(lines.map(l => l.qty * l.price))
export const findByName = (d: ShopData, name: string) => d.products.find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase())
export const findByBarcode = (d: ShopData, code: string) => d.products.find(p => !!p.barcode && p.barcode === code.trim())
type R = { line?: Line; error?: string }

/** Ligne de vente : le produit doit exister et le stock suffire. */
export function saleLine(d: ShopData, lines: Line[], productId: string, qty: number, price: number): R {
  const p = d.products.find(x => x.id === productId)
  if (!p) return { error: 'Choisissez un produit.' }
  if (!(qty > 0) || !(price > 0)) return { error: 'Quantité et prix doivent être supérieurs à 0.' }
  const available = p.stock - sum(lines.filter(l => l.productId === p.id).map(l => l.qty))
  if (qty > available) return { error: `Stock insuffisant (${available} disponible).` }
  return { line: { productId: p.id, name: p.name, qty, price, cost: p.cost } }
}

/** Ligne d'achat : un produit inconnu sera créé automatiquement en stock (catégorie obligatoire). */
export function purchaseLine(d: ShopData, lines: Line[], name: string, qty: number, cost: number, salePrice: number, category = '', barcode = ''): R {
  const n = name.trim()
  if (!n) return { error: 'Indiquez le nom du produit.' }
  if (!(qty > 0) || !(cost > 0) || !(salePrice > 0)) return { error: 'Quantité, prix d’achat et prix de vente doivent être supérieurs à 0.' }
  const known = findByName(d, n), prev = lines.find(l => l.name.toLowerCase() === n.toLowerCase())
  const cat = category.trim() || known?.category || prev?.category || ''
  if (!known && !cat) return { error: 'Indiquez la catégorie du nouveau produit.' }
  const code = barcode.trim()
  if (code) { const other = findByBarcode(d, code); if (other && other.id !== known?.id) return { error: `Ce code-barres est déjà utilisé par « ${other.name} ».` } }
  return { line: { productId: known?.id ?? prev?.productId ?? uid(), name: n, qty, price: cost, cost, salePrice, category: cat, barcode: code || known?.barcode } }
}

export interface OpOptions { discount?: number; taxRate?: number; paid?: number; by: string }

/** Enregistre une vente/un achat (stock mis à jour ou produit créé). Retourne l'opération ou un message d'erreur. */
export function applyOperation(d: ShopData, kind: OpKind, lines: Line[], partyId: string, payment: string, o: OpOptions): Op | string {
  const isSale = kind === 'sales'
  if (!partyId) return isSale ? 'Choisissez un client.' : 'Choisissez un fournisseur.'
  if (!lines.length) return 'Ajoutez au moins un produit.'
  if (isSale) for (const l of lines) { const p = d.products.find(x => x.id === l.productId); const need = sum(lines.filter(x => x.productId === l.productId).map(x => x.qty)); if (!p || p.stock < need) return `Stock insuffisant pour « ${l.name} ».` }
  const t = opTotals(lines, isSale ? o.discount : 0, isSale ? o.taxRate : 0)
  const paid = o.paid ?? t.total
  if (!(paid >= 0) || paid > t.total) return 'Le montant payé doit être compris entre 0 et le total.'
  const at = nowIso()
  lines.forEach(l => {
    let p = d.products.find(x => x.id === l.productId)
    if (isSale) { if (p) p.stock -= l.qty; return }
    if (!p) { p = { id: l.productId, name: l.name, price: l.salePrice ?? l.price, cost: l.cost, stock: 0, min: 5, category: l.category || 'Divers', barcode: l.barcode, createdAt: at }; d.products.push(p) }
    p.stock += l.qty; p.cost = l.price; if (l.salePrice) p.price = l.salePrice
    if (l.category && !p.category) p.category = l.category
    if (l.barcode && !p.barcode) p.barcode = l.barcode
  })
  const op: Op = { id: uid(), date: at.slice(0, 10), at, partyId, payment, lines, ...t, paid, by: o.by }
  d[kind].unshift(op)
  return op
}

/** Annule une vente/un achat : le stock est rétabli (l'opération reste visible, marquée « annulée »). */
export function cancelOperation(d: ShopData, kind: OpKind, id: string, by: string): string | null {
  const op = d[kind].find(o => o.id === id)
  if (!op) return 'Opération introuvable.'
  if (op.cancelled) return 'Cette opération est déjà annulée.'
  const isSale = kind === 'sales'
  if (isSale && d.returns.some(r => r.saleId === id)) return 'Annulation impossible : des retours existent pour cette vente.'
  if (!isSale) for (const l of op.lines) {
    const p = d.products.find(x => x.id === l.productId); const need = sum(op.lines.filter(x => x.productId === l.productId).map(x => x.qty))
    if (p && p.stock < need) return `Annulation impossible : « ${p.name} » a déjà été en partie vendu (stock ${p.stock}).`
  }
  op.lines.forEach(l => { const p = d.products.find(x => x.id === l.productId); if (p) p.stock += isSale ? l.qty : -l.qty })
  op.cancelled = { at: nowIso(), by }
  return null
}

/** Retour client : le produit revient en stock et le client est remboursé. */
export function returnItems(d: ShopData, saleId: string, productId: string, qty: number, method: string, by: string): string | null {
  const op = d.sales.find(o => o.id === saleId)
  if (!op || op.cancelled) return 'Vente introuvable ou annulée.'
  const lines = op.lines.filter(l => l.productId === productId)
  if (!lines.length) return 'Ce produit ne figure pas dans cette vente.'
  const sold = sum(lines.map(l => l.qty)), back = sum(d.returns.filter(r => r.saleId === saleId && r.productId === productId).map(r => r.qty))
  if (!(qty > 0) || qty > sold - back) return `Quantité invalide (maximum ${sold - back}).`
  const l = lines[0], ratio = op.subtotal > 0 ? op.total / op.subtotal : 1, at = nowIso()
  const p = d.products.find(x => x.id === productId); if (p) p.stock += qty
  d.returns.unshift({ id: uid(), at, date: at.slice(0, 10), saleId, productId, name: l.name, qty, unitPrice: l.price, unitCost: l.cost, amount: Math.round(qty * l.price * ratio), method, by })
  return null
}
