import { ShopData } from '../types'
import { normalizeData } from './seed'
const KEYS = ['products', 'clients', 'suppliers', 'sales', 'purchases', 'txs']
/** Lit une sauvegarde JSON (fichier exporté par l'application). */
export function parseBackup(text: string): { data?: ShopData; error?: string } {
  let o: any
  try { o = JSON.parse(text) } catch { return { error: 'Fichier illisible (JSON invalide).' } }
  const d = o?.data ?? o
  if (!d || !KEYS.every(k => Array.isArray(d[k]))) return { error: 'Ce fichier n’est pas une sauvegarde de Gestion de Boutique.' }
  return { data: normalizeData(d) }
}
