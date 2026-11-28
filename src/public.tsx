import { useState, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp, firebaseOn, PLAN_MONTHS } from './store'
import { Logo } from './Logo'
import { PhoneInput } from './Inputs'
import { CONTACT } from './config'
import { db, addDoc, collection } from './firebase'

const FEATURES = [
  ['📦', 'Stocks en temps réel', 'Chaque achat alimente automatiquement votre stock. Alerte dès qu’un produit s’épuise.'],
  ['🛒', 'Ventes rapides', 'Enregistrez une vente en quelques secondes : le stock se met à jour tout seul.'],
  ['🛍️', 'Achats & fournisseurs', 'Les produits achetés arrivent directement en stock, sans double saisie.'],
  ['💰', 'Dépenses & recettes', 'Suivez chaque franc qui entre et qui sort, avec la date et l’heure exactes.'],
  ['📊', 'Bénéfices automatiques', 'Fini les erreurs de calcul : bénéfices et pertes calculés pour vous.'],
  ['👥', 'Équipe & rôles', 'Caissier, magasinier, vendeur… chacun voit uniquement ce qui le concerne.']]
const STEPS = [['1', 'Créez votre compte', 'Inscrivez-vous et créez votre boutique en 2 minutes.'], ['2', 'Enregistrez vos achats', 'Vos produits apparaissent automatiquement en stock.'], ['3', 'Vendez et suivez', 'Ventes, dépenses, bénéfices : tout est calculé en direct.']]
const FAQ = [
  ['Mes données sont-elles séparées de celles des autres boutiques ?', 'Oui. Chaque boutique dispose de son propre espace, accessible uniquement à ses utilisateurs autorisés.'],
  ['Puis-je donner un accès limité à mes employés ?', 'Oui. Le propriétaire crée les comptes et choisit le rôle : gérant, caissier, magasinier ou vendeur.'],
  ['Cela fonctionne-t-il sur téléphone ?', 'Oui, l’application s’adapte aux ordinateurs, tablettes et téléphones.'],
  ['Comment payer ?', 'Par abonnement (période déterminée) ou par achat direct d’une licence.']]

const Head = ({ title, sub }: { title: string; sub: string }) => <header className="pagehead"><div className="wrap"><h1>{title}</h1><p>{sub}</p></div></header>

export const Home = () => (
  <>
    <section className="hero2"><div className="wrap hero-grid">
      <div><span className="badge">🏪 Pour les commerçants</span>
        <h1>Gérez votre boutique, <span className="hl">simplement.</span></h1>
        <p>Stocks, ventes, achats, clients, fournisseurs et bénéfices : tout au même endroit, sur ordinateur comme sur téléphone.</p>
        <div className="row"><Link to="/register" className="btn big light">Commencer maintenant</Link><Link to="/services" className="btn big outline">Découvrir</Link></div></div>
      <div className="mock"><div className="mock-head"><Logo size={28} /><b>Ma Boutique</b><span className="dot" /></div>
        <div className="mock-kpis"><div><small>Ventes</small><b>125 000 F</b></div><div><small>Bénéfice</small><b className="pos">+38 000 F</b></div></div>
        <div className="mock-bars">{[40, 65, 50, 80, 60, 95, 75].map((h, i) => <i key={i} style={{ height: h + '%' }} />)}</div>
        <div className="mock-row"><span>↑ Vente enregistrée</span><b className="pos">25 000 F</b></div><div className="mock-row"><span>↓ Achat effectué</span><b className="neg">40 000 F</b></div></div>
    </div></section>
    <section className="strip"><div className="wrap strip-grid">{[['100 %', 'en ligne'], ['Multi', 'boutiques'], ['Temps réel', 'stocks & ventes'], ['Mobile', 'responsive']].map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div></section>
    <section className="sec"><div className="wrap"><h2 className="center-t">Tout ce qu’il faut pour votre commerce</h2><p className="center-t muted">Une seule application, des outils simples.</p>
      <div className="feat">{FEATURES.map(([i, t, d]) => <div className="card feature" key={t}><span className="ico big">{i}</span><h3>{t}</h3><p className="muted">{d}</p></div>)}</div></div></section>
    <section className="sec alt"><div className="wrap"><h2 className="center-t">Comment ça marche ?</h2>
      <div className="feat">{STEPS.map(([n, t, d]) => <div className="step" key={n}><span className="num">{n}</span><h3>{t}</h3><p className="muted">{d}</p></div>)}</div></div></section>
    <section className="sec"><div className="wrap"><h2 className="center-t">Questions fréquentes</h2>
      <div className="faq">{FAQ.map(([q, a]) => <details key={q} className="card"><summary>{q}</summary><p className="muted">{a}</p></details>)}</div></div></section>
    <section className="cta"><div className="wrap"><h2>Prêt à simplifier la gestion de votre boutique ?</h2><Link to="/register" className="btn big light">Créer mon compte</Link></div></section>
  </>)

export const About = () => (
  <>
    <Head title="À propos" sub="Remplacer les cahiers et les feuilles volantes par un outil numérique fiable." />
    <div className="wrap sec"><div className="feat">
      {[['🎯', 'Notre mission', 'Aider les propriétaires et gérants de boutiques à mieux organiser leurs activités commerciales.'], ['💡', 'Notre origine', 'Née d’un constat simple : beaucoup de commerçants perdent du temps et de l’argent avec les enregistrements manuels.'], ['🔒', 'Nos valeurs', 'Simplicité, fiabilité et protection des données de chaque boutique.']].map(([i, t, d]) => <div className="card feature" key={t}><span className="ico big">{i}</span><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>
      <h2 className="center-t">L’équipe</h2>
      <div className="feat team">{[['Aly Guindo', 'Porteur du projet'], ['Mamadou Sissoko', 'Porteur du projet'], ['Oumar Dao', 'Porteur du projet']].map(([n, r]) => <div className="card feature" key={n}><span className="avatar">{n.split(' ').map(x => x[0]).join('')}</span><h3>{n}</h3><p className="muted">{r}</p></div>)}</div></div>
  </>)

export const Services = () => (
  <>
    <Head title="Nos services" sub="Tout ce dont une boutique a besoin pour bien se gérer." />
    <div className="wrap sec">
      <div className="feat">{[['📦', 'Produits & stocks', ['Création automatique via les achats', 'Alertes de stock faible', 'Recherche rapide']], ['🛒', 'Ventes & achats', ['Panier multi-produits', 'Modes de paiement', 'Date et heure exactes']], ['💰', 'Dépenses & recettes', ['Suivi de chaque opération', 'Historique complet']], ['👥', 'Clients & fournisseurs', ['Fiches contacts', 'Historique des échanges']], ['📊', 'Bénéfices & pertes', ['Calcul automatique', 'Rapports et statistiques']], ['🧑‍💼', 'Équipe', ['Rôles et autorisations', 'Données protégées']]].map(([i, t, l]) => <div className="card feature" key={t as string}><span className="ico big">{i}</span><h3>{t}</h3><ul className="ticks">{(l as string[]).map(x => <li key={x}>{x}</li>)}</ul></div>)}</div>
      <h2 className="center-t">Abonnement ou licence</h2>
      <div className="feat plans">
        <div className="card plan"><h3>Abonnement</h3><p className="muted">Payez pour utiliser la plateforme pendant une période déterminée.</p><Link to="/register" className="btn">Choisir l’abonnement</Link></div>
        <div className="card plan best"><span className="badge">Achat direct</span><h3>Licence</h3><p className="muted">Achetez une licence d’utilisation selon les conditions définies.</p><Link to="/register" className="btn">Choisir la licence</Link></div></div></div>
  </>)

export function Contact() {
  const [sent, setSent] = useState(false), [f, setF] = useState({ name: '', email: '', message: '' }), [err, setErr] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try { if (firebaseOn) await addDoc(collection(db, 'messages'), { ...f, at: new Date().toISOString() }); setSent(true) } catch { setErr('Envoi impossible pour le moment. Écrivez-nous par email.') }
  }
  return (
    <>
      <Head title="Contact" sub="Une question ? Écrivez-nous, nous vous répondons rapidement." />
      <div className="wrap sec contact">
        <div className="info">{[['✉️', 'Email', CONTACT.email], ['📞', 'Téléphone', CONTACT.phone], ['📍', 'Adresse', CONTACT.city]].map(([i, t, v]) => <div className="card kpi" key={t}><span className="ico">{i}</span><div><span className="muted">{t}</span><strong>{v}</strong></div></div>)}</div>
        {sent ? <div className="card"><h3 className="pos">Message envoyé ✔</h3><p>Merci, nous vous répondrons très vite.</p></div> :
          <form className="card form" onSubmit={submit}>
            <label>Nom *<input required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
            <label>Email *<input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
            <label>Message *<textarea required rows={5} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></label>
            {err && <p className="neg">{err}</p>}<button>Envoyer le message</button></form>}</div>
    </>)
}

const AuthShell = ({ title, sub, children }: { title: string; sub: string; children: ReactNode }) => (
  <div className="auth">
    <aside className="auth-side"><Logo size={56} light /><h2>Votre boutique, sous contrôle.</h2>
      <ul>{['Stocks mis à jour automatiquement', 'Ventes et achats en quelques clics', 'Bénéfices calculés pour vous'].map(x => <li key={x}>✔ {x}</li>)}</ul></aside>
    <div className="auth-card"><h1>{title}</h1><p className="muted">{sub}</p>{children}</div>
  </div>)

export function Login() {
  const { login } = useApp(), nav = useNavigate()
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false), [show, setShow] = useState(false)
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const r = await login(email.trim(), pw); setBusy(false); r ? setErr(r) : nav('/app') }
  return (
    <AuthShell title="Bon retour 👋" sub="Connectez-vous pour gérer votre boutique.">
      <form className="form" onSubmit={submit}>
        <label>Email *<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Mot de passe *<span className="pwd"><input type={show ? 'text' : 'password'} required autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} /><button type="button" className="ghost" onClick={() => setShow(!show)}>{show ? '🙈' : '👁️'}</button></span></label>
        {err && <p className="neg">{err}</p>}<button disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        <p className="muted"><Link to="/forgot">Mot de passe oublié ?</Link> · <Link to="/register">Créer un compte</Link></p></form>
    </AuthShell>)
}

export function Register() {
  const { register } = useApp(), nav = useNavigate()
  const [v, setV] = useState({ name: '', email: '', password: '', shopName: '', phone: '', plan: 'abonnement' as 'abonnement' | 'licence', months: 1 })
  const [pw2, setPw2] = useState(''), [paid, setPaid] = useState(false), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false)
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (v.password !== pw2) return setErr('Les mots de passe ne correspondent pas.')
    if (!paid) return setErr('Le paiement doit être validé.')
    setBusy(true); const r = await register({ ...v, name: v.name.trim(), email: v.email.trim(), shopName: v.shopName.trim() }); setBusy(false); r ? setErr(r) : nav('/app')
  }
  return (
    <AuthShell title="Créez votre boutique 🚀" sub="Quelques informations et vous êtes prêt.">
      <form className="form" onSubmit={submit}>
        <label>Votre nom *<input required value={v.name} onChange={set('name')} /></label>
        <label>Nom de la boutique *<input required value={v.shopName} onChange={set('shopName')} /></label>
        <label>Email *<input type="email" required value={v.email} onChange={set('email')} /></label>
        <label>Téléphone *<PhoneInput required value={v.phone} onChange={p => setV({ ...v, phone: p })} /></label>
        <div className="two-f"><label>Mot de passe *<input type="password" minLength={6} required value={v.password} onChange={set('password')} /></label>
          <label>Confirmer *<input type="password" minLength={6} required value={pw2} onChange={e => setPw2(e.target.value)} /></label></div>
        <div className="plans-pick">{(['abonnement', 'licence'] as const).map(p => <label key={p} className={v.plan === p ? 'pick on' : 'pick'}><input type="radio" name="plan" checked={v.plan === p} onChange={() => setV({ ...v, plan: p })} /><b>{p === 'abonnement' ? 'Abonnement' : 'Licence'}</b><small>{p === 'abonnement' ? 'Période déterminée' : 'Achat direct'}</small></label>)}</div>
        {v.plan === 'abonnement' && <label>Durée de l’abonnement<select value={v.months} onChange={e => setV({ ...v, months: Number(e.target.value) })}>{PLAN_MONTHS.map(m => <option key={m} value={m}>{m} mois</option>)}</select></label>}
        <label className="row"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} /> Paiement effectué (simulation) *</label>
        {err && <p className="neg">{err}</p>}<button disabled={busy}>{busy ? 'Création…' : 'Créer mon compte et ma boutique'}</button>
        <p className="muted">Déjà inscrit ? <Link to="/login">Se connecter</Link></p></form>
    </AuthShell>)
}

export function Forgot() {
  const { resetPassword } = useApp()
  const [email, setEmail] = useState(''), [ok, setOk] = useState(false), [err, setErr] = useState<string | null>(null)
  return (
    <AuthShell title="Mot de passe oublié" sub="Nous vous envoyons un lien de réinitialisation.">
      {ok ? <p className="pos">{firebaseOn ? 'Email envoyé ✔ Vérifiez votre boîte de réception.' : 'Mode local : la réinitialisation par email nécessite Firebase.'}</p> :
        <form className="form" onSubmit={async e => { e.preventDefault(); const r = await resetPassword(email.trim()); r ? setErr(r) : setOk(true) }}>
          <label>Email *<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>{err && <p className="neg">{err}</p>}<button>Envoyer le lien</button>
          <p className="muted"><Link to="/login">← Retour à la connexion</Link></p></form>}
    </AuthShell>)
}
