import { Prefs, ShopData, State } from '../types'
export const DEFAULT_PREFS: Prefs = { lang: 'fr', theme: 'light', hour12: false }
export const emptyData = (): ShopData => ({ products: [], clients: [], suppliers: [], sales: [], purchases: [], txs: [], payments: [], returns: [], inventories: [], closings: [], history: [] })
/** Complète les champs manquants (anciennes sauvegardes, anciens documents Firebase). */
export const normalizeData = (d: any): ShopData => ({ ...emptyData(), ...d })
/** Données de départ. `demo=false` (mode Firebase) : aucun compte de démonstration. */
export const seed = (demo = true): State => {
  if (!demo) return { users: [], shops: [], data: {}, session: null, prefs: DEFAULT_PREFS }
  const d = emptyData()
  d.products = [
    { id: 'p1', name: 'Riz 25 kg', price: 15000, cost: 12500, stock: 20, min: 5, category: 'Alimentation', barcode: '6001' },
    { id: 'p2', name: 'Huile 5 L', price: 6500, cost: 5200, stock: 3, min: 5, category: 'Alimentation', barcode: '6002' },
    { id: 'p3', name: 'Sucre 1 kg', price: 700, cost: 550, stock: 50, min: 10, category: 'Alimentation', barcode: '6003' }]
  d.clients = [{ id: 'c1', name: 'Client comptoir', phone: '70000000', email: '' }]
  d.suppliers = [{ id: 'f1', name: 'Grossiste Bamako', phone: '70000001', email: '' }]
  const now = new Date().toISOString(), end = new Date(Date.now() + 30 * 864e5).toISOString()
  return {
    users: [
      { id: 'u0', name: 'Super Admin', email: 'admin@boutique.ml', password: 'admin123', role: 'superadmin', active: true },
      { id: 'u1', name: 'Propriétaire Démo', email: 'demo@boutique.ml', password: 'demo123', role: 'proprietaire', shopId: 's1', shopIds: ['s1'], active: true }],
    shops: [{ id: 's1', name: 'Boutique Démo', address: 'Bamako', phone: '', currency: 'FCFA', plan: 'abonnement', active: true, startsAt: now, expiresAt: end, taxRate: 0 }],
    data: { s1: d }, session: null, prefs: DEFAULT_PREFS, activeShop: 's1'
  }
}
