import { ShopData } from '../types'
import { waNumber } from './phone'
export const lowStockText = (shopName: string, d: ShopData) => {
  const low = d.products.filter(p => p.stock <= p.min)
  return low.length ? `⚠️ ${shopName} – stock faible :\n` + low.map(p => `- ${p.name} : ${p.stock} (seuil ${p.min})`).join('\n') : `${shopName} : aucun produit en stock faible.`
}
/** Liens gratuits (aucune API) : l'utilisateur envoie le message depuis son téléphone. */
export const waLink = (phone: string, text: string) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`
export const smsLink = (phone: string, text: string) => `sms:${phone ? '+' + waNumber(phone) : ''}?body=${encodeURIComponent(text)}`
