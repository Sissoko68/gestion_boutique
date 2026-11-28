export type Role = 'superadmin' | 'proprietaire' | 'gerant' | 'caissier' | 'magasinier' | 'vendeur'
export interface User { id: string; name: string; email: string; password: string; role: Role; shopId?: string; shopIds?: string[]; active: boolean; phone?: string; createdAt?: string }
export interface Shop { id: string; name: string; address: string; phone: string; currency: string; plan: 'abonnement' | 'licence'; active: boolean; startsAt?: string; expiresAt?: string; taxRate?: number; alertPhone?: string; permissions?: Partial<Record<Role, { pages: string[]; actions: string[] }>> }
export interface Product { id: string; name: string; price: number; cost: number; stock: number; min: number; category: string; barcode?: string; createdAt?: string }
export interface Person { id: string; name: string; phone: string; email: string; createdAt?: string }
export interface Line { productId: string; name: string; qty: number; price: number; cost: number; salePrice?: number; category?: string; barcode?: string }
export interface Op { id: string; date: string; at: string; partyId: string; payment: string; lines: Line[]; subtotal: number; discount: number; tax: number; total: number; paid: number; by: string; cancelled?: { at: string; by: string } }
export interface Payment { id: string; at: string; date: string; kind: 'client' | 'supplier'; partyId: string; amount: number; method: string; by: string }
export interface Return { id: string; at: string; date: string; saleId: string; productId: string; name: string; qty: number; unitPrice: number; unitCost: number; amount: number; method: string; by: string }
export interface Tx { id: string; date: string; type: 'recette' | 'depense'; label: string; amount: number; method: string; createdAt?: string }
export interface Inventory { id: string; at: string; by: string; lines: { productId: string; name: string; expected: number; counted: number }[] }
export interface Closing { id: string; at: string; date: string; by: string; opening: number; expected: number; counted: number; diff: number; note: string }
export interface ShopData { products: Product[]; clients: Person[]; suppliers: Person[]; sales: Op[]; purchases: Op[]; txs: Tx[]; payments: Payment[]; returns: Return[]; inventories: Inventory[]; closings: Closing[]; history: { at: string; text: string; kind?: 'in' | 'out'; amount?: number }[] }
export interface Prefs { lang: 'fr' | 'en'; theme: 'light' | 'dark' | 'auto'; hour12: boolean }
export interface State { users: User[]; shops: Shop[]; data: Record<string, ShopData>; session: string | null; prefs?: Prefs; activeShop?: string | null }
export type OpKind = 'sales' | 'purchases'
export interface Registration { name: string; email: string; password: string; shopName: string; plan: 'abonnement' | 'licence'; months: number; phone?: string }
/** Ligne de la page Recettes / Dépenses (auto = calculée à partir des ventes, achats, règlements, retours). */
export interface Row { id: string; at: string; date: string; label: string; amount: number; method: string; auto: boolean }
