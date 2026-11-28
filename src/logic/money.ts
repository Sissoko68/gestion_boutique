import { Line } from '../types'
import { sum } from '../utils'
/** Sous-total, remise (plafonnée), TVA et total d'une vente. */
export function opTotals(lines: Line[], discount = 0, taxRate = 0) {
  const subtotal = sum(lines.map(l => l.qty * l.price))
  const d = Math.min(Math.max(discount || 0, 0), subtotal)
  const tax = Math.round(((subtotal - d) * (taxRate || 0)) / 100)
  return { subtotal, discount: d, tax, total: subtotal - d + tax }
}
