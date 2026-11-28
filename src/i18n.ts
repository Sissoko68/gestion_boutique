let lang: 'fr' | 'en' = 'fr'
export const setLang = (l: 'fr' | 'en') => { lang = l }
const D: Record<string, [string, string]> = {
  dashboard: ['Tableau de bord', 'Dashboard'], products: ['Produits & stocks', 'Products & stock'], sales: ['Ventes', 'Sales'], purchases: ['Achats', 'Purchases'],
  clients: ['Clients', 'Customers'], suppliers: ['Fournisseurs', 'Suppliers'], employees: ['Employés', 'Employees'],
  reports: ['Rapports', 'Reports'], returns: ['Retours', 'Returns'], debts: ['Dettes', 'Debts'], incomes: ['Recettes', 'Income'], expenses: ['Dépenses', 'Expenses'], inventory: ['Inventaire', 'Inventory'], cash: ['Clôture de caisse', 'Cash closing'], journal: ['Journal', 'Activity log'], subscription: ['Abonnement', 'Subscription'], settings: ['Paramètres', 'Settings'], admin: ['Administration', 'Administration'],
  search: ['Rechercher…', 'Search…'], noResult: ['Aucun résultat', 'No result'], add: ['+ Ajouter', '+ Add'], edit: ['Modifier', 'Edit'], delete: ['Supprimer', 'Delete'],
  save: ['Enregistrer', 'Save'], cancel: ['Annuler', 'Cancel'], createdAt: ['Enregistré le', 'Recorded on'], logout: ['↩ Se déconnecter', '↩ Log out'], more: ['Plus', 'More'],
  welcome: ['Bienvenue sur Gestion de Boutique !', 'Welcome to Gestion de Boutique!'], welcomeSub: ['Gérez facilement votre boutique.', 'Manage your shop easily.'],
  kSales: ['Ventes totales', 'Total sales'], kProducts: ['Produits', 'Products'], kClients: ['Clients', 'Customers'], kExpenses: ['Dépenses', 'Expenses'], kIncome: ['Recettes', 'Income'], kCash: ['Solde de caisse', 'Cash balance'], kDebts: ['Dettes clients', 'Customer debts'], online: ['En ligne', 'Online'], offline: ['Hors ligne', 'Offline'], pending: ['Synchronisation…', 'Syncing…'],
  profit: ['Bénéfice', 'Profit'], loss: ['Perte', 'Loss'], lowStock: ['en stock faible', 'low in stock'], stockOk: ['Stocks corrects', 'Stock levels OK'],
  last7: ['Aperçu des ventes (7 derniers jours)', 'Sales overview (last 7 days)'], lastOps: ['Dernières opérations', 'Latest operations'], noOps: ['Aucune opération.', 'No operations yet.'],
  sProfile: ['Mon profil', 'My profile'], sShop: ['Ma boutique', 'My shop'], sPrefs: ['Préférences', 'Preferences'], sSecurity: ['Sécurité', 'Security'], sData: ['Données', 'Data'], sApp: ['Application', 'Application'],
  language: ['Langue', 'Language'], theme: ['Thème', 'Theme'], light: ['Clair', 'Light'], dark: ['Sombre', 'Dark'], auto: ['Automatique', 'Automatic'],
  timeFmt: ['Format de l’heure', 'Time format'], preview: ['Aperçu (heure exacte)', 'Preview (exact time)']
}
export const t = (k: string) => D[k]?.[lang === 'en' ? 1 : 0] ?? k
