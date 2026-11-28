import { ShopData } from '../types'
import { nowIso, uid } from '../utils'
/** Inventaire : le stock devient la quantité comptée. Retourne une erreur ou null. */
export function applyInventory(d: ShopData, counts: Record<string, number>, by: string): string | null {
  const lines = d.products.filter(p => counts[p.id] !== undefined && !Number.isNaN(counts[p.id])).map(p => ({ productId: p.id, name: p.name, expected: p.stock, counted: counts[p.id] }))
  if (!lines.length) return 'Saisissez au moins une quantité comptée.'
  if (lines.some(l => !(l.counted >= 0) || !Number.isInteger(l.counted))) return 'Les quantités comptées doivent être des nombres entiers positifs.'
  lines.forEach(l => { d.products.find(p => p.id === l.productId)!.stock = l.counted })
  d.inventories.unshift({ id: uid(), at: nowIso(), by, lines }); return null
}
