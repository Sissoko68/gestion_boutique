# Gestion de Boutique v3 (React + TypeScript + Firebase)

    npm install
    npm run dev        # lancer l'application
    npm test           # tests automatiques de la logique métier (stock, bénéfices, dettes, abonnement…)

## Deux modes
- **Local (par défaut)** : sans `.env`, tout est stocké dans le navigateur. Comptes de test :
  `demo@boutique.ml` / `demo123` (propriétaire), `admin@boutique.ml` / `admin123` (super admin).
- **Firebase** : copiez `.env.example` en `.env`, remplissez les 4 valeurs, activez Authentication (email/mot de passe)
  et Firestore. Créez le super admin à la main : un utilisateur dans Authentication + un document `users/{uid}` avec
  `{ name, email, role: "superadmin", active: true }`.

## Fonctions
Achats qui créent les produits en stock · ventes (remise, TVA, crédit) · annulation vente/achat · retours clients ·
dettes clients et fournisseurs · recettes et dépenses séparées (automatiques + manuelles) · reçu imprimable (PDF) ·
rapports par période (CSV pour Excel, impression PDF, bénéfice par produit) · inventaire · clôture de caisse ·
catégories et codes-barres (lecteur USB = saisie clavier) · abonnement avec date de fin, renouvellement et blocage ·
plusieurs boutiques par propriétaire · journal des actions · sauvegarde/restauration JSON · droits par action ·
mode hors connexion (PWA) · alertes de stock par lien WhatsApp/SMS · thème, langue, recherche globale.
Les paiements restent **simulés** (exercice scolaire, pas d'API Orange Money / Moov / Wave).

## Règles Firestore de départ (à durcir avant une vraie mise en ligne)
    rules_version = '2';
    service cloud.firestore { match /databases/{db}/documents {
      function me() { return get(/databases/$(db)/documents/users/$(request.auth.uid)).data; }
      match /users/{id} {
        allow read: if request.auth != null && (request.auth.uid == id || me().role == 'superadmin' || (me().shopId == resource.data.shopId && me().role in ['proprietaire','gerant']));
        allow create: if request.auth != null && (request.auth.uid == id || me().role == 'proprietaire');
        allow update: if request.auth != null && ((request.auth.uid == id && request.resource.data.role == resource.data.role) || me().role in ['proprietaire','superadmin']);
        allow delete: if request.auth != null && me().role in ['proprietaire','superadmin'];
      }
      match /shops/{id} { allow read, write: if request.auth != null && (me().shopId == id || (me().shopIds != null && id in me().shopIds) || me().role == 'superadmin'); }
      match /messages/{id} { allow create: if true; }
    } }

## Mise en ligne : Git + Vercel
1. **Git / GitHub** (dans le dossier du projet) :

       git init
       git add .
       git commit -m "Gestion de Boutique"
       git branch -M main
       git remote add origin https://github.com/VOTRE-NOM/gestion-boutique.git
       git push -u origin main

   (créez d'abord un dépôt vide « gestion-boutique » sur github.com). Le fichier `.gitignore` empêche d'envoyer `node_modules` et `.env`.
2. **Vercel** : vercel.com → *Add New… → Project* → importez le dépôt GitHub → laissez les réglages détectés
   (Vite, commande `npm run build`, dossier `dist`) → *Deploy*. Vercel donne un lien du type `https://gestion-boutique.vercel.app`.
3. **Avec Firebase** (recommandé : les employés se connectent depuis leur propre téléphone) : dans Vercel →
   *Settings → Environment Variables*, ajoutez `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_APP_ID`, puis *Redeploy*. Dans la console Firebase → Authentication → Settings → *Authorized domains*,
   ajoutez le domaine `xxxx.vercel.app`. Publiez les règles Firestore ci-dessous.
   Sans Firebase, le site marche en mode local : les données restent dans le navigateur de chacun (compte démo : `demo@boutique.ml` / `demo123`).

## Droits des rôles
Le propriétaire peut tout faire. Dans **Paramètres → Droits des rôles**, il choisit pour chaque rôle (gérant, caissier, magasinier, vendeur)
les pages visibles et les actions autorisées. Les employés et la configuration de la boutique restent réservés au propriétaire.
Un employé désactivé ne peut plus se connecter.

## Limites connues
- Les droits par action sont appliqués dans l'interface ; Firestore ne vérifie que l'appartenance à la boutique.
- Toutes les données d'une boutique sont dans un seul document Firestore (limite 1 Mo) ; en cas d'écriture simultanée, la dernière gagne.
- Anglais : menus, tableau de bord et paramètres seulement.
