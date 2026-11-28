import { Shop } from '../types'
import { addMonths, daysLeft, nowIso } from '../utils'
export const PLAN_MONTHS = [1, 3, 6, 12]
/** Un abonnement dont la date de fin est passée est expiré. Une licence n'expire pas. */
export const isExpired = (s: Shop, now = Date.now()) => s.plan === 'abonnement' && !!s.expiresAt && new Date(s.expiresAt).getTime() < now
/** Jours restants (null pour une licence). */
export const remainingDays = (s: Shop, now = Date.now()) => s.plan === 'licence' || !s.expiresAt ? null : daysLeft(s.expiresAt, now)
export function startPlan(s: Shop, plan: 'abonnement' | 'licence', months: number, now = nowIso()) {
  s.plan = plan; s.startsAt = now; s.expiresAt = plan === 'abonnement' ? addMonths(now, months) : undefined
}
/** Prolonge l'abonnement à partir de la date de fin (ou de maintenant si déjà expiré). */
export function renew(s: Shop, months: number, now = Date.now()) {
  const base = s.expiresAt && new Date(s.expiresAt).getTime() > now ? s.expiresAt : new Date(now).toISOString()
  s.plan = 'abonnement'; s.expiresAt = addMonths(base, months); s.active = true
}
export const activateLicence = (s: Shop) => { s.plan = 'licence'; s.expiresAt = undefined; s.active = true }
