import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, stats, salesByDay, productProfit, slicePeriod, periodRange, PeriodKind, fmt, fmtTime, fmtDate, nowIso, today, uid, t, firebaseOn, emptyData, can, OWNER_PAGES, ACTION_LABELS, defaultPages, defaultActions, fmtPhone, Role, PAYMENTS, returnItems, recordPayment, debtors, balance, incomeRows, expenseRows, totalRows, cashDay, closeCash, applyInventory, parseBackup, lowStockText, waLink, smsLink, toCsv, download, remainingDays, PLAN_MONTHS } from './store'
import Crud, { Field } from './Crud'
import { PhoneInput, NumInput } from './Inputs'
import Ops from './Ops'
import { Logo } from './Logo'

const Stat = ({ label, value, cls = '' }: { label: string; value: string | number; cls?: string }) => <div className="card stat"><span className="muted">{label}</span><strong className={cls}>{value}</strong></div>
const Kpi = ({ icon, color, label, value, sub, cls = '' }: any) => (
  <div className="card kpi"><span className="ico" style={{ background: color }}>{icon}</span>
    <div><span className="muted">{label}</span><strong className={cls}>{value}</strong>{sub && <small className="muted">{sub}</small>}</div></div>)
const Time = ({ v }: { v?: string }) => <>{fmtTime(v)}</>

function SalesChart({ sales }: { sales: any[] }) {
  const series = salesByDay(sales), days = series.map(x => x.date), vals = series.map(x => x.total)
  const max = Math.max(...vals, 1)
  const pts = vals.map((v, i) => [30 + i * 50, 120 - (v / max) * 100])
  const line = pts.map(p => p.join(',')).join(' ')
  return (
    <svg viewBox="0 0 360 150" className="chart">
      {[0, 1, 2, 3].map(i => <line key={i} x1="30" x2="330" y1={20 + i * 33} y2={20 + i * 33} stroke="var(--line)" />)}
      <polygon points={`30,120 ${line} 330,120`} fill="var(--soft)" /><polyline points={line} fill="none" stroke="#2563EB" strokeWidth="2.5" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#2563EB" />)}
      {days.map((d, i) => <text key={i} x={30 + i * 50} y="143" fontSize="10" textAnchor="middle" fill="var(--muted)">{d.toLocaleDateString(undefined, { weekday: 'short' })}</text>)}
      <text x="2" y="24" fontSize="9" fill="var(--muted)">{fmt(max)}</text>
    </svg>)
}

export function Dashboard() {
  const { data, shop, user } = useApp(), fin = can(user!.role, 'finance.view'), s = stats(data!), left = remainingDays(shop!), msg = lowStockText(shop!.name, data!)
  return (
    <div>
      {left !== null && left <= 7 && left >= 0 && <div className="banner">⏳ Votre abonnement expire dans {left} jour(s). <Link to="/app/settings">Le renouveler</Link></div>}
      <div className="welcome"><div><h1>{t('welcome')}</h1><p>{t('welcomeSub')}</p></div><Logo size={110} /></div>
      {s.low > 0 && <div className="card hint row">⚠️ {s.low} produit(s) en stock faible.
        <a className="btn ghost" target="_blank" rel="noreferrer" href={waLink(shop!.alertPhone ?? '', msg)}>Envoyer par WhatsApp</a>
        <a className="btn ghost" href={smsLink(shop!.alertPhone ?? '', msg)}>Envoyer par SMS</a></div>}
      <div className="grid">
        <Kpi icon="🛒" color="var(--soft)" label={t('kSales')} value={fmt(s.sales)} />
        <Kpi icon="📦" color="var(--soft)" label={t('kProducts')} value={data!.products.length} sub={s.low ? `${s.low} ${t('lowStock')}` : t('stockOk')} cls={s.low ? 'warn' : ''} />
        <Kpi icon="👥" color="var(--soft)" label={t('kClients')} value={data!.clients.length} />
        {fin && <>
        <Kpi icon="💵" color="var(--soft)" label={t('kIncome')} value={fmt(s.recettes)} />
        <Kpi icon="💳" color="var(--soft)" label={t('kExpenses')} value={fmt(s.depenses)} />
        <Kpi icon="🏦" color="var(--soft)" label={t('kCash')} value={fmt(s.cash)} cls={s.cash >= 0 ? 'pos' : 'neg'} />
        <Kpi icon={s.profit >= 0 ? '📈' : '📉'} color="var(--soft)" label={s.profit >= 0 ? t('profit') : t('loss')} value={fmt(s.profit)} cls={s.profit >= 0 ? 'pos' : 'neg'} />
        <Kpi icon="🧾" color="var(--soft)" label={t('kDebts')} value={fmt(s.receivables)} sub={s.payables > 0 ? `Dettes fournisseurs : ${fmt(s.payables)}` : undefined} cls={s.receivables > 0 ? 'warn' : ''} /></>}</div>
      <div className="two">
        <div className="card"><h3>{t('last7')}</h3><SalesChart sales={data!.sales} /></div>
        <div className="card"><h3>{t('lastOps')}</h3>
          {data!.history.slice(0, 5).map((h, i) => {
            const c = h.kind === 'in' ? 'pos' : h.kind === 'out' ? 'neg' : 'muted'
            return <div className="op" key={i}><span className={c}>{h.kind === 'in' ? '↑' : h.kind === 'out' ? '↓' : '•'}</span>
              <div><b>{h.text}</b><small className="muted"><Time v={h.at} /></small></div>{h.amount != null && <strong className={c}>{fmt(h.amount)}</strong>}</div>
          })}
          {!data!.history.length && <p className="muted">{t('noOps')}</p>}</div></div></div>)
}

export function Products() {
  const { data, act, user } = useApp()
  const [cat, setCat] = useState('')
  const cats = [...new Set<string>(data!.products.map(p => p.category).filter(Boolean))]
  return <Crud title={t('products')} items={data!.products.filter(p => !cat || p.category === cat)} canEdit={can(user!.role, 'product.edit')} canAdd={false} rowClass={p => p.stock <= p.min ? 'low' : ''}
    hint={<>Les produits arrivent <b>automatiquement</b> quand vous enregistrez un achat. <Link to="/app/purchases">Nouvel achat →</Link> Ici, vous corrigez les prix, la catégorie, le code-barres, le stock ou le seuil d’alerte.</>}
    before={<div className="card row"><label className="row">Catégorie : <select value={cat} onChange={e => setCat(e.target.value)}><option value="">Toutes</option>{cats.map(c => <option key={c}>{c}</option>)}</select></label></div>}
    fields={([{ key: 'name', label: 'Nom' }, { key: 'category', label: 'Catégorie', datalist: cats }, { key: 'barcode', label: 'Code-barres', optional: true }, { key: 'price', label: 'Prix de vente', type: 'number', min: 1 }, { key: 'cost', label: 'Prix d’achat', type: 'number', min: 1 }, { key: 'stock', label: 'Stock', type: 'number', min: 0 }, { key: 'min', label: 'Seuil d’alerte', type: 'number', min: 0 }] as Field[]).filter(f => f.key !== 'cost' || can(user!.role, 'cost.view'))}
    onSave={p => {
      if (data!.products.some(x => x.id !== p.id && x.name.toLowerCase() === p.name.toLowerCase())) return 'Un produit porte déjà ce nom.'
      if (p.barcode && data!.products.some(x => x.id !== p.id && x.barcode === p.barcode)) return 'Ce code-barres est déjà utilisé.'
      act(d => { Object.assign(d.products.find(x => x.id === p.id)!, p) }, `produit « ${p.name} » modifié`); return null
    }}
    onDelete={id => { act(d => { d.products = d.products.filter(p => p.id !== id) }, 'produit supprimé') }} />
}

const person = (key: 'clients' | 'suppliers', title: string) => function P() {
  const { data, act, user } = useApp()
  return <Crud title={t(key)} items={data![key]} canEdit={can(user!.role, key === 'clients' ? 'client.manage' : 'supplier.manage')}
    fields={[{ key: 'name', label: 'Nom' }, { key: 'phone', label: 'Téléphone', type: 'phone' }, { key: 'email', label: 'Email', type: 'email', optional: true }]}
    onSave={p => { act(d => { p.id ? Object.assign(d[key].find(x => x.id === p.id)!, p) : d[key].push({ ...p, id: uid() }) }, `${title.toLowerCase()} « ${p.name} » enregistré`) }}
    onDelete={id => {
      if ((key === 'clients' ? data!.sales : data!.purchases).some(o => o.partyId === id)) return 'Impossible : des opérations utilisent ce contact.'
      act(d => { d[key] = d[key].filter(x => x.id !== id) }, `${title.toLowerCase()} supprimé`)
    }} />
}
export const Clients = person('clients', 'Client')
export const Suppliers = person('suppliers', 'Fournisseur')
export const Sales = () => <Ops kind="sales" />
export const Purchases = () => <Ops kind="purchases" />

export function Returns() {
  const { data, user, act } = useApp()
  const [saleId, setSaleId] = useState(''), [pid, setPid] = useState(''), [qty, setQty] = useState(''), [pay, setPay] = useState(PAYMENTS[0]), [err, setErr] = useState('')
  const sales = data!.sales.filter(o => !o.cancelled).slice(0, 100), sale = sales.find(o => o.id === saleId)
  const who = (id: string) => data!.clients.find(c => c.id === id)?.name ?? '—'
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = act(d => returnItems(d, saleId, pid, Number(qty), pay, user!.name), 'retour client enregistré')
    if (r) return setErr(r); setErr(''); setQty(''); setPid(''); setSaleId('')
  }
  return (
    <div><h2>{t('returns')}</h2>
      {can(user!.role, 'return.create') && <form className="card form" onSubmit={submit}>
        <label>Vente concernée *<select required value={saleId} onChange={e => { setSaleId(e.target.value); setPid('') }}><option value="">— Choisir —</option>
          {sales.map(o => <option key={o.id} value={o.id}>{fmtTime(o.at)} · {who(o.partyId)} · {o.lines.map(l => l.name).join(', ')}</option>)}</select></label>
        <label>Produit retourné *<select required value={pid} onChange={e => setPid(e.target.value)}><option value="">— Choisir —</option>
          {[...new Map((sale?.lines ?? []).map(l => [l.productId, l] as const)).values()].map(l => <option key={l.productId} value={l.productId}>{l.name}</option>)}</select></label>
        <label>Quantité retournée *<NumInput max={6} required value={qty} onChange={setQty} /></label>
        <label>Remboursement par *<select value={pay} onChange={e => setPay(e.target.value)}>{PAYMENTS.map(p => <option key={p}>{p}</option>)}</select></label>
        {err && <p className="neg">{err}</p>}<button>Enregistrer le retour</button>
        <p className="muted">Le produit revient en stock et le remboursement est ajouté aux dépenses (automatique).</p></form>}
      <h3>Historique des retours</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Produit</th><th>Qté</th><th>Remboursé</th><th>Mode</th><th>Par</th></tr></thead>
        <tbody>{data!.returns.map(r => <tr key={r.id}><td><Time v={r.at} /></td><td>{r.name}</td><td>{r.qty}</td><td>{fmt(r.amount)}</td><td>{r.method}</td><td>{r.by}</td></tr>)}
          {!data!.returns.length && <tr><td colSpan={6} className="muted">Aucun retour.</td></tr>}</tbody></table></div></div>)
}

export function Debts() {
  const { data, user, act } = useApp()
  const [kind, setKind] = useState<'client' | 'supplier'>('client'), [pid, setPid] = useState(''), [amount, setAmount] = useState(''), [pay, setPay] = useState(PAYMENTS[0]), [err, setErr] = useState('')
  const list = debtors(data!, kind), name = (k: string, id: string) => (k === 'client' ? data!.clients : data!.suppliers).find(p => p.id === id)?.name ?? '—'
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = act(d => recordPayment(d, kind, pid, Number(amount), pay, user!.name), `règlement de dette (${name(kind, pid)})`, kind === 'client' ? 'in' : 'out', Number(amount))
    if (r) return setErr(r); setErr(''); setAmount(''); setPid('')
  }
  return (
    <div><h2>{t('debts')}</h2>
      <div className="row"><button className={kind === 'client' ? '' : 'ghost'} onClick={() => { setKind('client'); setPid('') }}>Dettes des clients</button><button className={kind === 'supplier' ? '' : 'ghost'} onClick={() => { setKind('supplier'); setPid('') }}>Dettes envers les fournisseurs</button></div>
      <div className="scroll"><table><thead><tr><th>{kind === 'client' ? 'Client' : 'Fournisseur'}</th><th>Reste à payer</th><th></th></tr></thead>
        <tbody>{list.map(x => <tr key={x.party.id}><td>{x.party.name}</td><td className="warn">{fmt(x.due)}</td><td><button className="ghost" onClick={() => { setPid(x.party.id); setAmount(String(x.due)) }}>Régler</button></td></tr>)}
          {!list.length && <tr><td colSpan={3} className="muted">Aucune dette.</td></tr>}</tbody></table></div>
      {can(user!.role, 'debt.pay') && pid && <form className="card form" onSubmit={submit}>
        <h3>{kind === 'client' ? 'Encaisser un règlement' : 'Régler un fournisseur'} : {name(kind, pid)}</h3>
        <label>Montant * (maximum {fmt(balance(data!, kind, pid))})<NumInput required value={amount} onChange={setAmount} /></label>
        <label>Mode de paiement *<select value={pay} onChange={e => setPay(e.target.value)}>{PAYMENTS.map(p => <option key={p}>{p}</option>)}</select></label>
        {err && <p className="neg">{err}</p>}<div className="row"><button>Enregistrer</button><button type="button" className="ghost" onClick={() => setPid('')}>Annuler</button></div></form>}
      <h3>Historique des règlements</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Type</th><th>Nom</th><th>Montant</th><th>Mode</th><th>Par</th></tr></thead>
        <tbody>{data!.payments.slice(0, 100).map(p => <tr key={p.id}><td><Time v={p.at} /></td><td>{p.kind === 'client' ? 'Client' : 'Fournisseur'}</td><td>{name(p.kind, p.partyId)}</td><td>{fmt(p.amount)}</td><td>{p.method}</td><td>{p.by}</td></tr>)}
          {!data!.payments.length && <tr><td colSpan={6} className="muted">Aucun règlement.</td></tr>}</tbody></table></div></div>)
}

/** Recettes ou dépenses : lignes automatiques (ventes, achats, règlements, retours) + saisies manuelles, séparées. */
function Finance({ kind }: { kind: 'recette' | 'depense' }) {
  const { data, user, act } = useApp(), isIn = kind === 'recette'
  const rows = isIn ? incomeRows(data!) : expenseRows(data!), auto = rows.filter(r => r.auto)
  return (
    <div>
      <Crud title={isIn ? t('incomes') : t('expenses')} items={data!.txs.filter(x => x.type === kind)} canAdd={can(user!.role, 'tx.add')} canEdit={can(user!.role, 'tx.edit')}
        hint={isIn ? 'Les ventes encaissées et les règlements de clients sont ajoutés automatiquement. Ajoutez ici les autres recettes (saisie manuelle).' : 'Les achats payés, les règlements de fournisseurs et les remboursements de retours sont ajoutés automatiquement. Ajoutez ici les autres dépenses (loyer, salaires, transport…).'}
        before={<div className="grid"><Stat label="Total" value={fmt(totalRows(rows))} cls={isIn ? 'pos' : 'neg'} /><Stat label="Automatique" value={fmt(totalRows(auto))} /><Stat label="Saisie manuelle" value={fmt(totalRows(rows.filter(r => !r.auto)))} /></div>}
        fields={[{ key: 'date', label: 'Date', type: 'date' }, { key: 'label', label: 'Libellé' }, { key: 'amount', label: 'Montant', type: 'number', min: 1 }, { key: 'method', label: 'Mode de paiement', type: 'select', options: PAYMENTS }]}
        onSave={x => { act(d => { x.id ? Object.assign(d.txs.find(y => y.id === x.id)!, x) : d.txs.unshift({ ...x, id: uid(), type: kind }) }, `${kind} : ${x.label}`, isIn ? 'in' : 'out', x.amount) }}
        onDelete={id => { act(d => { d.txs = d.txs.filter(x => x.id !== id) }, 'opération supprimée') }} />
      <h3>{isIn ? 'Recettes' : 'Dépenses'} automatiques</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Libellé</th><th>Mode</th><th>Montant</th></tr></thead>
        <tbody>{auto.slice(0, 100).map(r => <tr key={r.id + r.label}><td><Time v={r.at} /></td><td>{r.label} <span className="pill ok">Auto</span></td><td>{r.method}</td><td>{fmt(r.amount)}</td></tr>)}
          {!auto.length && <tr><td colSpan={4} className="muted">Aucune opération automatique.</td></tr>}</tbody></table></div></div>)
}
export const Incomes = () => <Finance kind="recette" />
export const Expenses = () => <Finance kind="depense" />

export function Inventory() {
  const { data, user, act } = useApp()
  const [counts, setCounts] = useState<Record<string, string>>({}), [err, setErr] = useState('')
  const can_ = can(user!.role, 'inventory.do')
  const submit = () => {
    const filled = Object.fromEntries(Object.entries(counts).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]))
    const r = act(d => applyInventory(d, filled, user!.name), 'inventaire effectué')
    if (r) return setErr(r); setErr(''); setCounts({})
  }
  return (
    <div><h2>{t('inventory')}</h2>
      <div className="card hint">Comptez vos produits en rayon, saisissez la quantité réelle, puis validez : le stock est corrigé et l’écart est conservé.</div>
      <div className="scroll"><table><thead><tr><th>Produit</th><th>Catégorie</th><th>Stock théorique</th><th>Quantité comptée</th><th>Écart</th></tr></thead>
        <tbody>{data!.products.map(p => { const c = counts[p.id]; const diff = c === undefined || c === '' ? null : Number(c) - p.stock
          return <tr key={p.id}><td>{p.name}</td><td>{p.category}</td><td>{p.stock}</td>
            <td><NumInput max={7} disabled={!can_} value={c ?? ''} onChange={v => setCounts({ ...counts, [p.id]: v })} style={{ width: 110 }} /></td>
            <td className={diff ? (diff < 0 ? 'neg' : 'pos') : ''}>{diff === null ? '—' : diff > 0 ? `+${diff}` : diff}</td></tr> })}</tbody></table></div>
      {err && <p className="neg">{err}</p>}{can_ && <button onClick={submit}>Valider l’inventaire</button>}
      <h3>Inventaires précédents</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Par</th><th>Produits comptés</th><th>Écarts</th></tr></thead>
        <tbody>{data!.inventories.map(i => <tr key={i.id}><td><Time v={i.at} /></td><td>{i.by}</td><td>{i.lines.length}</td><td>{i.lines.filter(l => l.counted !== l.expected).map(l => `${l.name} (${l.counted - l.expected > 0 ? '+' : ''}${l.counted - l.expected})`).join(', ') || 'Aucun'}</td></tr>)}
          {!data!.inventories.length && <tr><td colSpan={4} className="muted">Aucun inventaire.</td></tr>}</tbody></table></div></div>)
}

export function Cash() {
  const { data, user, act } = useApp()
  const [date, setDate] = useState(today()), [opening, setOpening] = useState('0'), [counted, setCounted] = useState(''), [note, setNote] = useState(''), [err, setErr] = useState('')
  const c = cashDay(data!, date), expected = Number(opening || 0) + c.net, diff = counted === '' ? null : Number(counted) - expected
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = act(d => closeCash(d, date, Number(opening), Number(counted), note.trim(), user!.name), `clôture de caisse du ${date}`)
    if (r) return setErr(r); setErr(''); setCounted(''); setNote('')
  }
  return (
    <div><h2>{t('cash')}</h2>
      <div className="grid"><Stat label="Entrées d’espèces" value={fmt(c.in)} cls="pos" /><Stat label="Sorties d’espèces" value={fmt(c.out)} cls="neg" /><Stat label="Espèces attendues en caisse" value={fmt(expected)} /></div>
      {can(user!.role, 'cash.close') && <form className="card form" onSubmit={submit}>
        <label>Jour *<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Fonds de caisse de départ *<NumInput required value={opening} onChange={setOpening} /></label>
        <label>Espèces comptées dans la caisse *<NumInput required value={counted} onChange={setCounted} /></label>
        {diff !== null && <p className={diff === 0 ? 'pos' : 'neg'}>Écart : {diff > 0 ? '+' : ''}{fmt(diff)} {diff === 0 ? '(caisse juste ✔)' : diff > 0 ? '(excédent)' : '(manque)'}</p>}
        <label>Note (facultatif)<input value={note} onChange={e => setNote(e.target.value)} /></label>
        {err && <p className="neg">{err}</p>}<button>Clôturer la caisse</button></form>}
      <h3>Clôtures précédentes</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Jour</th><th>Attendu</th><th>Compté</th><th>Écart</th><th>Par</th><th>Note</th></tr></thead>
        <tbody>{data!.closings.map(x => <tr key={x.id}><td><Time v={x.at} /></td><td>{fmtDate(x.date)}</td><td>{fmt(x.expected)}</td><td>{fmt(x.counted)}</td><td className={x.diff === 0 ? 'pos' : 'neg'}>{x.diff > 0 ? '+' : ''}{fmt(x.diff)}</td><td>{x.by}</td><td>{x.note}</td></tr>)}
          {!data!.closings.length && <tr><td colSpan={7} className="muted">Aucune clôture.</td></tr>}</tbody></table></div></div>)
}

export function Reports() {
  const { data, shop } = useApp()
  const [kind, setKind] = useState<PeriodKind | 'custom'>('30d'), [from, setFrom] = useState(today()), [to, setTo] = useState(today())
  const [f, tt] = kind === 'custom' ? [from, to] : periodRange(kind)
  const d = slicePeriod(data!, f, tt), s = stats(d), rows = productProfit(d), max = Math.max(...rows.map(r => r.revenue), 1)
  const exportCsv = () => download(`rapport-${today()}.csv`, toCsv([
    [shop!.name, 'Période', f ?? 'début', tt ?? 'aujourd’hui'], [], ['Indicateur', 'Valeur'], ['Ventes', s.sales], ['Achats', s.purchases], ['Recettes', s.recettes], ['Dépenses', s.depenses], ['Solde de caisse', s.cash], ['Bénéfice', s.profit], ['TVA collectée', s.tax], [],
    ['Produit', 'Quantité vendue', 'Chiffre d’affaires', 'Coût', 'Marge'], ...rows.map(r => [r.name, r.qty, r.revenue, r.cost, r.margin]), [],
    ['Date', 'Type', 'Total', 'Payé', 'État'], ...d.sales.map(o => [fmtTime(o.at), 'Vente', o.total, o.paid, o.cancelled ? 'Annulée' : 'Valide']), ...d.purchases.map(o => [fmtTime(o.at), 'Achat', o.total, o.paid, o.cancelled ? 'Annulée' : 'Valide'])]), 'text/csv')
  return (
    <div><div className="bar noprint"><h2>{t('reports')}</h2>
      <select value={kind} onChange={e => setKind(e.target.value as any)}><option value="today">Aujourd’hui</option><option value="7d">7 derniers jours</option><option value="30d">30 derniers jours</option><option value="month">Ce mois</option><option value="all">Tout</option><option value="custom">Période personnalisée</option></select>
      {kind === 'custom' && <><input type="date" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" value={to} onChange={e => setTo(e.target.value)} /></>}
      <button className="ghost" onClick={exportCsv}>Exporter (Excel / CSV)</button><button onClick={() => window.print()}>Imprimer / PDF</button></div>
      <h2 className="onlyprint">{shop!.name} – Rapport ({f ?? 'début'} → {tt ?? 'aujourd’hui'})</h2>
      <div className="grid"><Stat label="Ventes" value={fmt(s.sales)} /><Stat label="Achats" value={fmt(s.purchases)} /><Stat label={t('kIncome')} value={fmt(s.recettes)} /><Stat label={t('kExpenses')} value={fmt(s.depenses)} />
        <Stat label={t('kCash')} value={fmt(s.cash)} cls={s.cash >= 0 ? 'pos' : 'neg'} /><Stat label={s.profit >= 0 ? t('profit') : t('loss')} value={fmt(s.profit)} cls={s.profit >= 0 ? 'pos' : 'neg'} />{s.tax > 0 && <Stat label="TVA collectée" value={fmt(s.tax)} />}</div>
      <h3>Bénéfice par produit</h3>
      <div className="scroll"><table><thead><tr><th>Produit</th><th>Qté vendue</th><th>Chiffre d’affaires</th><th>Coût</th><th>Marge</th><th></th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.name}><td>{r.name}</td><td>{r.qty}</td><td>{fmt(r.revenue)}</td><td>{fmt(r.cost)}</td><td className={r.margin >= 0 ? 'pos' : 'neg'}>{fmt(r.margin)}</td><td style={{ minWidth: 120 }}><div className="barfill" style={{ width: `${(r.revenue / max) * 100}%` }} /></td></tr>)}
          {!rows.length && <tr><td colSpan={6} className="muted">Aucune vente sur cette période.</td></tr>}</tbody></table></div></div>)
}

export function Journal() {
  const { data } = useApp(), [q, setQ] = useState(''), [limit, setLimit] = useState(100)
  const rows = data!.history.filter(h => h.text.toLowerCase().includes(q.toLowerCase()))
  return (
    <div><div className="bar"><h2>{t('journal')}</h2><input placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} /></div>
      <div className="card hint">Qui a fait quoi, avec la date et l’heure exactes (les 500 dernières actions).</div>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>Action</th><th>Montant</th></tr></thead>
        <tbody>{rows.slice(0, limit).map((h, i) => <tr key={i}><td><Time v={h.at} /></td><td>{h.text}</td><td className={h.kind === 'in' ? 'pos' : h.kind === 'out' ? 'neg' : ''}>{h.amount != null ? fmt(h.amount) : ''}</td></tr>)}
          {!rows.length && <tr><td colSpan={3} className="muted">Aucune action.</td></tr>}</tbody></table></div>
      {rows.length > limit && <button className="ghost" onClick={() => setLimit(limit + 100)}>Afficher plus</button>}</div>)
}

export function Employees() {
  const { state, user, shop, saveEmployee, removeEmployee, setEmployeeActive } = useApp()
  return <Crud title={t('employees')} items={state.users.filter(u => u.shopId === shop!.id && u.id !== user!.id).map(u => ({ ...u, statut: u.active ? 'Actif' : 'Désactivé' }))}
    hint="Le rôle donne accès à certaines pages et actions. Vous choisissez précisément ces droits dans Paramètres → Droits des rôles. Un employé désactivé ne peut plus se connecter."
    fields={[{ key: 'name', label: 'Nom' }, { key: 'phone', label: 'Téléphone', type: 'phone' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'password', label: 'Mot de passe (6 caractères min.)', type: 'password' }, { key: 'role', label: 'Rôle', type: 'select', options: ['gerant', 'caissier', 'magasinier', 'vendeur'] }, { key: 'statut', label: 'Statut', form: false, optional: true }]}
    extra={u => <button className="ghost" onClick={() => setEmployeeActive(u.id, !u.active)}>{u.active ? 'Désactiver' : 'Activer'}</button>}
    onSave={e => saveEmployee(e)} onDelete={id => removeEmployee(id)} />
}

const ROLE_LABELS: Record<string, string> = { gerant: 'Gérant', caissier: 'Caissier', magasinier: 'Magasinier', vendeur: 'Vendeur' }
/** Le propriétaire choisit, pour chaque rôle, les pages et les actions autorisées. */
function RolePerms() {
  const { shop, mutate } = useApp()
  const roles = ['gerant', 'caissier', 'magasinier', 'vendeur'] as Role[]
  const [role, setRole] = useState<Role>('gerant')
  const pages = OWNER_PAGES.filter(p => !['employees', 'dashboard', 'settings'].includes(p)), actions = Object.keys(ACTION_LABELS)
  const cur = shop!.permissions?.[role] ?? { pages: defaultPages(role), actions: defaultActions(role) }
  const toggle = (k: 'pages' | 'actions', v: string) => mutate(s => {
    const sh = s.shops.find(x => x.id === shop!.id)!, c = sh.permissions?.[role] ?? { pages: defaultPages(role), actions: defaultActions(role) }
    sh.permissions = { ...(sh.permissions ?? {}), [role]: { ...c, [k]: c[k].includes(v) ? c[k].filter(x => x !== v) : [...c[k], v] } }
  })
  const reset = () => mutate(s => { const sh = s.shops.find(x => x.id === shop!.id)!; if (sh.permissions) { const p = { ...sh.permissions }; delete p[role]; sh.permissions = p } })
  return (
    <div className="card form"><h3>🔑 Droits des rôles</h3>
      <p className="muted">Vous (propriétaire) pouvez tout faire. Choisissez ce que chaque rôle peut voir et faire. Le tableau de bord et les paramètres personnels restent toujours accessibles. Les employés et la configuration de la boutique restent réservés au propriétaire.</p>
      <label>Rôle<select value={role} onChange={e => setRole(e.target.value as Role)}>{roles.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></label>
      <b>Pages visibles</b><div className="perm">{pages.map(p => <label key={p}><input type="checkbox" checked={cur.pages.includes(p)} onChange={() => toggle('pages', p)} /> {t(p)}</label>)}</div>
      <b>Actions autorisées</b><div className="perm">{actions.map(a => <label key={a}><input type="checkbox" checked={cur.actions.includes(a)} onChange={() => toggle('actions', a)} /> {ACTION_LABELS[a]}</label>)}</div>
      <div className="row"><button className="ghost" onClick={reset}>Rétablir les droits par défaut de ce rôle</button>{shop!.permissions?.[role] && <span className="pill warn">Personnalisé</span>}</div></div>)
}

export function Settings() {
  const { user, shop, data, prefs, myShops, mutate, setPrefs, changePassword, saveProfile, switchShop, addShop, renewShop, importData } = useApp()
  const [name, setName] = useState(user!.name), [phone, setPhone] = useState(user!.phone ?? ''), [msg, setMsg] = useState('')
  const [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [pwMsg, setPwMsg] = useState('')
  const [ns, setNs] = useState({ name: '', plan: 'abonnement' as 'abonnement' | 'licence', months: 1, paid: false }), [nsErr, setNsErr] = useState(''), [impMsg, setImpMsg] = useState('')
  const isOwner = can(user!.role, 'shop.edit'), left = shop ? remainingDays(shop) : null
  const setShop = (k: string, v: any) => mutate(s => { (s.shops.find(x => x.id === shop!.id) as any)[k] = v })
  const submitPw = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pw !== pw2) return setPwMsg('Les mots de passe ne correspondent pas.')
    setPwMsg((await changePassword(pw)) ?? 'Mot de passe modifié ✔'); setPw(''); setPw2('')
  }
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    const r = parseBackup(await f.text())
    if (r.error) return setImpMsg(r.error)
    if (confirm('Remplacer TOUTES les données de cette boutique par cette sauvegarde ?')) { importData(r.data!); setImpMsg('Sauvegarde restaurée ✔') }
  }
  return (
    <div className="settings"><h2>{t('settings')}</h2>
      <form className="card form" onSubmit={e => { e.preventDefault(); saveProfile(name.trim(), phone.trim()); setMsg('Profil enregistré ✔') }}>
        <h3>👤 {t('sProfile')}</h3><p className="muted">{user!.email} · rôle : {user!.role} · compte créé le {fmtTime(user!.createdAt)}</p>
        <label>Nom *<input required value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Téléphone *<PhoneInput required value={phone} onChange={setPhone} /></label>
        <button>{t('save')}</button>{msg && <p className="pos">{msg}</p>}</form>
      {shop && (<>
        <div className="card form"><h3>🏪 {t('sShop')}</h3>
          <label>Nom de la boutique<input disabled={!isOwner} value={shop.name} onChange={e => setShop('name', e.target.value)} /></label>
          <label>Adresse<input disabled={!isOwner} value={shop.address} onChange={e => setShop('address', e.target.value)} /></label>
          <label>Téléphone de la boutique<PhoneInput disabled={!isOwner} value={shop.phone ?? ''} onChange={v => setShop('phone', v)} /></label>
          <label>Devise<select disabled={!isOwner} value={shop.currency ?? 'FCFA'} onChange={e => setShop('currency', e.target.value)}><option>FCFA</option><option>EUR</option><option>USD</option></select></label>
          <label>TVA sur les ventes (%) — 0 = sans TVA<NumInput max={3} disabled={!isOwner} value={String(shop.taxRate ?? 0)} onChange={v => setShop('taxRate', Math.min(100, Number(v) || 0))} /></label>
          <label>Numéro pour les alertes de stock (WhatsApp / SMS)<PhoneInput disabled={!isOwner} value={shop.alertPhone ?? ''} onChange={v => setShop('alertPhone', v)} /></label>
          {!isOwner && <p className="muted">Modification réservée au propriétaire.</p>}</div>
        <div className="card form"><h3>💳 Abonnement</h3>
          <p>Formule : <b>{shop.plan === 'licence' ? 'Licence (sans date de fin)' : 'Abonnement'}</b>{shop.startsAt && ` · depuis le ${fmtDate(shop.startsAt)}`}</p>
          {shop.plan === 'abonnement' && <p className={left !== null && left <= 7 ? 'warn' : ''}>Expire le <b>{fmtDate(shop.expiresAt)}</b>{left !== null && ` (${left} jour(s) restant(s))`}</p>}
          {isOwner && <><p className="muted">Renouveler (paiement simulé) :</p><div className="row">{PLAN_MONTHS.map(m => <button key={m} className="ghost" onClick={() => confirm(`Paiement simulé : prolonger de ${m} mois ?`) && renewShop(shop.id, m)}>+ {m} mois</button>)}
            {shop.plan === 'abonnement' && <button className="ghost" onClick={() => confirm('Paiement simulé : passer à une licence sans date de fin ?') && renewShop(shop.id, 'licence')}>Passer en licence</button>}</div></>}</div>
        {isOwner && <RolePerms />}
        <div className="card form"><h3>🏬 Mes boutiques</h3>
          {myShops.map(x => <div className="row" key={x.id}><b>{x.name}</b>{x.id === shop.id ? <span className="pill ok">Active</span> : <button className="ghost" onClick={() => switchShop(x.id)}>Passer à cette boutique</button>}</div>)}
          {can(user!.role, 'shop.create') && <form className="form" onSubmit={async e => { e.preventDefault(); if (!ns.paid) return setNsErr('Le paiement doit être validé (simulation).'); const r = await addShop(ns.name.trim(), ns.plan, ns.months); r ? setNsErr(r) : (setNs({ ...ns, name: '', paid: false }), setNsErr('')) }}>
            <h4>Ajouter une boutique</h4>
            <label>Nom *<input required value={ns.name} onChange={e => setNs({ ...ns, name: e.target.value })} /></label>
            <label>Formule<select value={ns.plan} onChange={e => setNs({ ...ns, plan: e.target.value as any })}><option value="abonnement">Abonnement</option><option value="licence">Licence</option></select></label>
            {ns.plan === 'abonnement' && <label>Durée<select value={ns.months} onChange={e => setNs({ ...ns, months: Number(e.target.value) })}>{PLAN_MONTHS.map(m => <option key={m} value={m}>{m} mois</option>)}</select></label>}
            <label className="row"><input type="checkbox" checked={ns.paid} onChange={e => setNs({ ...ns, paid: e.target.checked })} /> Paiement effectué (simulation) *</label>
            {nsErr && <p className="neg">{nsErr}</p>}<button>Créer la boutique</button></form>}</div></>)}
      <div className="card form"><h3>🎨 {t('sPrefs')}</h3>
        <label>{t('language')}<select value={prefs.lang} onChange={e => setPrefs({ lang: e.target.value as any })}><option value="fr">Français</option><option value="en">English</option></select></label>
        <label>{t('theme')}<select value={prefs.theme} onChange={e => setPrefs({ theme: e.target.value as any })}><option value="light">{t('light')}</option><option value="dark">{t('dark')}</option><option value="auto">{t('auto')}</option></select></label>
        <label>{t('timeFmt')}<select value={prefs.hour12 ? '12' : '24'} onChange={e => setPrefs({ hour12: e.target.value === '12' })}><option value="24">24 h</option><option value="12">12 h (AM/PM)</option></select></label>
        <p className="muted">{t('preview')} : <b>{fmtTime(nowIso())}</b></p></div>
      <form className="card form" onSubmit={submitPw}><h3>🔒 {t('sSecurity')}</h3>
        <label>Nouveau mot de passe *<input type="password" minLength={6} required value={pw} onChange={e => setPw(e.target.value)} /></label>
        <label>Confirmer *<input type="password" minLength={6} required value={pw2} onChange={e => setPw2(e.target.value)} /></label>
        <button>Changer le mot de passe</button>{pwMsg && <p className={pwMsg.includes('✔') ? 'pos' : 'neg'}>{pwMsg}</p>}</form>
      {data && (
        <div className="card form"><h3>💾 {t('sData')}</h3>
          {can(user!.role, 'data.export') && <button className="ghost" onClick={() => download(`boutique-${today()}.json`, JSON.stringify({ shop, data }, null, 2), 'application/json')}>Exporter une sauvegarde (JSON)</button>}
          {can(user!.role, 'data.import') && <label>Restaurer une sauvegarde<input type="file" accept="application/json,.json" onChange={onFile} /></label>}{impMsg && <p className={impMsg.includes('✔') ? 'pos' : 'neg'}>{impMsg}</p>}
          {can(user!.role, 'data.reset') && <button className="danger" onClick={() => confirm('Effacer TOUTES les données de la boutique ? Action irréversible.') && mutate(s => { s.data[shop!.id] = emptyData() })}>Réinitialiser les données de la boutique</button>}</div>)}
      <div className="card"><h3>ℹ️ {t('sApp')}</h3><p className="muted">Gestion de Boutique v3.0 · stockage : <b>{firebaseOn ? 'Firebase (cloud)' : 'local (navigateur)'}</b> · paiements : simulation</p></div>
    </div>)
}

/** Écran affiché à la place de l'application quand l'abonnement de la boutique a expiré. */
export function Expired() {
  const { shop, user, myShops, switchShop, renewShop, logout } = useApp(), owner = can(user!.role, 'shop.edit')
  return (
    <div className="card form narrow"><h2>⏳ Abonnement expiré</h2>
      <p>L’abonnement de <b>{shop!.name}</b> a expiré le {fmtDate(shop!.expiresAt)}. Vos données sont conservées. Renouvelez pour continuer.</p>
      {owner ? <><p className="muted">Paiement simulé :</p><div className="row">{PLAN_MONTHS.map(m => <button key={m} onClick={() => renewShop(shop!.id, m)}>+ {m} mois</button>)}<button className="ghost" onClick={() => renewShop(shop!.id, 'licence')}>Licence</button></div></>
        : <p className="neg">Contactez le propriétaire de la boutique pour renouveler l’abonnement.</p>}
      {myShops.filter(x => x.id !== shop!.id).map(x => <button key={x.id} className="ghost" onClick={() => switchShop(x.id)}>Aller à « {x.name} »</button>)}
      <button className="ghost" onClick={logout}>Se déconnecter</button></div>)
}

export function Admin() {
  const { state, mutate, renewShop } = useApp()
  return (
    <div><h2>{t('admin')}</h2><h3>Boutiques</h3>
      <div className="scroll"><table><thead><tr><th>Boutique</th><th>Propriétaire</th><th>Formule</th><th>Fin</th><th>Statut</th><th></th></tr></thead>
        <tbody>{state.shops.map(sh => { const left = remainingDays(sh); return <tr key={sh.id}><td>{sh.name}</td><td>{(() => { const o = state.users.find(u => u.role === 'proprietaire' && (u.shopIds ?? [u.shopId]).includes(sh.id)); return o ? `${o.name} · ${fmtPhone(o.phone)} · ${o.email}` : '—' })()}</td><td>{sh.plan}</td><td>{sh.plan === 'licence' ? '—' : `${fmtDate(sh.expiresAt)}${left !== null ? ` (${left} j)` : ''}`}</td><td>{sh.active ? 'Active' : 'Suspendue'}</td>
          <td className="row"><button className="ghost" onClick={() => mutate(s => { const x = s.shops.find(a => a.id === sh.id)!; x.active = !x.active })}>{sh.active ? 'Suspendre' : 'Activer'}</button>
            <button className="ghost" onClick={() => renewShop(sh.id, 1)}>+1 mois</button><button className="ghost" onClick={() => renewShop(sh.id, 12)}>+12 mois</button><button className="ghost" onClick={() => renewShop(sh.id, 'licence')}>Licence</button>
            {!firebaseOn && <button className="danger" onClick={() => confirm('Supprimer cette boutique et ses données ?') && mutate(s => { s.shops = s.shops.filter(a => a.id !== sh.id); s.users = s.users.filter(u => u.shopId !== sh.id); delete s.data[sh.id] })}>{t('delete')}</button>}</td></tr> })}</tbody></table></div>
      <h3>Utilisateurs</h3>
      <div className="scroll"><table><thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th></th></tr></thead>
        <tbody>{state.users.filter(u => u.role !== 'superadmin').map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active ? 'Actif' : 'Désactivé'}</td>
          <td><button className="ghost" onClick={() => mutate(s => { const x = s.users.find(a => a.id === u.id)!; x.active = !x.active })}>{u.active ? 'Désactiver' : 'Activer'}</button></td></tr>)}</tbody></table></div></div>)
}
