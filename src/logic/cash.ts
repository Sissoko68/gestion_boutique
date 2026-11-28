import { Closing, ShopData } from '../types'
import { nowIso, sum, uid } from '../utils'
import { expenseRows, incomeRows } from './finance'

/** Mouvements d'espèces d'un jour : entrées, sorties. */
export function cashDay(d: ShopData, date: string) {
  const inn = sum(incomeRows(d).filter(r => r.date === date && r.method === 'Espèces').map(r => r.amount))
  const out = sum(expenseRows(d).filter(r => r.date === date && r.method === 'Espèces').map(r => r.amount))
  return { in: inn, out, net: inn - out }
}
/** Clôture de caisse : attendu = fonds de départ + entrées − sorties ; écart = compté − attendu. */
export function closeCash(d: ShopData, date: string, opening: number, counted: number, note: string, by: string): string | null {
  if (!(opening >= 0) || !(counted >= 0)) return 'Les montants doivent être positifs.'
  const expected = opening + cashDay(d, date).net, at = nowIso()
  const c: Closing = { id: uid(), at, date, by, opening, expected, counted, diff: counted - expected, note }
  d.closings.unshift(c); return null
}
