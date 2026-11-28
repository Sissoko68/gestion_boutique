import { Registration, Shop, State, User } from '../types'
import { nowIso, uid } from '../utils'
import { emptyData } from './seed'
import { startPlan } from './subscription'

export const emailTaken = (users: User[], email: string) => users.some(u => u.email.toLowerCase() === email.toLowerCase())

/** Vérifie les identifiants et l'état du compte/de la boutique (mode local). */
export function authenticate(s: State, email: string, pw: string): { user?: User; error?: string } {
  const user = s.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pw)
  if (!user) return { error: 'Email ou mot de passe incorrect.' }
  const shop = s.shops.find(x => x.id === user.shopId)
  if (!user.active || (shop && !shop.active)) return { error: 'Ce compte est suspendu ou désactivé.' }
  return { user }
}

/** Crée une boutique (avec sa formule) et ses données vides. */
export function createShop(s: State, name: string, plan: 'abonnement' | 'licence', months: number): Shop {
  const shop: Shop = { id: uid(), name, address: '', phone: '', currency: 'FCFA', plan, active: true, taxRate: 0 }
  startPlan(shop, plan, months); s.shops.push(shop); s.data[shop.id] = emptyData(); return shop
}
/** Crée une boutique et son propriétaire, ouvre la session. `id` = uid Firebase si fourni. */
export function createOwner(s: State, v: Registration, id = uid()): { user: User; shop: Shop } {
  const shop = createShop(s, v.shopName, v.plan, v.months || 1); shop.phone = v.phone ?? ''
  const user: User = { id, name: v.name, email: v.email, password: v.password, role: 'proprietaire', shopId: shop.id, shopIds: [shop.id], active: true, phone: v.phone, createdAt: nowIso() }
  s.users.push(user); s.session = id; s.activeShop = shop.id
  return { user, shop }
}
