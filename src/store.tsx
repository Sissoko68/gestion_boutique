import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { Prefs, Registration, Shop, ShopData, State, User } from './types'
import { DEFAULT_PREFS, emptyData, normalizeData, seed } from './logic/seed'
import { authenticate, createOwner, createShop, emailTaken } from './logic/auth'
import { activateLicence, isExpired, renew } from './logic/subscription'
import { nowIso, setLocale, uid } from './utils'
import { setLang } from './i18n'
import { setPerms } from './permissions'
import { auth, clean, createAuthUser, createUserWithEmailAndPassword, db, deleteDoc, doc, fetchAccount, firebaseOn, onAuthStateChanged, sendPasswordResetEmail, setDoc, signInWithEmailAndPassword, signOut, updatePassword } from './firebase'

// Les pages importent tout depuis './store' : on ré-exporte types, utilitaires et logique métier.
export * from './types'
export * from './utils'
export * from './i18n'
export * from './permissions'
export * from './ui'
export * from './logic/stats'
export * from './logic/operations'
export * from './logic/money'
export * from './logic/debts'
export * from './logic/finance'
export * from './logic/subscription'
export * from './logic/cash'
export * from './logic/inventory'
export * from './logic/backup'
export * from './logic/alerts'
export * from './logic/csv'
export * from './logic/receipt'
export * from './logic/search'
export * from './logic/seed'
export * from './logic/phone'
export { firebaseOn } from './firebase'

type Account = Awaited<ReturnType<typeof fetchAccount>>
type Sync = 'ok' | 'pending' | 'offline'
interface Ctx {
  state: State; user?: User; shop?: Shop; data?: ShopData; prefs: Prefs; myShops: Shop[]; expired: boolean; sync: Sync
  mutate: (fn: (s: State) => void) => void
  edit: (fn: (d: ShopData) => void, log?: string, kind?: 'in' | 'out', amount?: number) => void
  /** Essaie l'action sur une copie : retourne le message d'erreur, ou applique et retourne null. */
  act: (fn: (d: ShopData) => unknown, log?: string, kind?: 'in' | 'out', amount?: number) => string | null
  setPrefs: (p: Partial<Prefs>) => void
  login: (email: string, pw: string) => Promise<string | null>
  register: (v: Registration) => Promise<string | null>
  logout: () => void
  resetPassword: (email: string) => Promise<string | null>
  changePassword: (pw: string) => Promise<string | null>
  saveProfile: (name: string, phone: string) => void
  saveEmployee: (e: any) => Promise<string | null>
  removeEmployee: (id: string) => Promise<void>
  setEmployeeActive: (id: string, active: boolean) => Promise<void>
  switchShop: (id: string) => void
  addShop: (name: string, plan: 'abonnement' | 'licence', months: number) => Promise<string | null>
  renewShop: (id: string, months: number | 'licence') => void
  importData: (d: ShopData) => void
}
const C = createContext<Ctx>(null as any)
export const useApp = () => useContext(C)
const KEY = 'gdb3'

/** État global (persisté en local, synchronisé avec Firebase si configuré). Contient seulement le câblage React. */
export function Provider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => {
    try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch {}
    return seed(!firebaseOn)
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])
  const mutate: Ctx['mutate'] = fn => setState(p => { const s = structuredClone(p); fn(s); return s })

  const user = state.users.find(u => u.id === state.session)
  const myIds = user?.shopIds?.length ? user.shopIds : user?.shopId ? [user.shopId] : []
  const sid = user && myIds.includes(state.activeShop ?? '') ? state.activeShop! : myIds[0]
  const shop = state.shops.find(s => s.id === sid)
  const data = sid ? normalizeData(state.data[sid] ?? emptyData()) : undefined
  const myShops = state.shops.filter(s => myIds.includes(s.id))
  const expired = !!shop && user?.role !== 'superadmin' && isExpired(shop)
  const prefs: Prefs = { ...DEFAULT_PREFS, ...state.prefs }
  setLang(prefs.lang); setLocale(shop?.currency ?? 'FCFA', prefs.lang, prefs.hour12); setPerms(shop?.permissions)

  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = prefs.theme === 'auto' ? (m.matches ? 'dark' : 'light') : prefs.theme }
    apply(); m.addEventListener('change', apply); return () => m.removeEventListener('change', apply)
  }, [prefs.theme])
  useEffect(() => { document.documentElement.lang = prefs.lang }, [prefs.lang])

  // Firebase : restauration de session + synchronisation (reprise automatique au retour de la connexion)
  const busy = useRef(false), sessionRef = useRef<string | null>(null)
  sessionRef.current = state.session
  const [sync, setSync] = useState<Sync>('ok'), [tick, setTick] = useState(0)
  useEffect(() => {
    const on = () => setTick(t => t + 1), off = () => setSync('offline')
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  const adopt = (a: Account) => mutate(s => { s.users = a.users; s.shops = a.shops; s.data = { ...s.data, ...a.data }; s.session = a.user.id; s.activeShop = a.user.shopIds?.[0] ?? a.user.shopId ?? null })
  useEffect(() => {
    if (!firebaseOn) return
    return onAuthStateChanged(auth, u => {
      if (busy.current) return
      if (!u) mutate(s => { s.session = null })
      else if (sessionRef.current !== u.uid) fetchAccount(u.uid).then(adopt).catch(() => {})
    })
  }, [])
  useEffect(() => {
    if (!firebaseOn || !user) return
    setSync(navigator.onLine ? 'pending' : 'offline')
    const t = setTimeout(() => {
      const done = () => setSync('ok'), fail = () => setSync(navigator.onLine ? 'pending' : 'offline')
      if (user.role === 'superadmin') {
        state.shops.forEach(x => setDoc(doc(db, 'shops', x.id), clean({ shop: x }), { merge: true }).then(done).catch(fail))
        state.users.forEach(u => u.role !== 'superadmin' && setDoc(doc(db, 'users', u.id), clean({ ...u, password: '' }), { merge: true }).catch(fail))
      } else if (shop && data) {
        setDoc(doc(db, 'shops', shop.id), clean({ shop, data })).then(done).catch(fail)
        if (user.role === 'proprietaire') setDoc(doc(db, 'users', user.id), clean({ shopIds: user.shopIds ?? [] }), { merge: true }).catch(fail)
      }
    }, 800)
    return () => clearTimeout(t)
  }, [state.shops, state.users, state.data, state.activeShop, tick])

  const edit: Ctx['edit'] = (fn, log, kind, amount) => mutate(s => {
    const d = (s.data[sid!] = normalizeData(s.data[sid!])); fn(d)
    if (log) { d.history.unshift({ at: nowIso(), text: `${user!.name} : ${log}`, kind, amount }); d.history.length = Math.min(d.history.length, 500) }
  })
  const act: Ctx['act'] = (fn, log, kind, amount) => {
    const r = fn(structuredClone(data!))
    if (typeof r === 'string') return r
    edit(d => { fn(d) }, log, kind, amount); return null
  }
  const setPrefs: Ctx['setPrefs'] = p => mutate(s => { s.prefs = { ...DEFAULT_PREFS, ...s.prefs, ...p } })

  const login: Ctx['login'] = async (email, pw) => {
    if (!firebaseOn) {
      const r = authenticate(state, email, pw)
      if (r.error) return r.error
      mutate(s => { s.session = r.user!.id; s.activeShop = r.user!.shopIds?.[0] ?? r.user!.shopId ?? null }); return null
    }
    busy.current = true
    try { const c = await signInWithEmailAndPassword(auth, email, pw); adopt(await fetchAccount(c.user.uid)); return null }
    catch (e: any) { await signOut(auth).catch(() => {}); return String(e?.code ?? '').startsWith('auth/') ? 'Email ou mot de passe incorrect.' : (e?.message ?? 'Erreur de connexion.') }
    finally { busy.current = false }
  }
  const register: Ctx['register'] = async v => {
    if (!firebaseOn) {
      if (emailTaken(state.users, v.email)) return 'Cet email est déjà utilisé.'
      mutate(s => { createOwner(s, v) }); return null
    }
    busy.current = true
    try {
      const c = await createUserWithEmailAndPassword(auth, v.email, v.password)
      const tmp = structuredClone(state), { user: u, shop: sh } = createOwner(tmp, v, c.user.uid)
      await setDoc(doc(db, 'users', u.id), clean({ ...u, password: '' }))
      await setDoc(doc(db, 'shops', sh.id), clean({ shop: sh, data: tmp.data[sh.id] }))
      setState(tmp); return null
    } catch (e: any) { return e?.code === 'auth/email-already-in-use' ? 'Cet email est déjà utilisé.' : (e?.message ?? 'Erreur lors de l’inscription.') }
    finally { busy.current = false }
  }
  const logout = () => { if (firebaseOn) signOut(auth).catch(() => {}); mutate(s => { s.session = null }) }
  const resetPassword: Ctx['resetPassword'] = async email => {
    if (!firebaseOn) return null
    try { await sendPasswordResetEmail(auth, email); return null } catch { return 'Impossible d’envoyer l’email. Vérifiez l’adresse.' }
  }
  const changePassword: Ctx['changePassword'] = async pw => {
    if (firebaseOn) { try { await updatePassword(auth.currentUser, pw); return null } catch { return 'Reconnectez-vous puis réessayez.' } }
    mutate(s => { s.users.find(x => x.id === user!.id)!.password = pw }); return null
  }
  const saveProfile: Ctx['saveProfile'] = (name, phone) => {
    mutate(s => { Object.assign(s.users.find(x => x.id === user!.id)!, { name, phone }) })
    if (firebaseOn) setDoc(doc(db, 'users', user!.id), clean({ name, phone }), { merge: true }).catch(console.error)
  }
  const log = (s: State, text: string) => { const d = (s.data[sid!] = normalizeData(s.data[sid!])); d.history.unshift({ at: nowIso(), text: `${user!.name} : ${text}` }) }
  const saveEmployee: Ctx['saveEmployee'] = async e => {
    const ex = state.users.find(u => u.id === e.id)
    if (!ex && emailTaken(state.users, e.email)) return 'Cet email est déjà utilisé.'
    let id = ex?.id
    if (!ex && firebaseOn) {
      try { id = await createAuthUser(e.email, e.password) }
      catch (x: any) { return x?.code === 'auth/email-already-in-use' ? 'Cet email est déjà utilisé.' : 'Création impossible (mot de passe : 6 caractères minimum).' }
    }
    const u: User = { ...(ex ?? {}), id: id ?? uid(), name: e.name, email: e.email, phone: e.phone, role: e.role, shopId: sid, active: ex?.active ?? true,
      password: e.password || ex?.password || '', createdAt: ex?.createdAt ?? e.createdAt ?? nowIso() }
    if (firebaseOn) await setDoc(doc(db, 'users', u.id), clean({ ...u, password: '' }))
    mutate(s => { const i = s.users.findIndex(x => x.id === u.id); i < 0 ? s.users.push(u) : (s.users[i] = u); log(s, `employé « ${u.name} » (${u.role}) enregistré`) })
    return null
  }
  const removeEmployee: Ctx['removeEmployee'] = async id => {
    if (firebaseOn) await deleteDoc(doc(db, 'users', id))
    mutate(s => { const u = s.users.find(x => x.id === id); s.users = s.users.filter(x => x.id !== id); if (u) log(s, `employé « ${u.name} » supprimé`) })
  }
  const setEmployeeActive: Ctx['setEmployeeActive'] = async (id, active) => {
    if (firebaseOn) await setDoc(doc(db, 'users', id), { active }, { merge: true })
    mutate(s => { const u = s.users.find(x => x.id === id); if (u) { u.active = active; log(s, `employé « ${u.name} » ${active ? 'réactivé' : 'désactivé'}`) } })
  }
  const switchShop: Ctx['switchShop'] = id => mutate(s => { s.activeShop = id })
  const addShop: Ctx['addShop'] = async (name, plan, months) => {
    const tmp = structuredClone(state), sh = createShop(tmp, name, plan, months)
    const me = tmp.users.find(u => u.id === user!.id)!; me.shopIds = [...(me.shopIds ?? [me.shopId!]), sh.id]; tmp.activeShop = sh.id
    try {
      if (firebaseOn) {
        await setDoc(doc(db, 'shops', sh.id), clean({ shop: sh, data: tmp.data[sh.id] }))
        await setDoc(doc(db, 'users', me.id), clean({ shopIds: me.shopIds }), { merge: true })
      }
      setState(tmp); return null
    } catch { return 'Impossible de créer la boutique. Vérifiez la connexion.' }
  }
  const renewShop: Ctx['renewShop'] = (id, months) => mutate(s => { const x = s.shops.find(a => a.id === id)!; months === 'licence' ? activateLicence(x) : renew(x, months) })
  const importData: Ctx['importData'] = d => mutate(s => { s.data[sid!] = d; log(s, 'données restaurées depuis une sauvegarde') })

  return <C.Provider value={{ state, user, shop, data, prefs, myShops, expired, sync, mutate, edit, act, setPrefs, login, register, logout, resetPassword, changePassword, saveProfile, saveEmployee, removeEmployee, setEmployeeActive, switchShop, addShop, renewShop, importData }}>{children}</C.Provider>
}
