import { useState } from 'react'
import { Routes, Route, NavLink, Outlet, Navigate, useLocation, useNavigate, Link } from 'react-router-dom'
import { useApp, pagesFor, ICONS, stats, searchAll, t, Hit, firebaseOn } from './store'
import { CONTACT } from './config'
import { Logo } from './Logo'
import * as P from './pages'
import * as W from './public'

function Public() {
  const { user } = useApp()
  const links: [string, string][] = [['/', 'Accueil'], ['/about', 'À propos'], ['/services', 'Services'], ['/contact', 'Contact']]
  return (
    <div><header className="pub-nav"><Link to="/" className="brandname"><Logo size={34} />Gestion de Boutique</Link>
      <nav className="pub-links">{links.map(([to, l]) => <NavLink key={to} to={to} end>{l}</NavLink>)}
        {user ? <Link to="/app" className="btn">Mon espace</Link> : <><NavLink to="/login">Connexion</NavLink><Link to="/register" className="btn">Commencer</Link></>}</nav></header>
      <main><Outlet /></main>
      <footer className="footer"><div className="wrap foot-grid">
        <div><span className="brandname light"><Logo size={30} light />Gestion de Boutique</span><p>Gérez stocks, ventes, achats et finances simplement.</p></div>
        <div><b>Navigation</b>{links.map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</div>
        <div><b>Contact</b><span>{CONTACT.email}</span><span>{CONTACT.phone}</span><span>{CONTACT.city}</span></div></div>
        <p className="copy">© 2026 Gestion de Boutique — Aly Guindo, Mamadou Sissoko & Oumar Dao</p></footer></div>)
}

function Shell() {
  const { user, shop, data, logout, expired, myShops, switchShop, sync } = useApp(), loc = useLocation(), nav = useNavigate()
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [focus, setFocus] = useState(false)
  if (!user) return <Navigate to="/login" replace />
  if (expired) return <div className="expired-wrap"><P.Expired /></div>
  const allowed = pagesFor(user.role), page = loc.pathname.split('/')[2]
  if (!page || !allowed.includes(page)) return <Navigate to={`/app/${allowed[0]}`} replace />
  const low = data ? stats(data).low : 0
  const hits = data ? searchAll(data, q, allowed) : []
  const go = (h: Hit) => { nav(`/app/${h.page}?q=${encodeURIComponent(q.trim())}`); setQ(''); setFocus(false) }
  const bottom = allowed.filter(p => ['dashboard', 'products', 'sales', 'purchases', 'admin'].includes(p)).slice(0, 3)
  return (
    <div className="shell">
      <aside className={open ? 'side open' : 'side'}>
        <div className="brand"><Logo size={42} light /><b>{shop?.name ?? 'Gestion de Boutique'}</b></div>
        {myShops.length > 1 && <select className="shopsel" value={shop?.id} onChange={e => { switchShop(e.target.value); nav('/app/dashboard') }}>{myShops.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
        {allowed.map(p => <NavLink key={p} to={`/app/${p}`} onClick={() => setOpen(false)}><span>{ICONS[p]}</span>{t(p)}</NavLink>)}
        <button className="logout" onClick={logout}>{t('logout')}</button></aside>
      <div className="content">
        <div className="topbar">
          <button className="burger" onClick={() => setOpen(!open)}>☰</button>
          {data && <div className="search"><input placeholder={'🔍 ' + t('search')} value={q} onChange={e => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
            onKeyDown={e => { if (e.key === 'Enter' && hits[0]) go(hits[0]); if (e.key === 'Escape') setQ('') }} />
            {focus && q.trim() && <div className="results">{hits.map((h, i) => <button key={i} onMouseDown={() => go(h)}><span>{ICONS[h.page]}</span><div><b>{h.title}</b><small className="muted">{t(h.page)} · {h.sub}</small></div></button>)}
              {!hits.length && <p className="muted">{t('noResult')}</p>}</div>}</div>}
          <span className="grow" />
          {(!navigator.onLine || (firebaseOn && sync !== 'ok')) && <span className="sync">{!navigator.onLine ? '📴 ' + t('offline') : '🔄 ' + t('pending')}</span>}
          {low > 0 && <button className="bell" title="Produits en stock faible" onClick={() => nav('/app/products')}>🔔<i>{low}</i></button>}
          <Link to="/app/settings" className="user">👤 {user.name}</Link></div>
        <Outlet key={loc.pathname + loc.search} /></div>
      <nav className="bottom">{bottom.map(p => <NavLink key={p} to={`/app/${p}`}><span>{ICONS[p]}</span>{t(p).split(' ')[0]}</NavLink>)}
        <button onClick={() => setOpen(!open)}><span>⋯</span>{t('more')}</button></nav></div>)
}

export default function App() {
  return (
    <Routes>
      <Route element={<Public />}>
        <Route path="/" element={<W.Home />} /><Route path="/about" element={<W.About />} /><Route path="/services" element={<W.Services />} />
        <Route path="/contact" element={<W.Contact />} /><Route path="/login" element={<W.Login />} />
        <Route path="/register" element={<W.Register />} /><Route path="/forgot" element={<W.Forgot />} /></Route>
      <Route path="/app" element={<Shell />}>
        <Route path="dashboard" element={<P.Dashboard />} /><Route path="products" element={<P.Products />} />
        <Route path="sales" element={<P.Sales />} /><Route path="purchases" element={<P.Purchases />} />
        <Route path="returns" element={<P.Returns />} /><Route path="debts" element={<P.Debts />} /><Route path="incomes" element={<P.Incomes />} /><Route path="expenses" element={<P.Expenses />} />
        <Route path="inventory" element={<P.Inventory />} /><Route path="cash" element={<P.Cash />} /><Route path="journal" element={<P.Journal />} /><Route path="clients" element={<P.Clients />} />
        <Route path="suppliers" element={<P.Suppliers />} /><Route path="employees" element={<P.Employees />} />
        <Route path="reports" element={<P.Reports />} /><Route path="settings" element={<P.Settings />} />
        <Route path="admin" element={<P.Admin />} /></Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>)
}
