/** Petites fonctions du navigateur (téléchargement, impression). */
export function download(filename: string, text: string, mime = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.download = filename; a.click()
}
/** Ouvre une page d'impression (l'utilisateur peut choisir « Enregistrer en PDF »). */
export function printHtml(html: string) {
  const w = window.open('', '_blank', 'width=460,height=720')
  if (!w) return alert('Autorisez les fenêtres pop-up pour imprimer.')
  w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 300)
}
