import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { NumInput } from './Inputs'
import { useApp, fmt, fmtTime, Line, saleLine, purchaseLine, applyOperation, cancelOperation, opTotals, findByName, findByBarcode, PAYMENTS, can, receiptHtml, printHtml } from './store'

/** Ventes (client + produits existants) et Achats (fournisseur + produits créés automatiquement en stock). */
export default function Ops({ kind }: { kind: 'sales' | 'purchases' }) {
  const { data, shop, user, act } = useApp()
  const isSale = kind === 'sales'
  const parties = isSale ? data!.clients : data!.suppliers
  const canCreate = can(user!.role, isSale ? 'sale.create' : 'purchase.create'), canCancel = can(user!.role, isSale ? 'sale.cancel' : 'purchase.cancel'), canDiscount = can(user!.role, 'discount.give')
  const [sp] = useSearchParams(), [q, setQ] = useState(sp.get('q') || ''), [limit, setLimit] = useState(30)
  const [party, setParty] = useState(''), [pay, setPay] = useState(PAYMENTS[0]), [lines, setLines] = useState<Line[]>([])
  const [pid, setPid] = useState(''), [name, setName] = useState(''), [qty, setQty] = useState(''), [price, setPrice] = useState(''), [sale, setSale] = useState('')
  const [category, setCategory] = useState(''), [barcode, setBarcode] = useState(''), [scan, setScan] = useState(''), [discount, setDiscount] = useState(''), [paid, setPaid] = useState(''), [err, setErr] = useState('')
  const cats = [...new Set<string>(data!.products.map(p => p.category).filter(Boolean))]

  const pickProduct = (id: string) => { setPid(id); const p = data!.products.find(x => x.id === id); if (p) setPrice(String(p.price)) }
  const typeName = (v: string) => { setName(v); const p = findByName(data!, v); if (p) { setPrice(String(p.cost)); setSale(String(p.price)); setCategory(p.category ?? ''); setBarcode(p.barcode ?? '') } }
  const onScan = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return
    e.preventDefault(); const p = findByBarcode(data!, scan)
    if (p) { pickProduct(p.id); setErr(''); setQty(qty || '1') } else setErr('Code-barres inconnu.')
    setScan('')
  }
  const add = (e: React.FormEvent) => {
    e.preventDefault()
    const r = isSale ? saleLine(data!, lines, pid, Number(qty), Number(price)) : purchaseLine(data!, lines, name, Number(qty), Number(price), Number(sale), category, barcode)
    if (r.error) return setErr(r.error)
    setLines([...lines, r.line!]); setErr(''); setPid(''); setName(''); setQty(''); setPrice(''); setSale(''); setCategory(''); setBarcode('')
  }
  const t = opTotals(lines, isSale ? Number(discount) || 0 : 0, isSale ? shop!.taxRate || 0 : 0)
  const paidNow = paid === '' ? t.total : Number(paid)
  const save = () => {
    const snapshot = lines
    const e = act(d => applyOperation(d, kind, snapshot, party, pay, { by: user!.name, discount: Number(discount) || 0, taxRate: shop!.taxRate || 0, paid: paidNow }),
      `${isSale ? 'vente' : 'achat'} de ${fmt(t.total)}${paidNow < t.total ? ` (reste ${fmt(t.total - paidNow)})` : ''}`, isSale ? 'in' : 'out', paidNow)
    if (e) return setErr(e)
    setLines([]); setErr(''); setDiscount(''); setPaid('')
  }
  const cancel = (id: string) => { if (!confirm('Annuler cette opération ? Le stock sera rétabli.')) return; const e = act(d => cancelOperation(d, kind, id, user!.name), `${isSale ? 'vente' : 'achat'} annulé(e)`); if (e) alert(e) }
  const who = isSale ? 'Client' : 'Fournisseur'
  const name_ = (id: string) => parties.find(p => p.id === id)?.name ?? '—'
  const all = data![kind].filter(o => [name_(o.partyId), o.payment, o.date, o.id, ...o.lines.map(l => l.name)].join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <div className="bar"><h2>{isSale ? 'Ventes' : 'Achats'}</h2><input placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} /></div>
      {!isSale && <div className="card hint">Les produits achetés sont ajoutés <b>automatiquement</b> à « Produits & stocks » : inutile de les créer avant.</div>}
      {canCreate && (!parties.length ? <div className="card hint">Ajoutez d’abord un {who.toLowerCase()} : <Link to={`/app/${isSale ? 'clients' : 'suppliers'}`}>aller à la page {who}s</Link>.</div> : (
        <form className="card form" onSubmit={add}>
          <label>{who} *<select required value={party} onChange={e => setParty(e.target.value)}><option value="">— Choisir —</option>{parties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Mode de paiement *<select value={pay} onChange={e => setPay(e.target.value)}>{PAYMENTS.map(p => <option key={p}>{p}</option>)}</select></label>
          {isSale && <label>Scanner un code-barres<NumInput max={14} value={scan} onChange={setScan} onKeyDown={onScan} placeholder="Scannez ou tapez le code puis Entrée" /></label>}
          {isSale
            ? <label>Produit *<select required value={pid} onChange={e => pickProduct(e.target.value)}><option value="">— Choisir —</option>{data!.products.map(p => <option key={p.id} value={p.id}>{p.name} (stock {p.stock})</option>)}</select></label>
            : <label>Nom du produit *<input required list="prods" value={name} onChange={e => typeName(e.target.value)} placeholder="Nouveau produit ou existant" /><datalist id="prods">{data!.products.map(p => <option key={p.id} value={p.name} />)}</datalist></label>}
          {!isSale && <label>Catégorie *<input list="cats" value={category} onChange={e => setCategory(e.target.value)} placeholder="Ex : Alimentation" /><datalist id="cats">{cats.map(c => <option key={c} value={c} />)}</datalist></label>}
          {!isSale && <label>Code-barres (facultatif)<NumInput max={14} value={barcode} onChange={setBarcode} /></label>}
          <label>Quantité *<NumInput max={6} required value={qty} onChange={setQty} /></label>
          <label>{isSale ? 'Prix de vente unitaire *' : 'Prix d’achat unitaire *'}<NumInput required value={price} onChange={setPrice} /></label>
          {!isSale && <label>Prix de vente unitaire *<NumInput required value={sale} onChange={setSale} /></label>}
          <button>Ajouter la ligne</button>
          {lines.map((l, i) => <p key={i} className="row">{l.name} × {l.qty} = {fmt(l.qty * l.price)}<button type="button" className="ghost" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button></p>)}
          {!!lines.length && <>
            {isSale && canDiscount && <label>Remise (montant, facultatif)<NumInput value={discount} onChange={setDiscount} /></label>}
            <p className="muted">Sous-total : {fmt(t.subtotal)}{t.discount ? ` · Remise : −${fmt(t.discount)}` : ''}{t.tax ? ` · TVA (${shop!.taxRate} %) : ${fmt(t.tax)}` : ''}</p>
            <label>Montant payé maintenant (laisser vide = tout payer ; moins = crédit)<NumInput value={paid} onChange={setPaid} placeholder={String(t.total)} /></label>
            <div className="row"><strong>Total : {fmt(t.total)}</strong>{paidNow < t.total && <span className="warn">Reste à payer : {fmt(t.total - paidNow)}</span>}<button type="button" onClick={save}>Valider {isSale ? 'la vente' : 'l’achat'}</button></div></>}
          {err && <p className="neg">{err}</p>}
        </form>))}
      <h3>Historique</h3>
      <div className="scroll"><table><thead><tr><th>Date et heure exactes</th><th>{who}</th><th>Paiement</th><th>Articles</th><th>Total</th><th>État</th><th></th></tr></thead>
        <tbody>{all.slice(0, limit).map(o => <tr key={o.id} className={o.cancelled ? 'cancelled' : ''}><td>{fmtTime(o.at)}</td><td>{name_(o.partyId)}</td><td>{o.payment}</td>
          <td>{o.lines.map(l => `${l.name} ×${l.qty}`).join(', ')}</td><td>{fmt(o.total)}</td>
          <td>{o.cancelled ? <span className="pill bad">Annulée</span> : o.total - o.paid > 0 ? <span className="pill warn">Reste {fmt(o.total - o.paid)}</span> : <span className="pill ok">Payé</span>}</td>
          <td className="row"><button className="ghost" onClick={() => printHtml(receiptHtml(shop!, o, name_(o.partyId), kind, fmtTime(o.at)))}>Reçu</button>
            {canCancel && !o.cancelled && <button className="danger" onClick={() => cancel(o.id)}>Annuler</button>}</td></tr>)}
          {!all.length && <tr><td colSpan={7} className="muted">Aucune opération.</td></tr>}</tbody></table></div>
      {all.length > limit && <p><button className="ghost" onClick={() => setLimit(limit + 30)}>Afficher plus ({all.length - limit})</button></p>}
    </div>)
}
