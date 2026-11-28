/** CSV lisible par Excel (séparateur « ; » + BOM UTF-8). */
export const toCsv = (rows: (string | number)[][]) => '\uFEFF' + rows.map(r => r.map(c => { const s = String(c ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(';')).join('\r\n')
