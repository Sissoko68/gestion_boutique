import { initializeApp, deleteApp } from 'firebase/app'
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, updatePassword } from 'firebase/auth'
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, addDoc } from 'firebase/firestore'
import { Shop, ShopData, User } from './types'
import { normalizeData } from './logic/seed'

const env = import.meta.env
const cfg = { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID }
/** Firebase est actif seulement si le fichier .env est rempli. Sinon : mode local. */
export const firebaseOn = Boolean(cfg.apiKey && cfg.projectId)
const app: any = firebaseOn ? initializeApp(cfg) : null
export const auth: any = firebaseOn ? getAuth(app) : null
export const db: any = firebaseOn ? getFirestore(app) : null
export { onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updatePassword, doc, setDoc, deleteDoc, collection, addDoc }

/** Firestore refuse `undefined` : on nettoie avant d'écrire. */
export const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

/** Crée un compte Firebase Auth sans déconnecter l'utilisateur actuel (via une 2e instance). */
export async function createAuthUser(email: string, password: string) {
  const sec = initializeApp(cfg, 'sec' + Date.now())
  try { const a = getAuth(sec); const c = await createUserWithEmailAndPassword(a, email, password); await signOut(a); return c.user.uid }
  finally { await deleteApp(sec) }
}

/** Charge le profil, les boutiques (une ou plusieurs) et, selon le rôle, l'équipe depuis Firestore. */
export async function fetchAccount(uid: string) {
  const me = await getDoc(doc(db, 'users', uid))
  if (!me.exists()) throw new Error('Profil introuvable. Contactez l’administrateur.')
  const user = { ...me.data(), id: uid, password: '' } as User
  if (!user.active) throw new Error('Ce compte est suspendu ou désactivé.')
  const users: User[] = [user], shops: Shop[] = [], data: Record<string, ShopData> = {}
  const add = (d: any) => d.id !== uid && users.push({ ...d.data(), id: d.id, password: '' } as User)
  if (user.role === 'superadmin') {
    (await getDocs(collection(db, 'users'))).forEach(add)
    ;(await getDocs(collection(db, 'shops'))).forEach(d => { shops.push(d.data().shop) })
  } else {
    const ids = (user.shopIds?.length ? user.shopIds : [user.shopId!]).filter(Boolean)
    const docs = await Promise.all(ids.map(id => getDoc(doc(db, 'shops', id))))
    docs.forEach(sh => { if (sh.exists()) { const v = sh.data(); shops.push(v.shop); data[v.shop.id] = normalizeData(v.data) } })
    if (shops.length && shops.every(x => !x.active)) throw new Error('Cette boutique est suspendue.')
    if (user.role === 'proprietaire' || user.role === 'gerant') (await getDocs(query(collection(db, 'users'), where('shopId', 'in', ids.slice(0, 10))))).forEach(add)
  }
  return { user, users, shops, data }
}
