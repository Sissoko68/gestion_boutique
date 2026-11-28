import { Role, Shop } from './types'
export const ICONS: Record<string, string> = { dashboard: '🏠', products: '📦', sales: '🛒', purchases: '🛍️', returns: '↩️', debts: '🧾', incomes: '💵', expenses: '💳', clients: '👥', suppliers: '🚚', inventory: '📋', cash: '🧮', reports: '📊', journal: '📜', employees: '🧑‍💼', settings: '⚙️', admin: '🛡️' }
export const OWNER_PAGES = ['dashboard', 'products', 'sales', 'purchases', 'returns', 'debts', 'incomes', 'expenses', 'clients', 'suppliers', 'inventory', 'cash', 'reports', 'journal', 'employees', 'settings']
/** Pages par défaut de chaque rôle (le propriétaire peut les modifier dans Paramètres → Droits des rôles). */
export const ACCESS: Record<Role, string[]> = {
  superadmin: ['admin', 'settings'],
  proprietaire: OWNER_PAGES,
  gerant: OWNER_PAGES.filter(p => p !== 'employees'),
  caissier: ['dashboard', 'sales', 'returns', 'debts', 'incomes', 'expenses', 'clients', 'cash', 'settings'],
  magasinier: ['dashboard', 'products', 'purchases', 'suppliers', 'inventory', 'settings'],
  vendeur: ['dashboard', 'sales', 'returns', 'products', 'clients', 'settings']
}
const P = 'proprietaire', G = 'gerant', C = 'caissier', M = 'magasinier', V = 'vendeur'
/** Actions et rôles qui les ont par défaut. */
export const ACTIONS: Record<string, Role[]> = {
  'product.edit': [P, G, M], 'sale.create': [P, G, C, V], 'sale.cancel': [P, G], 'purchase.create': [P, G, M], 'purchase.cancel': [P, G],
  'return.create': [P, G, C, V], 'debt.pay': [P, G, C], 'tx.add': [P, G, C], 'tx.edit': [P, G], 'client.manage': [P, G, C, V], 'supplier.manage': [P, G, M],
  'inventory.do': [P, G, M], 'cash.close': [P, G, C], 'discount.give': [P, G, C], 'finance.view': [P, G, C], 'cost.view': [P, G, M], 'data.export': [P, G]
}
export const ACTION_LABELS: Record<string, string> = {
  'product.edit': 'Modifier les produits (prix, stock, seuil)', 'sale.create': 'Enregistrer des ventes', 'sale.cancel': 'Annuler des ventes', 'purchase.create': 'Enregistrer des achats', 'purchase.cancel': 'Annuler des achats',
  'return.create': 'Enregistrer des retours clients', 'debt.pay': 'Encaisser / régler des dettes', 'tx.add': 'Ajouter des recettes et des dépenses', 'tx.edit': 'Modifier ou supprimer des recettes et dépenses',
  'client.manage': 'Gérer les clients', 'supplier.manage': 'Gérer les fournisseurs', 'inventory.do': 'Faire un inventaire', 'cash.close': 'Clôturer la caisse', 'discount.give': 'Accorder des remises',
  'finance.view': 'Voir les chiffres financiers (recettes, dépenses, bénéfice, dettes)', 'cost.view': 'Voir les prix d’achat', 'data.export': 'Exporter une sauvegarde'
}
// Réservé au propriétaire, quoi que dise la configuration.
const OWNER_ONLY_ACTIONS = ['employee.manage', 'shop.edit', 'shop.create', 'data.import', 'data.reset']
const OWNER_ONLY_PAGES = ['employees']
let cfg: Shop['permissions']
/** Mis à jour par le Provider avec les droits configurés de la boutique active. */
export const setPerms = (p: Shop['permissions']) => { cfg = p }
export const defaultPages = (role: Role) => ACCESS[role]
export const defaultActions = (role: Role) => Object.keys(ACTIONS).filter(a => ACTIONS[a].includes(role))

/** Pages visibles pour un rôle : celles choisies par le propriétaire (le tableau de bord et les paramètres restent toujours accessibles). */
export const pagesFor = (role: Role): string[] => {
  if (role === 'superadmin' || role === 'proprietaire') return ACCESS[role]
  const base = cfg?.[role]?.pages ?? ACCESS[role]
  return [...new Set(['dashboard', ...base.filter(p => OWNER_PAGES.includes(p) && !OWNER_ONLY_PAGES.includes(p)), 'settings'])]
}
/** Action autorisée ? Le propriétaire peut tout faire ; les autres rôles suivent les droits choisis. */
export const can = (role: Role | undefined, action: string) => {
  if (!role || role === 'superadmin') return false
  if (role === 'proprietaire') return true
  if (OWNER_ONLY_ACTIONS.includes(action)) return false
  const c = cfg?.[role]
  return c ? c.actions.includes(action) : (ACTIONS[action] ?? []).includes(role)
}
export const canAccess = (role: Role, page: string) => pagesFor(role).includes(page)
