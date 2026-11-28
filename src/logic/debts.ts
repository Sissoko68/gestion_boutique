import { ShopData } from '../types'
import { nowIso, sum, uid } from '../utils'
export type DebtKind = 'client' | 'supplier'

/** Solde d'une personne : total des opérations − montants déjà payés − règlements enregistrés. */
export const balance = (d: ShopData, kind: DebtKind, partyId: string) => {
  const ops = (kind === 'client' ? d.sales : d.purchases).filter(o => !o.cancelled && o.partyId === partyId)
  return sum(ops.map(o => o.total - o.paid)) - sum(d.payments.filter(p => p.kind === kind && p.partyId === partyId).map(p => p.amount))
}
export const debtors = (d: ShopData, kind: DebtKind) =>
  (kind === 'client' ? d.clients : d.suppliers).map(party => ({ party, due: balance(d, kind, party.id) })).filter(x => x.due > 0)

/** Enregistre un règlement partiel ou total d'une dette. */
export function recordPayment(d: ShopData, kind: DebtKind, partyId: string, amount: number, method: string, by: string): string | null {
  if (!partyId) return 'Choisissez une personne.'
  if (!(amount > 0)) return 'Le montant doit être supérieur à 0.'
  const due = balance(d, kind, partyId)
  if (amount > due) return `Le montant dépasse la dette (${Math.round(due)}).`
  const at = nowIso()
  d.payments.unshift({ id: uid(), at, date: at.slice(0, 10), kind, partyId, amount, method, by })
  return null
}
