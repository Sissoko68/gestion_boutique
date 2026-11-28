import { digitsOnly, normalizePhone } from './store'

/** Téléphone du Mali : indicatif +223 fixe, 8 chiffres maximum, chiffres uniquement. */
export function PhoneInput({ value, onChange, ...rest }: { value?: string; onChange: (v: string) => void; required?: boolean; disabled?: boolean; placeholder?: string }) {
  return (
    <span className="phone"><span className="cc">🇲🇱 +223</span>
      <input inputMode="numeric" autoComplete="tel-national" maxLength={8} pattern="[0-9]{8}" title="8 chiffres (numéro du Mali)" placeholder="70 00 00 00" {...rest}
        value={normalizePhone(value ?? '')} onChange={e => onChange(digitsOnly(e.target.value).slice(0, 8))} /></span>)
}
/** Nombre entier : seuls les chiffres sont acceptés, avec une longueur maximale. */
export function NumInput({ value, onChange, max = 9, ...rest }: { value: string; onChange: (v: string) => void; max?: number; [k: string]: any }) {
  return <input inputMode="numeric" pattern="[0-9]*" maxLength={max} {...rest} value={value} onChange={e => onChange(digitsOnly(e.target.value).slice(0, max))} />
}
