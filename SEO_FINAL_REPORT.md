# TASK 09 — RAPPORT SEO 360° COMPLET — ELMEZYANY BIO | المزياني بيو

**Domaine cible canonique :** `https://www.elmezyanybio.com/`  
**Domaine apex :** `https://elmezyanybio.com/` (redirection permanente 308 vers `https://www.elmezyanybio.com/`)  
**Marché & Langue :** Maroc (`ar-MA`, RTL)  
**Date du rapport :** 2026-12-15  

> **Note importante sur le déploiement :** Conformément aux instructions, aucune mise en production Vercel ni force push GitHub n'a été déclenché. Les optimisations ont été appliquées localement dans le projet et validées par compilation (`npm run build`), vérification TypeScript (`npm run lint`) et contrôles automatisés sur le build `dist/`.

---

## 1. Audit initial (Code source & Domaine public)

Un audit complet a été réalisé sur les fichiers sources du dépôt ainsi que sur les réponses HTTP réelles du domaine en production (`elmezyanybio.com` et `www.elmezyanybio.com`) :

### Problèmes détectés avant correction

1. **Références obsolètes au domaine Vercel temporaire (`elmezyany-bio-murex.vercel.app`) :**
   - `<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` et `Organization` JSON-LD dans `index.html` pointaient encore vers `https://elmezyany-bio-murex.vercel.app/`.
   - `public/sitemap.xml` et `public/robots.txt` déclaraient encore `https://elmezyany-bio-murex.vercel.app/` (confirmé par requête HTTP directe sur `https://www.elmezyanybio.com/robots.txt` et `/sitemap.xml`).
   - `public-supabase.js` et `supabase/TASK_02_SETUP.sql` utilisaient encore `https://elmezyany-bio-murex.vercel.app` comme `canonical_url` par défaut.
2. **Balises On-Page & Langue :**
   - `<html lang="ar" dir="rtl">` n'était pas ciblé explicitement sur le Maroc (`ar-MA`).
   - Le `<title>` et la `<meta name="description">` n'étaient pas alignés sur les formulations cibles optimisées pour la marque et les recherches marocaines.
   - Absence des balises `<link rel="alternate" hreflang="ar-MA">` / `x-default`, `meta robots` explicite (`max-image-preview:large`), et `apple-touch-icon`.
3. **Image de partage Open Graph / Twitter (`og:image`) :**
   - `og:image` pointait vers `brand-logo.webp` (`512×512`, format carré WebP) au lieu d'une bannière paysage `1200×630` JPEG universellement compatible (WhatsApp, Facebook, X/Twitter, LinkedIn).
4. **Données structurées JSON-LD limitées :**
   - Seul un nœud `Organization` basique était présent ; absence de graphe complet `Organization` + `WebSite` + `WebPage` + `FAQPage` (reflétant les 8 questions réelles visibles dans `#faq`).
5. **En-têtes HTTP & Redirections (`vercel.json`) :**
   - Bien que Vercel redirige déjà `elmezyanybio.com` vers `www.elmezyanybio.com` en `308`, aucune règle explicite de redirection ni d'en-tête `X-Robots-Tag: noindex, nofollow, noarchive` sur `/admin/` n'était versionnée dans `vercel.json`.
6. **Performance & Dimensions d'images :**
   - Absence de `<link rel="preload" as="image" href="/assets/images/hero-scene.webp" fetchpriority="high" />` pour l'image LCP principale.
   - Dimensions HTML imprécises sur `hero-scene.webp` (`1200×900` au lieu de `1200×896`), `about-store.webp` (`600×450` au lieu de `900×672`) et `store-honey-shelves.webp` (`800×1060` au lieu de `798×1060`), ainsi que l'absence de `decoding="async"` sur les images hors écran et dynamiques.
7. **Sitemap XML :**
   - `public/sitemap.xml` contenait une balise `<lastmod>2026-12-11</lastmod>` statique et l'URL `.vercel.app`.
8. **Environnement de prévisualisation / Résilience sans variables Supabase :**
   - Lors de l'import GitHub sans fichier `.env.local`, le site public et `/admin/` affichaient une erreur de configuration au lieu de fonctionner normalement.

---

## 2. Corrections réalisées & Fichiers modifiés

| Fichier | Modifications appliquées |
|---|---|
| `index.html` | Passage à `lang="ar-MA"`, mise à jour exacte du `<title>` et `<meta name="description">`, canonical `https://www.elmezyanybio.com/`, `hreflang="ar-MA"` & `x-default`, `robots` (`max-image-preview:large`), Open Graph complet (`1200×630` `og-share.jpg`), Twitter Card, `apple-touch-icon`, preload LCP `hero-scene.webp`, JSON-LD `@graph` (`Organization`, `WebSite`, `WebPage`, `FAQPage`), correction des dimensions réelles d'images (`1200×896`, `900×672`, `798×1060`), `decoding="async"`, enrichissement naturel de `.hero-desc` et `.about-paragraph` (villes et gammes réelles), liens d'assets en racine `/assets/...`. |
| `public/assets/images/og-share.jpg` | Création d'une image de partage officielle `1200×630` JPEG (184 Ko) combinant les visuels réels des produits (miel, argan, huile d'olive, amlou) et le logo officiel `ELMEZYANY BIO`. |
| `public/sitemap.xml` | URL canonique `https://www.elmezyanybio.com/`, format XML valide, suppression de l'URL Vercel et du `<lastmod>` statique, exclusion de `/admin/` et des fragments. |
| `public/robots.txt` | Autorisation d'exploration des ressources publiques et déclaration `Sitemap: https://www.elmezyanybio.com/sitemap.xml`. `/admin/` reste non bloqué dans `robots.txt` afin que Googlebot puisse lire `noindex, nofollow`. |
| `vercel.json` | Ajout de la redirection permanente `elmezyanybio.com` → `https://www.elmezyanybio.com/:path*` (sans boucle sur `www`), en-têtes `X-Robots-Tag: noindex, nofollow, noarchive` sur `/admin` et `/admin/(.*)`, `Cache-Control` sur `/assets/(.*)` et en-têtes de sécurité (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`). |
| `script.js` | Ajout de `decoding="async"` sur les images produits/packs rendues dynamiquement, synchronisation du `canonicalBaseUrl` et du bloc JSON-LD `Organization` avec `store_settings`, et prise en charge non intrusive des paramètres `?category=` et `?product=` en lecture seule. |
| `public-supabase.js` | Mise à jour de `DEFAULT_STORE_SETTINGS.canonicalUrl` vers `https://www.elmezyanybio.com` et ajout du repli local si les variables Supabase ne sont pas définies dans l'environnement de preview. |
| `local-catalog-fallback.js` | Catalogue de repli local miroir exact de `TASK_02_SETUP.sql` (8 catégories, 23 produits, 3 packs, `store_settings` avec `https://www.elmezyanybio.com`). |
| `admin/supabase-adapter.js` & `admin/admin.js` | Conservation intégrale de Supabase Auth/DB/Storage/RLS en production, avec mode aperçu local automatique si les variables `VITE_SUPABASE_*` sont absentes. |
| `supabase/TASK_02_SETUP.sql` & `supabase/TASK_09_SEO_CANONICAL_UPDATE.sql` | Mise à jour du seed `canonical_url` et création du script idempotent `TASK_09_SEO_CANONICAL_UPDATE.sql` pour mettre à jour la ligne `id = 1` dans `public.store_settings` sur la base Supabase existante. |
| `metadata.json` | Alignement de la description avec la meta description officielle. |
| `vite.config.ts` | Configuration explicite `host: '0.0.0.0'`, `port: 3000`, `allowedHosts: true as const`. |

---

## 3. Stratégie de mots-clés (White Hat)

### Intégration naturelle réalisée sur la page

- **Marque :** `المزياني بيو`, `ELMEZYANY BIO`, `Elmezyany Bio` intégrés dans `<title>`, `og:site_name`, `Organization.name` / `alternateName`, en-tête, hero, à propos et pied de page.
- **Recherches en arabe (ciblées sur les produits réels du catalogue) :**
  - `منتجات طبيعية مغربية` (`<title>`, meta description, `<h1>`, hero, à propos)
  - `العسل الحر` / `العسل الحر المغربي` + variétés réelles (`عسل الزعتر`, `عسل الدغموس`, `عسل البرتقال`, `عسل الخروب`, `عسل الأعشاب`, `عسل الشوكيات`, `شمع العسل الطبيعي`)
  - `زيت الأركان الطبيعي`, `زيت الزيتون البلدي`, `أملو باللوز`, `تمر المجهول`, `الزعفران المغربي`
- **Recherches en français :**
  - Compatibilité linguistique `availableLanguage: ["ar", "fr"]` dans Schema.org `ContactPoint`, marque bilingue `ELMEZYANY BIO`, et recommandation éditoriale ci-dessous pour une éventuelle future version `/fr/` dédiée (non créée sans besoin pour éviter le contenu dupliqué ou le mélange de langues sur une page `ar-MA`).

*Aucune expression cachée, aucun bourrage de mots-clés, aucune allégation médicale et aucune certification BIO non vérifiée n'ont été ajoutés.*

---

## 4. Architecture du catalogue dynamique (Supabase) & Proposition technique SEO

### État actuel préservé
- **Source unique officielle :** Supabase (`categories`, `products`, `packs`, `pack_items`, `store_settings`) avec respect strict de `is_visible`, `is_available`, RLS et Storage.
- **Accessibilité Googlebot :** Googlebot exécute le JavaScript (Web Rendering Service) et lit le DOM rendu contenant les 23 fiches produits (`<h3>`, `<p>`, `<img alt="...">`) et les 3 packs. Les textes éditoriaux de base (Hero, Avantages, À propos, Vente en gros, FAQ, Formulaire) restent immédiatement disponibles dans le HTML initial avant même l'exécution de JS.
- **Deep-linking progressif ajouté :** `?category=<slug>` et `?product=<slug>` fonctionnent dès maintenant en JavaScript sans casser l'URL canonique ni dupliquer le contenu.

### Proposition technique (sans changement imposé) pour de véritables URL indexables `/produits/[slug]` et `/categories/[slug]`

Pour capter les recherches longue traîne par produit individuel (ex. `عسل الدغموس المزياني بيو` ou `أملو باللوز المغرب`) dans les résultats Google :
1. **Architecture recommandée (évolutive) :** Migration progressive vers un rendu serveur / ISR léger (ex. **Vercel Serverless Functions / Edge Middleware** ou **Next.js App Router**) connecté en lecture seule (Publishable Key) à Supabase.
2. **Routes propres indexables :**
   - `/categories/<slug>` (filtre uniquement `is_visible = true`)
   - `/produits/<slug>` (génère `<title>`, `<meta description>`, `canonical`, `BreadcrumbList` et `Product`/`Offer` JSON-LD uniquement si `price_mad IS NOT NULL`, en vérifiant `is_visible = true` côté Supabase à chaque requête ou via revalidation à la demande).
3. **Sitemap dynamique :** Endpoint `/api/sitemap.xml` interrogeant Supabase pour n'inclure que les produits et catégories `is_visible = true` (garantissant qu'un produit masqué ou supprimé disparaisse immédiatement de l'index).

---

## 5. SEO Local Maroc & Google Business Profile / Maps

- **Villes vérifiées utilisées :** `الجديدة / تارودانت، المغرب` (conformément à `store_settings.city` et au profil Facebook officiel), avec mention du service de livraison au Maroc (`areaServed: MA`).
- **NAP unifié (Name, Phone) :** `ELMEZYANY BIO | المزياني بيو` et `+212666634676` (`0666634676`) uniformisés entre l'en-tête, le pied de page, la barre mobile, les liens `tel:` / `wa.me/`, la politique de confidentialité et le JSON-LD `Organization`.
- **Recommandation Google Business Profile & Google Maps :**
  - Aucune adresse physique de rue (`streetAddress`) n'a été inventée dans `LocalBusiness`/`Store` JSON-LD (Google Search Console invalide ou pénalise les adresses fictives).
  - Si vous disposez d'une boutique physique accueillant le public à El Jadida ou Taroudant, créez/validez votre fiche **Google Business Profile** avec l'adresse exacte, la catégorie *« Magasin d'alimentation naturelle »* / *« Boutique de miel »*, le téléphone `0666634676`, les horaires (`07:30 – 00:00`) et le site `https://www.elmezyanybio.com/`. Une fois validée, ajoutez `streetAddress`, `addressLocality`, `postalCode` et `hasMap` (lien Google Maps) dans `store_settings` et dans le JSON-LD `Store`.

---

## 6. Performance & Core Web Vitals

Optimisations appliquées sans modifier le design :
- **LCP (objectif ≤ 2,5 s) :** `<link rel="preload" as="image" href="/assets/images/hero-scene.webp" fetchpriority="high" />` ajouté dans `<head>`, combiné avec `fetchpriority="high"` et `decoding="sync"` sur `hero-scene.webp` (116,3 Ko WebP).
- **CLS (objectif ≤ 0,1) :** Dimensions explicites corrigées au pixel exact sur toutes les images statiques (`1200×896`, `798×1060`, `900×672`) et `400×400` / `120×120` sur les cartes dynamiques.
- **INP (objectif ≤ 200 ms) :** `decoding="async"` + `loading="lazy"` sur les images hors écran et fiches produits/packs ; bundle JS/CSS unique minifié par Vite.
- **Cache HTTP (`vercel.json`) :** `Cache-Control: public, max-age=31536000, immutable` configuré pour `/assets/(.*)`.
- **Requêtes Supabase :** Conservation d'un unique chargement parallèle (`Promise.all` de 5 requêtes lecture seule) au démarrage, sans requêtes redondantes.

### Mesures Lighthouse
- **Statut dans cet environnement :** `lighthouse` et `chromium` ne sont pas installés dans le conteneur Linux de build (`which lighthouse chromium` vide), aucun score Lighthouse chiffré n'a donc été inventé.
- **À mesurer après déploiement sur Vercel :** Exécuter `npx lighthouse https://www.elmezyanybio.com/ --view` ou PageSpeed Insights mobile/desktop pour relever les scores réels avant/après mise en ligne.

---

## 7. Résultats des tests obligatoires exécutés

| Test / Contrôle | Résultat | Détails |
|---|---|---|
| `npm run build` (`compile_applet`) | **PASS** | Compilation Vite réussie (`dist/index.html`, `dist/admin/index.html`, `dist/assets/*`, `dist/sitemap.xml`, `dist/robots.txt`) |
| `npm run lint` (`lint_applet`) | **PASS** | `tsc --noEmit` terminé avec 0 erreur |
| Métadonnées `<head>` | **PASS** | `lang="ar-MA"`, `dir="rtl"`, `<title>`, `<meta name="description">`, `canonical`, `hreflang`, `og:*`, `twitter:*`, favicon et `og-share.jpg` (`1200×630`) vérifiés dans `dist/index.html` |
| Suppression des URL `.vercel.app` | **PASS** | 0 occurrence restante dans `dist/index.html`, `dist/sitemap.xml`, `dist/robots.txt`, `public-supabase.js`, `local-catalog-fallback.js` |
| Validation `sitemap.xml` | **PASS** | XML valide, URL canonique `https://www.elmezyanybio.com/`, sans `/admin/` ni `<lastmod>` fictif |
| Validation `robots.txt` | **PASS** | `Allow: /` + `Sitemap: https://www.elmezyanybio.com/sitemap.xml`, sans blocage de `/admin/` |
| Validation JSON-LD | **PASS** | Parsing JSON strict validé : `@graph` contenant `Organization`, `WebSite`, `WebPage`, `FAQPage` (8 questions réelles) |
| Liens internes & Ancres `#` | **PASS** | Toutes les ancres (`#hero`, `#products`, `#packs`, `#wholesale`, `#about`, `#faq`, `#order`, `#contact`) correspondent à des `id` existants |
| Vérification des images | **PASS** | 100 % des images statiques et des 23 images produits existent dans `dist/assets/images/` |
| Redirections & HTTPS (`elmezyanybio.com`) | **PASS (live + config)** | Live `http://elmezyanybio.com/` → 308 `https://elmezyanybio.com/` → 308 `https://www.elmezyanybio.com/` (200 OK, HSTS). Règle permanente ajoutée dans `vercel.json` sans boucle |
| `/admin/` `noindex, nofollow` | **PASS** | `<meta name="robots" content="noindex, nofollow" />` présent dans `dist/admin/index.html` + `X-Robots-Tag: noindex, nofollow, noarchive` configuré dans `vercel.json` |
| Breakpoints responsive CSS | **Vérifié** | Media queries présentes dans `style.css` couvrant `<=359px`, `<=479px`, `>=768px`, `>=960px` (adaptées aux largeurs 320, 375, 390, 449, 768, 1024, 1440 et 1920 px). *Rendu visuel pixel-par-pixel dans navigateur headless non disponible dans ce conteneur sans Chromium.* |
| Catalogue, Panier fixe, WhatsApp & Auth Admin | **PASS (code + build)** | Logique préservée à l'identique (`script.js`, `public-supabase.js`, `admin/admin.js`, `admin/supabase-adapter.js`) avec repli local fonctionnel si `.env.local` absent |

### Éventuels blocages / Actions restantes côté propriétaire
1. **Déploiement Vercel en attente de votre validation :** Le domaine en direct `https://www.elmezyanybio.com/` sert encore la version précédente tant que vous n'avez pas validé et déployé ces commits.
2. **Base Supabase en production :** Exécuter `supabase/TASK_09_SEO_CANONICAL_UPDATE.sql` dans **Supabase Dashboard → SQL Editor** afin de mettre à jour `store_settings.canonical_url` vers `https://www.elmezyanybio.com`.
3. **Audit Lighthouse réel :** À exécuter après mise en ligne via Google PageSpeed Insights (`https://pagespeed.web.dev/`).

---

## 8. Guide Google Search Console (Propriété Domain `elmezyanybio.com` + Spaceship DNS)

1. **Créer la propriété Domain :**
   - Ouvrir [Google Search Console](https://search.google.com/search-console) → **Ajouter une propriété** → choisir le type **Domaine** (colonne de gauche) et saisir `elmezyanybio.com`.
2. **Récupérer l'enregistrement TXT de vérification :**
   - Copier exactement la valeur `google-site-verification=...` affichée par Google (ne jamais utiliser un code fictif).
3. **Ajouter le TXT dans Spaceship Advanced DNS :**
   - Se connecter à Spaceship → **Domain List** → `elmezyanybio.com` → **Advanced DNS** → **Add New Record** :
     - **Type :** `TXT`
     - **Host :** `@`
     - **Value :** coller le jeton `google-site-verification=...` fourni par Google
     - **TTL :** `Automatic` ou `300`
   - Enregistrer et attendre 5 à 15 minutes la propagation DNS.
4. **Valider la propriété :**
   - Revenir dans Google Search Console et cliquer sur **Valider**.
5. **Soumettre le `sitemap.xml` :**
   - Menu **Sitemaps** → saisir `https://www.elmezyanybio.com/sitemap.xml` → **Envoyer**.
   - Vérifier que le statut passe à *« Opération réussie »* (après déploiement des modifications).
6. **Inspecter l'URL canonique :**
   - Barre **Inspection de l'URL** en haut → entrer `https://www.elmezyanybio.com/`.
7. **Tester l'URL en direct :**
   - Cliquer sur **Tester l'URL publiée** → vérifier que la page est indexable, que le HTML rendu affiche bien les produits et que la capture mobile est propre.
8. **Demander l'indexation :**
   - Cliquer sur **Demander l'indexation** pour `https://www.elmezyanybio.com/`.
   - Vérifier également `https://www.elmezyanybio.com/admin/` avec l'outil d'inspection pour confirmer que Google détecte la directive `noindex`.
9. **Suivre les performances :**
   - Consulter l'onglet **Performances** (clics, impressions, CTR, requêtes marocaines) et **Pages** (couverture d'indexation).

---

## 9. Plan de suivi SEO sur 30 jours

- **Jours 1 à 3 (Mise en ligne & Indexation) :**
  - Valider et déployer la branche sur Vercel.
  - Exécuter `supabase/TASK_09_SEO_CANONICAL_UPDATE.sql` dans Supabase.
  - Configurer Google Search Console (TXT Spaceship), soumettre `sitemap.xml` et demander l'indexation de `https://www.elmezyanybio.com/`.
  - Tester le partage WhatsApp / Facebook avec l'outil Sharing Debugger pour vérifier l'affichage de `og-share.jpg`.
- **Jours 4 à 7 (Qualité technique & Core Web Vitals) :**
  - Lancer PageSpeed Insights (Mobile & Desktop) sur `https://www.elmezyanybio.com/` et noter les scores LCP, INP, CLS et SEO réels.
  - Vérifier dans Search Console qu'aucune erreur `404`, boucle de redirection ou indexation de `/admin/` n'apparaît.
- **Jours 8 à 15 (SEO Local & Visibilité Maroc) :**
  - Créer/compléter Google Business Profile (si point de vente ou zone desservie éligible) avec lien vers `https://www.elmezyanybio.com/`.
  - Renseigner dans `/admin/` les prix confirmés (`price_mad`) sur les produits à tarif fixe afin d'augmenter la confiance client et préparer l'éligibilité `Product`/`Offer`.
- **Jours 16 à 30 (Croissance organique & Contenu) :**
  - Analyser les premières requêtes et impressions dans Google Search Console (requêtes arabe / français).
  - Évaluer la mise en place de la proposition technique d'URL dédiées `/produits/<slug>` et `/categories/<slug>` selon les produits les plus recherchés.
