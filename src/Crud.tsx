import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { today, nowIso, fmtTime, fmtPhone, normalizePhone, isMaliPhone, t } from './store'
import { PhoneInput, NumInput } from './Inputs'

export interface Field { key: string; label: string; type?: 'text' | 'number' | 'email' | 'date' | 'select' | 'password' | 'phone'; options?: string[]; table?: boolean; form?: boolean; optional?: boolean; min?: number; max?: number; datalist?: string[] }
interface Props {
  title: string; items: any[]; fields: Field[]; hint?: React.ReactNode; before?: React.ReactNode
  onSave: (i: any) => void | string | null | Promise<string | null | void>
  onDelete: (id: string) => void | string | Promise<void | string>
  canEdit?: boolean; canAdd?: boolean; canDelete?: boolean; rowClass?: (i: any) => string; extra?: (i: any) => React.ReactNode
}

/** Tableau + formulaire générique. Tous les champs sont obligatoires sauf ceux marqués `optional`. Nombres : chiffres seulement ; téléphones : Mali (+223, 8 chiffres). */
export default function Crud({ title, items, fields, hint, before, onSave, onDelete, canEdit = true, canAdd = true, canDelete, rowClass, extra }: Props) {
  const inForm = fields.filter(f => f.form !== false)
  const blank = () => Object.fromEntries(inForm.map(f => [f.key, f.type === 'select' ? f.options![0] : f.type === 'date' ? today() : '']))
  const [form, setForm] = useState<any>(null), [err, setErr] = useState(''), [limit, setLimit] = useState(50)
  const [sp] = useSearchParams(), [q, setQ] = useState(sp.get('q') || '')
  const del = canDelete ?? canEdit
  const cols = fields.filter(f => f.type !== 'password' && f.table !== false)
  const all = items.filter(i => fields.filter(f => f.type !== 'password').map(f => i[f.key]).join(' ').toLowerCase().includes(q.toLowerCase()))
  const rows = all.slice(0, limit)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = { ...form }
    if (inForm.some(f => !f.optional && f.type !== 'select' && !(f.type === 'password' && v.id) && !String(v[f.key] ?? '').trim())) return setErr('Remplissez tous les champs obligatoires.')
    for (const f of inForm) {
      if (f.type === 'number') { v[f.key] = Number(v[f.key]); if (f.min !== undefined && v[f.key] < f.min) return setErr(`${f.label} : minimum ${f.min}.`) }
      else if (f.type === 'phone') { v[f.key] = normalizePhone(v[f.key] ?? ''); if (v[f.key] && !isMaliPhone(v[f.key])) return setErr(`${f.label} : numéro du Mali à 8 chiffres (indicatif +223).`) }
      else if (typeof v[f.key] === 'string' && f.type !== 'password') v[f.key] = v[f.key].trim()
    }
    if (!v.id) v.createdAt = nowIso()
    const r = await onSave(v)
    if (typeof r === 'string') setErr(r); else { setForm(null); setErr('') }
  }
  const set = (k: string) => (val: string) => setForm({ ...form, [k]: val })
  return (
    <div>
      <div className="bar"><h2>{title}</h2>
        <input placeholder={t('search')} value={q} onChange={e => { setQ(e.target.value); setLimit(50) }} />
        {canAdd && <button onClick={() => { setForm(blank()); setErr('') }}>{t('add')}</button>}</div>
      {hint && <div className="card hint">{hint}</div>}
      {before}
      {form && (
        <form className="card form" onSubmit={submit}>
          {inForm.map(f => {
            const req = !f.optional && !(f.type === 'password' && form.id)
            return (
              <label key={f.key}>{f.label}{f.optional ? ' (facultatif)' : ' *'}
                {f.type === 'select' ? <select value={form[f.key] ?? f.options![0]} onChange={e => set(f.key)(e.target.value)}>{f.options!.map(o => <option key={o}>{o}</option>)}</select>
                  : f.type === 'phone' ? <PhoneInput required={req} value={form[f.key]} onChange={set(f.key)} />
                  : f.type === 'number' ? <NumInput required={req} max={f.max ?? 9} value={String(form[f.key] ?? '')} onChange={set(f.key)} />
                  : <><input type={f.type || 'text'} list={f.datalist ? 'dl-' + f.key : undefined} required={req} minLength={f.type === 'password' ? 6 : undefined} value={form[f.key] ?? ''} onChange={e => set(f.key)(e.target.value)} />
                    {f.datalist && <datalist id={'dl-' + f.key}>{f.datalist.map(o => <option key={o} value={o} />)}</datalist>}</>}
              </label>)
          })}
          {err && <p className="neg">{err}</p>}
          <div className="row"><button>{t('save')}</button><button type="button" className="ghost" onClick={() => setForm(null)}>{t('cancel')}</button></div>
        </form>)}
      <div className="scroll"><table>
        <thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}<th>{t('createdAt')}</th>{(canEdit || del || extra) && <th></th>}</tr></thead>
        <tbody>{rows.map(i => (
          <tr key={i.id} className={rowClass?.(i)}>{cols.map(c => <td key={c.key}>{c.type === 'number' ? Number(i[c.key]).toLocaleString('fr-FR') : c.type === 'phone' ? fmtPhone(i[c.key]) : i[c.key]}</td>)}<td className="muted">{fmtTime(i.createdAt)}</td>
            {(canEdit || del || extra) && <td className="row">{extra?.(i)}{canEdit && <button className="ghost" onClick={() => { setForm({ ...i, password: '' }); setErr('') }}>{t('edit')}</button>}
              {del && <button className="danger" onClick={async () => { if (confirm('Supprimer cet élément ?')) { const r = await onDelete(i.id); if (typeof r === 'string') alert(r) } }}>{t('delete')}</button>}</td>}</tr>))}
          {!rows.length && <tr><td colSpan={cols.length + 2} className="muted">—</td></tr>}</tbody>
      </table></div>
      {all.length > limit && <p><button className="ghost" onClick={() => setLimit(limit + 50)}>Afficher plus ({all.length - limit})</button></p>}
    </div>)
}
