# ELMEZYANY BIO | المزياني بيو — TASK 02 : Base de données & Sécurité Supabase

Ce dossier contient les scripts SQL et la procédure manuelle pour configurer la base de données PostgreSQL, les politiques de sécurité (RLS), le bucket Storage et les données initiales exactes du projet sur Supabase.

- **Projet Supabase cible :** `https://yfxskebpzylfmbhrrdtf.supabase.co`
- **Portée de TASK 02 :** Préparation complète du schéma, de la sécurité RLS, du bucket `product-images` et de l'import initial (sans modifier le site public ni remplacer encore `localStorage` dans le Dashboard).

---

## Contenu du dossier

- `TASK_02_SETUP.sql` : Script idempotent (`BEGIN ... COMMIT`) qui crée :
  - les tables `categories`, `products`, `packs`, `pack_items`, `store_settings`, `admin_users` ;
  - la fonction `public.is_admin()` (`SECURITY DEFINER`) et le trigger `public.set_updated_at()` ;
  - les index de performance et contraintes d'intégrité (`CHECK`, clés étrangères) ;
  - les privilèges explicites (`REVOKE` / `GRANT`) et politiques **RLS** strictes sur toutes les tables ;
  - le bucket Storage `product-images` (`public`, limite `5 Mo`, formats `image/jpeg`, `image/png`, `image/webp`) et ses politiques d'accès ;
  - l'import initial exact : **8 catégories**, **23 produits**, **3 packs**, **8 liaisons `pack_items`** et **1 configuration `store_settings`** (`WhatsApp : 212666634676`, zéro donnée inventée).
- `TASK_02_VERIFY.sql` : Script de vérification (lecture seule + sondes RLS annulées par `ROLLBACK`) pour contrôler les comptages, relations, statuts RLS, `GRANT`, politiques, bucket Storage et blocage des écritures non-admin.

---

## Étapes d'installation dans Supabase

### Étape 1 — Exécuter `TASK_02_SETUP.sql`

1. Ouvrez le tableau de bord Supabase de votre projet (`https://yfxskebpzylfmbhrrdtf.supabase.co`).
2. Allez dans **SQL Editor** -> **New query**.
3. Copiez-collez l'intégralité du fichier `supabase/TASK_02_SETUP.sql`.
4. Cliquez sur **Run**.
5. Vérifiez que l'exécution se termine sans erreur (`Success`).

> Le script est **idempotent** (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) : le relancer ne créera pas de doublons et n'effacera pas vos données existantes.

---

### Étape 2 — Configurer Supabase Authentication (Email / Password)

1. Dans le menu latéral de Supabase, ouvrez **Authentication** -> **Sign In / Providers** (ou **Providers**).
2. Vérifiez que le fournisseur **Email** est activé (**Enable Email provider**).
3. **Recommandation sécurité :** Dans **Authentication** -> **Sign In / Providers** -> **User Signups**, désactivez l'inscription publique libre (**Allow new users to sign up** = OFF) si seul le propriétaire gère le Dashboard.
   - Même si l'inscription restait activée, un utilisateur authentifié non présent dans `public.admin_users` avec `is_active = true` ne dispose **d'aucun droit d'écriture** grâce à `public.is_admin()`.

---

### Étape 3 — Créer manuellement le premier compte administrateur

Ne créez jamais d'administrateur automatiquement côté client et ne stockez aucun mot de passe dans le code.

1. Dans Supabase Dashboard, allez dans **Authentication** -> **Users**.
2. Cliquez sur **Add user** -> **Create new user**.
3. Saisissez l'adresse e-mail du propriétaire et un mot de passe robuste.
4. Cochez **Auto Confirm User** puis validez.
5. Ouvrez ensuite **SQL Editor** -> **New query** et exécutez la requête suivante en remplaçant `proprietaire@exemple.com` par l'e-mail exact créé à l'étape 3 :

```sql
INSERT INTO public.admin_users (user_id, email, role, is_active)
SELECT id, email, 'super_admin', true
FROM auth.users
WHERE lower(email) = lower('proprietaire@exemple.com')
ON CONFLICT (user_id) DO UPDATE
SET
  email = EXCLUDED.email,
  role = 'super_admin',
  is_active = true;
```

6. Vérifiez que la ligne a bien été créée :

```sql
SELECT user_id, email, role, is_active, created_at
FROM public.admin_users;
```

---

### Étape 4 — Exécuter `TASK_02_VERIFY.sql`

1. Ouvrez **SQL Editor** -> **New query**.
2. Copiez-collez l'intégralité du fichier `supabase/TASK_02_VERIFY.sql` et cliquez sur **Run**.
3. Contrôlez les résultats attendus :
   - **Comptages :** `categories = 8`, `products = 23`, `packs = 3`, `pack_items = 8`, `store_settings = 1`, `admin_users >= 1` (statut `PASS`).
   - **Intégrité relationnelle :** `0` orphelin sur toutes les vérifications (`PASS`).
   - **RLS :** `rls_enabled = true` (`PASS`) sur `admin_users`, `categories`, `products`, `packs`, `pack_items`, `store_settings`.
   - **Privilèges :** `anon` possède uniquement `SELECT` sur les tables publiques (et aucun droit sur `admin_users`) ; `admin_users` n'a aucun `INSERT/UPDATE/DELETE` accordé aux rôles clients.
   - **Storage :** bucket `product-images` (`public = true`, `file_size_limit = 5242880`, types `image/jpeg`, `image/png`, `image/webp`) -> `PASS`.
   - **Sondes RLS (onglet Messages / Notices) :** `PASS: All anonymous and non-admin RLS isolation probes passed`.

---

## Règles de sécurité appliquées

- **Aucune clé secrète (`service_role`)** dans le dépôt ni côté navigateur.
- **Aucune élévation automatique :** être simplement connecté (`authenticated`) ne donne **pas** accès à l'administration ; la fonction `public.is_admin()` vérifie explicitement `auth.uid()` dans `public.admin_users` avec `is_active = true` et `role IN ('admin', 'super_admin')`.
- **Table `admin_users` verrouillée :** aucune politique `INSERT`, `UPDATE` ou `DELETE` pour `anon` ou `authenticated`. La gestion des administrateurs se fait uniquement depuis le SQL Editor / côté privilège propriétaire.
- **Catalogue cohérent :** si une catégorie (`is_visible = false`) est masquée, ses produits ne sont plus exposés publiquement via RLS (`products_public_select`), tout comme les `pack_items` liés à un pack ou produit masqué.
