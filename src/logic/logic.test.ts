import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyData, seed } from './seed'
import { applyOperation, cancelOperation, returnItems, saleLine, purchaseLine } from './operations'
import { stats, slicePeriod, productProfit } from './stats'
import { balance, recordPayment, debtors } from './debts'
import { incomeRows, expenseRows, totalRows } from './finance'
import { isExpired, renew, remainingDays } from './subscription'
import { applyInventory } from './inventory'
import { closeCash, cashDay } from './cash'
import { parseBackup } from './backup'
import { opTotals } from './money'
import { createOwner, authenticate } from './auth'
import { searchAll } from './search'
import { can, pagesFor, setPerms } from '../permissions'
import { normalizePhone, isMaliPhone, fmtPhone, digitsOnly, waNumber } from './phone'
import { today } from '../utils'

const shop = () => seed().data.s1
const buy = (d: any, name = 'Savon', qty = 10, cost = 100, sale = 150, cat = 'Hygiène', paid?: number) => {
  const l = purchaseLine(d, [], name, qty, cost, sale, cat); assert.ok(l.line, l.error)
  return applyOperation(d, 'purchases', [l.line!], 'f1', 'Espèces', { by: 'T', paid })
}

test('un achat crée le produit directement en stock (catégorie obligatoire)', () => {
  const d = emptyData(); d.suppliers.push({ id: 'f1', name: 'F', phone: '1', email: '' })
  assert.match(purchaseLine(d, [], 'Savon', 10, 100, 150, '').error ?? '', /catégorie/)
  buy(d); assert.equal(d.products.length, 1); assert.equal(d.products[0].stock, 10); assert.equal(d.products[0].category, 'Hygiène')
  buy(d, 'savon', 5); assert.equal(d.products.length, 1); assert.equal(d.products[0].stock, 15)
})
test('vente : stock insuffisant refusé, stock diminué, remise et TVA', () => {
  const d = shop(); assert.match(saleLine(d, [], 'p2', 99, 6500).error ?? '', /Stock insuffisant/)
  const l = saleLine(d, [], 'p1', 2, 15000).line!
  const op = applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T', discount: 1000, taxRate: 18 }) as any
  assert.equal(op.subtotal, 30000); assert.equal(op.discount, 1000); assert.equal(op.tax, 5220); assert.equal(op.total, 34220); assert.equal(d.products[0].stock, 18)
})
test('annuler une vente rétablit le stock et sort des statistiques', () => {
  const d = shop(); const l = saleLine(d, [], 'p1', 2, 15000).line!
  const op = applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' }) as any
  assert.equal(stats(d).sales, 30000); assert.equal(cancelOperation(d, 'sales', op.id, 'T'), null)
  assert.equal(d.products[0].stock, 20); assert.equal(stats(d).sales, 0); assert.match(cancelOperation(d, 'sales', op.id, 'T') ?? '', /déjà/)
})
test('annuler un achat déjà vendu est refusé', () => {
  const d = emptyData(); d.suppliers.push({ id: 'f1', name: 'F', phone: '1', email: '' }); d.clients.push({ id: 'c1', name: 'C', phone: '1', email: '' })
  const p = buy(d) as any; const l = saleLine(d, [], d.products[0].id, 8, 150).line!
  applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' })
  assert.match(cancelOperation(d, 'purchases', p.id, 'T') ?? '', /impossible/)
})
test('vente à crédit : dette, règlement partiel, règlement trop grand refusé', () => {
  const d = shop(); const l = saleLine(d, [], 'p1', 1, 15000).line!
  applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T', paid: 5000 })
  assert.equal(balance(d, 'client', 'c1'), 10000); assert.equal(debtors(d, 'client').length, 1)
  assert.match(recordPayment(d, 'client', 'c1', 20000, 'Espèces', 'T') ?? '', /dépasse/)
  assert.equal(recordPayment(d, 'client', 'c1', 4000, 'Wave', 'T'), null); assert.equal(balance(d, 'client', 'c1'), 6000)
  assert.equal(stats(d).receivables, 6000); assert.equal(totalRows(incomeRows(d)), 9000)
})
test('dette fournisseur : achat payé en partie', () => {
  const d = emptyData(); d.suppliers.push({ id: 'f1', name: 'F', phone: '1', email: '' }); buy(d, 'Savon', 10, 100, 150, 'Hygiène', 400)
  assert.equal(balance(d, 'supplier', 'f1'), 600); assert.equal(stats(d).payables, 600); assert.equal(totalRows(expenseRows(d)), 400)
})
test('retour client : stock remis, remboursement en dépense, marge corrigée', () => {
  const d = shop(); const l = saleLine(d, [], 'p1', 2, 15000).line!
  const op = applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' }) as any
  assert.equal(returnItems(d, op.id, 'p1', 1, 'Espèces', 'T'), null); assert.equal(d.products[0].stock, 19)
  assert.match(returnItems(d, op.id, 'p1', 5, 'Espèces', 'T') ?? '', /maximum 1/)
  assert.equal(stats(d).sales, 15000); assert.equal(stats(d).profit, 2500); assert.equal(totalRows(expenseRows(d)), 15000)
  assert.match(cancelOperation(d, 'sales', op.id, 'T') ?? '', /retours/)
})
test('recettes et dépenses : automatiques + manuelles, bénéfice', () => {
  const d = shop(); const l = saleLine(d, [], 'p1', 1, 15000).line!; applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' })
  d.txs.push({ id: 't1', date: today(), type: 'depense', label: 'Loyer', amount: 1000, method: 'Espèces' }, { id: 't2', date: today(), type: 'recette', label: 'Prime', amount: 500, method: 'Espèces' })
  const s = stats(d); assert.equal(s.recettes, 15500); assert.equal(s.depenses, 1000); assert.equal(s.cash, 14500); assert.equal(s.profit, 2500 + 500 - 1000)
  assert.equal(incomeRows(d).filter(r => r.auto).length, 1); assert.equal(expenseRows(d).filter(r => !r.auto).length, 1)
})
test('bénéfice par produit et filtre par période', () => {
  const d = shop(); const l = saleLine(d, [], 'p3', 10, 700).line!; applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' })
  assert.equal(productProfit(d)[0].margin, 1500); assert.equal(slicePeriod(d, '2000-01-01', '2000-01-02').sales.length, 0); assert.equal(slicePeriod(d, today(), today()).sales.length, 1)
})
test('abonnement : expiration, renouvellement, licence', () => {
  const s: any = { plan: 'abonnement', active: true, expiresAt: new Date(Date.now() - 864e5).toISOString() }
  assert.equal(isExpired(s), true); renew(s, 1); assert.equal(isExpired(s), false); assert.ok((remainingDays(s) ?? 0) >= 29)
  assert.equal(isExpired({ ...s, plan: 'licence', expiresAt: undefined }), false)
})
test('inventaire et clôture de caisse', () => {
  const d = shop(); assert.equal(applyInventory(d, { p1: 18 }, 'T'), null); assert.equal(d.products[0].stock, 18); assert.equal(d.inventories[0].lines[0].expected, 20)
  assert.match(applyInventory(d, { p1: -1 }, 'T') ?? '', /entiers positifs/)
  const l = saleLine(d, [], 'p1', 1, 15000).line!; applyOperation(d, 'sales', [l], 'c1', 'Espèces', { by: 'T' })
  assert.equal(cashDay(d, today()).net, 15000); assert.equal(closeCash(d, today(), 1000, 15500, '', 'T'), null); assert.equal(d.closings[0].diff, -500)
})
test('sauvegarde, inscription, connexion, recherche, droits', () => {
  assert.ok(parseBackup(JSON.stringify({ data: shop() })).data); assert.ok(parseBackup('xx').error); assert.ok(parseBackup('{"a":1}').error)
  const s = seed(false); createOwner(s, { name: 'A', email: 'a@a.com', password: '123456', shopName: 'B', plan: 'abonnement', months: 3 })
  assert.equal(s.users[0].shopIds?.length, 1); assert.ok(s.shops[0].expiresAt); assert.ok(authenticate(s, 'a@a.com', '123456').user)
  assert.equal(searchAll(shop(), 'riz', ['products']).length, 1); assert.equal(searchAll(shop(), '6002', ['products'])[0].title, 'Huile 5 L')
  assert.equal(can('caissier', 'tx.edit'), false); assert.equal(can('proprietaire', 'tx.edit'), true); assert.equal(opTotals([], 5, 18).total, 0)
})

test('numéros du Mali : 8 chiffres, indicatif +223, chiffres seulement', () => {
  assert.equal(normalizePhone('+223 70 00 00 00'), '70000000'); assert.equal(isMaliPhone('7000000'), false); assert.equal(isMaliPhone('70000000'), true)
  assert.equal(isMaliPhone('7000000a'), false); assert.equal(fmtPhone('70000000'), '+223 70 00 00 00'); assert.equal(digitsOnly('7a0-0'), '700'); assert.equal(waNumber('70000000'), '22370000000')
})
test('droits des rôles configurables par le propriétaire', () => {
  setPerms(undefined)
  assert.equal(can('vendeur', 'sale.cancel'), false); assert.ok(pagesFor('vendeur').includes('sales')); assert.ok(!pagesFor('vendeur').includes('reports')); assert.equal(can('vendeur', 'finance.view'), false); assert.equal(can('gerant', 'finance.view'), true)
  setPerms({ vendeur: { pages: ['sales', 'reports', 'employees'], actions: ['sale.cancel', 'shop.edit'] } })
  assert.equal(can('vendeur', 'sale.cancel'), true); assert.equal(can('vendeur', 'shop.edit'), false); assert.ok(pagesFor('vendeur').includes('reports'))
  assert.ok(!pagesFor('vendeur').includes('employees')); assert.ok(pagesFor('vendeur').includes('dashboard')); assert.ok(!pagesFor('vendeur').includes('products'))
  assert.equal(can('proprietaire', 'nimporte.quoi'), true); assert.equal(can('gerant', 'sale.create'), true)
  setPerms(undefined)
})
