# Documentation Technique, SAV & Passation — MAS Accueil (Onboarding & Suivi Cadre)

**Version du document :** 1.0 — Refonte Apple Liquid Glass & Bento KPI  
**Date de mise à jour :** Décembre 2026  
**Référent / Auteur initial :** Guilit KALUSEVI — `guilitkaludevi@gmail.com` · [LinkedIn](https://www.linkedin.com/in/guilit-kalusevi/)

---

## 1. Fiche d'identité & périmètre utilisateurs

| Attribut | Valeur |
| --- | --- |
| **Nom de l'application** | MAS Accueil — Boîte à outils d'intégration & Suivi cadre |
| **Établissement cible** | MAS Centre Lecourbe — Pôle Adulte (Fondation Saint Jean de Dieu) |
| **Capacité Pôle Adulte couverte** | 77 places (46 hébergement + 2 urgence/répit + 11 + 14 + 4 places réparties sur les dispositifs) |
| **URL de production (Hosting)** | https://mas-lecourbe-onboarding.web.app |
| **URL secondaire Firebase** | https://mas-lecourbe-onboarding.firebaseapp.com |
| **Projet Firebase** | `mas-lecourbe-onboarding` (Sender ID `944623144294`, région Firestore `europe-west9` — Paris) |
| **Dépôt GitHub privé** | `https://github.com/guilitkaludevi-creator/mas-lecourbe-onboarding` (branche `main`) |
| **Dossier local source** | `C:\Users\g.kalusevi\Documents\MAS\mas-onboarding-app` |
| **Type d'application** | PWA Mobile-Native & Web (React 19 + TypeScript + Vite 8 + Firebase 13) |
| **Service Worker (cache)** | `public/sw.js` — `CACHE_NAME = "mas-accueil-static-v2"` |
| **Politique de confidentialité** | Aucune donnée réelle de résident ni PII de salarié incluse dans le dépôt source |
| **Contact passation & SAV** | Guilit KALUSEVI (`guilitkaludevi@gmail.com` · https://www.linkedin.com/in/guilit-kalusevi/) |

### Personas & périmètre fonctionnel

1. **Nouveaux arrivants** (`accessRole: "nouvel_arrivant"`) :
   - Usage prioritaire sur **smartphone** dès le matin de J1 (navigation 1 pouce via dock flottant, safe areas iOS/Android, inputs ≥ 16 px anti-zoom iOS).
   - Consultation des **15 fiches de prise de poste** (AS/AES/AMP, IDE, IDEC, Cadre de direction, Éducateur, Ergothérapeute, Psychomotricien, Psychologue, Médecin, ASS, Assistante de direction, Gouvernante, ASR, ASL, Stagiaire/Alternant/Vacataire).
   - Checklists personnelles (`Avant J1`, `Jour J`, `Semaine 1`, `Mois 1`) sauvegardées en local (`localStorage`) et synchronisées sur Firestore dès connexion.
   - Accès à la **boîte à outils** : guides logiciels pas-à-pas (Windows, Outlook, NetSoins/NetVie, NEXT, Ageval, Hublo + seuils d'effectifs, Octime), plans des locaux (sous-sol → 4e étage), réunions, « Qui contacter ? », annuaire fonctionnel, vie pratique et glossaire des sigles MAS.
2. **Intervenants transversaux** (`accessRole: "intervenant"`) — RH, DSI, Logistique, Admin, Qualité :
   - Vue **Par intervenant** sur le tableau de suivi multi-services (tâches filtrées par service et échéance `J-15` à `J+60`).
   - Droit de mise à jour strictement limité aux tâches de leur propre service (`intervenantDepartment`).
3. **Cadres recruteurs** (`accessRole: "cadre"`) :
   - Cockpit Bento KPI (`Arrivées actives`, `Avancement global`, `En retard`, `Bloquées`).
   - Création, édition et suppression des dossiers d'arrivée (`onboarding_cases`) avec génération automatique des tâches par métier et type de contrat (`CDI`, `CDD`, `Alternant`, `Stagiaire`, `Vacataire`).
   - Gestion de l'annuaire interne (`mas_contacts`).
4. **Administrateurs** (`accessRole: "admin"`) :
   - Tous les droits `cadre` + gestion des rôles d'accès des comptes utilisateurs (`users`), initialisation de l'annuaire et chargement éventuel de 3 dossiers d'exemple.

### Langage visuel & accessibilité

- **Apple Liquid Glass** (thème clair *Givre Céleste* et sombre *Obsidienne Polaire*), flou `blur(26px–36px) saturate(185%–195%)`, rebord spéculaire supérieur (`inset 0 1px 0`), coins continus `18–28px`, typographie SF Pro / système avec `tabular-nums` sur les KPI.
- **Bento KPI** aux surfaces translucides subtilement teintées (bleu, turquoise, indigo, ambre, vert, rouge).
- **Motion fluide & respectueuse** : courbes `--ease-apple: cubic-bezier(0.22, 1, 0.36, 1)` et `--ease-sheet: cubic-bezier(0.32, 0.72, 0, 1)`, `<MotionConfig reducedMotion="user">`, transitions d'onglets `440ms` (`opacity`, `y`, `scale`, `blur`), retour tactile `:active { transform: scale(0.97) }`, `:hover` strictement conditionné à `@media (hover: hover) and (pointer: fine)`, prise en charge `prefers-reduced-motion`, `prefers-reduced-transparency` et `prefers-contrast: more`.

---

## 2. Architecture technique & arborescence

### Stack logicielle (`package.json`)

- **UI & Build** : `react` `^19.3.1`, `react-dom` `^19.3.1`, `vite` `^8.4.5`, `@vitejs/plugin-react` `^6.3.1`, `typescript` `~7.1.2`
- **Design & Animations** : `lucide-react` `^1.96.0`, `motion` `^15.0.3`
- **Backend Serverless** : `firebase` `^13.5.1` (Authentication + Cloud Firestore avec cache persistant multi-onglets `persistentLocalCache` + `persistentMultipleTabManager`)
- **Qualité** : `oxlint` `^1.98.0` (`npm run lint`)
- **Déploiement** : Firebase Hosting (`dist/`), réécriture SPA `** -> /index.html` (`firebase.json`)

### Arborescence du dépôt

```text
mas-onboarding-app/
├── .firebaserc                      # Projet Firebase par défaut : mas-lecourbe-onboarding
├── firebase.json                    # Config Hosting (dist/), Firestore rules/indexes, Auth providers
├── firestore.rules                  # Règles de sécurité RBAC Firestore (NE PAS écraser sans revue)
├── firestore.indexes.json           # Index composites (onboarding_cases, tasks collection group)
├── index.html                       # Point d'entrée HTML, metas viewport-fit=cover & dual theme-color
├── package.json                     # Dépendances et scripts (dev, build, lint, preview)
├── tsconfig*.json / vite.config.ts  # Configuration TypeScript et Vite
├── public/
│   ├── manifest.webmanifest         # Manifest PWA (standalone, portrait-primary, fr)
│   ├── sw.js                        # Service Worker (mas-accueil-static-v2, network-first HTML)
│   ├── icon.svg / favicon.svg       # Icônes vectorielles
│   └── icons.svg
└── src/
    ├── main.tsx                     # Montage React + enregistrement sw.js en production
    ├── App.tsx                      # Orchestration auth, abonnements Firestore, mode démo/live, MotionConfig
    ├── firebase/
    │   └── config.ts                # Initialisation Firebase + cache hors-ligne persistant multi-onglets
    ├── services/
    │   ├── authService.ts           # Auth Google / Email-Password + création profil users/{uid}
    │   └── firestoreService.ts      # CRUD temps réel (onSnapshot), writeBatch, compteurs de tâches, seed
    ├── types/
    │   └── models.ts                # Types TypeScript stricts alignés sur firestore.rules
    ├── data/
    │   ├── roles.ts                 # 15 fiches métiers complètes + familles + checklists
    │   ├── masKnowledge.ts          # Logiciels, seuils Hublo, plans RDC->4e, réunions, contacts, glossaire
    │   └── onboardingTemplates.ts   # Blueprints de tâches J-15..J+60 & données de démonstration
    ├── styles/
    │   ├── tokens.css               # Design tokens Liquid Glass, Bento KPI, courbes Apple, clair/sombre
    │   ├── mobile-native.css        # Socle mobile-native (100dvh, overscroll, inputs 16px, a11y media)
    │   └── app.css                  # Layout shell, dock flottant, sidebar, Bento cards, sheets, Spotlight
    ├── components/
    │   ├── AppShell.tsx             # Coque responsive (sidebar desktop + topbar + bottom dock mobile)
    │   ├── GlassSheet.tsx           # Bottom sheet mobile glissable / modale centrée Liquid Glass desktop
    │   ├── GlobalSearchSheet.tsx    # Recherche globale Spotlight (Ctrl+K / Cmd+K)
    │   ├── RoleDetailSheet.tsx      # Fiche métier + checklist interactive persistante
    │   ├── NewArrivalSheet.tsx      # Formulaire de création d'arrivée + prévisualisation des tâches
    │   ├── CaseDetailSheet.tsx      # Détail d'un dossier, gestion des statuts/notes/tâches personnalisées
    │   ├── ProgressRing.tsx         # Anneau SVG de progression
    │   └── RoleIcon.tsx             # Mapping d'icônes Lucide par métier
    └── pages/
        ├── HomePage.tsx             # Accueil, hero, anneau personnel, Bento KPI, accès rapides, structure
        ├── RolesPage.tsx            # Catalogue filtrable des 15 fiches métiers
        ├── ToolkitPage.tsx          # Logiciels, plans d'étage, réunions, contacts & glossaire
        ├── TrackerPage.tsx          # Cockpit de suivi d'arrivée (Par arrivant / Par intervenant)
        └── AccountPage.tsx          # Connexion/Inscription, rôle par défaut, console Admin & guide PWA
```

### Flux mode aperçu local vs mode temps réel Firestore

- **Utilisateur déconnecté** : l'application reste 100 % consultable et testable. Les dossiers affichés proviennent de `buildDemoData()` (en mémoire locale) et les coches de checklist sont enregistrées dans `localStorage` (`mas-accueil-checks-v1`, `mas-accueil-role-v1`, `mas-accueil-theme-v1`).
- **Utilisateur connecté (`nouvel_arrivant`)** : profil et progression personnelle synchronisés (`users/{uid}`, `user_progress/{uid}`), annuaire fonctionnel `mas_contacts` accessible en lecture. Les dossiers `onboarding_cases` restent en aperçu local car `isStaff()` est requis par `firestore.rules`.
- **Utilisateur connecté (`intervenant`, `cadre`, `admin`)** : bascule automatique en mode temps réel (`useLiveTracker = true`) avec abonnements `onSnapshot` sur `onboarding_cases` et chaque sous-collection `tasks`.

---

## 3. Modèle de données Firestore/Auth & matrice RBAC réelle (`firestore.rules`)

### Authentification (Firebase Auth)

Providers configurés dans `firebase.json` :
- **Email / Mot de passe** (`emailPassword: true`)
- **Google Sign-In** (`oAuthBrandDisplayName: "MAS Accueil Lecourbe"`)
- Domaines/URIs autorisés : `https://mas-lecourbe-onboarding.firebaseapp.com/__/auth/handler`, `https://mas-lecourbe-onboarding.web.app/__/auth/handler`, `http://localhost:5173`.
- **Bootstrap Admin** (`isBootstrapAdmin()` dans `firestore.rules` & `BOOTSTRAP_ADMIN_EMAIL` dans `src/services/authService.ts`) : email vérifié égal à `guilit.kaludevi@gmail.com` (à mettre à jour/retirer lors de la passation — voir section 7).

### Collections & schémas validés côté serveur

| Collection / Chemin | Clé doc | Champs principaux & contraintes `firestore.rules` |
| --- | --- | --- |
| `users/{userId}` | Auth UID | `uid` (immuable, `== userId`), `displayName` (1..80), `email` (immuable, format email ≤ 254), `photoURL` (opt, http(s) ≤ 500), `accessRole` enum `['nouvel_arrivant','intervenant','cadre','admin']`, `intervenantDepartment` enum `['','RH','DSI','CADRE','LOGISTIQUE','ADMIN','QUALITE']`, `jobRoleId` (1..64), `createdAt` (immuable, `== request.time`), `updatedAt` (`== request.time`). **Contient des PII.** |
| `user_progress/{userId}` | Auth UID | `uid` (immuable, `== userId`), `jobRoleId` (1..64), `checkedItems` (list ≤ 200, 1er élément string ≤ 100), `notes` (opt ≤ 1000), `updatedAt` (`== request.time`). |
| `onboarding_cases/{caseId}` | Auto ID | `fullName` (1..100), `jobRoleId` (1..64), `jobRoleTitle` (1..120), `unit` enum (7 unités MAS/AJ/MDRA/ATA/Transversal), `contractType` enum `['CDI','CDD','Alternant','Stagiaire','Vacataire']`, `startDate` (`YYYY-MM-DD`), `tutorName` (0..100), `managerName` (0..100), `managerUid` (`== auth.uid` à la création), `status` enum `['planned','active','completed','archived']`, `notes` (0..1000), `totalTasks`, `doneTasks`, `blockedTasks` (int 0..500, `done + blocked <= total`), `createdByUid` (immuable), `createdAt` (immuable), `updatedAt`. |
| `onboarding_cases/{caseId}/tasks/{taskId}` | Auto ID | `caseId` (immuable, `== caseId`), `title` (1..160), `description` (0..600), `stakeholder` enum `['RH','DSI','CADRE','LOGISTIQUE','ADMIN','QUALITE']`, `milestone` enum `['J-15','J-7','J-1','J0','J+7','J+30','J+60']`, `dueDate` (`YYYY-MM-DD`), `status` enum `['todo','in_progress','blocked','done']`, `priority` enum `['normale','haute']`, `note` (0..600), `sortOrder` (0..1000), `updatedByUid` (`== auth.uid`), `updatedAt`, `completedByUid` (opt), `completedAt` (opt). |
| `mas_contacts/{contactId}` | Auto ID | `roleTitle` (1..120), `department` enum `['Direction','Soins','RH & Admin','Logistique','Urgence / Astreinte','Support SI']`, `phone` (0..40), `email` (0..120, texte libre ex. `"À renseigner"` autorisé), `availability` (0..80), `location` (0..100), `sortOrder` (0..1000), `updatedAt`. |

### Index composites (`firestore.indexes.json`)

1. `onboarding_cases` (scope `COLLECTION`) : `status ASC`, `startDate ASC`
2. `tasks` (scope `COLLECTION_GROUP`) : `stakeholder ASC`, `dueDate ASC`

### Matrice RBAC réelle (extraite de `firestore.rules`)

| Collection | Non auth. | `nouvel_arrivant` | `intervenant` (avec `intervenantDepartment`) | `cadre` | `admin` / Bootstrap Admin |
| --- | :---: | :---: | :---: | :---: | :---: |
| `users/{uid}` — **read** | ❌ | Propriétaire uniquement | Propriétaire uniquement | Propriétaire uniquement | Tous |
| `users/{uid}` — **create** | ❌ | Son doc uniquement (`accessRole='nouvel_arrivant'`, `dept=''`) | Son doc uniquement (même restriction) | Son doc uniquement (même restriction) | Bootstrap peut créer en `admin` |
| `users/{uid}` — **update** | ❌ | Son doc (`jobRoleId`, `displayName`, `photoURL`, `updatedAt` seul.) | Idem propriétaire | Idem propriétaire | Tous (`accessRole`, `intervenantDepartment`, `updatedAt` seul.) |
| `users/{uid}` — **delete** | ❌ | ❌ | ❌ | ❌ | ✅ |
| `user_progress/{uid}` — **R/W/D** | ❌ | Propriétaire uniquement | Propriétaire uniquement | Propriétaire uniquement | Propriétaire uniquement |
| `onboarding_cases/{id}` — **read** | ❌ | ❌ | ✅ (`isStaff`) | ✅ | ✅ |
| `onboarding_cases/{id}` — **create** | ❌ | ❌ | ❌ | ✅ | ✅ |
| `onboarding_cases/{id}` — **update** | ❌ | ❌ | Uniquement compteurs `totalTasks`, `doneTasks`, `blockedTasks`, `updatedAt` | ✅ (sauf `createdByUid`, `createdAt`) | ✅ (sauf `createdByUid`, `createdAt`) |
| `onboarding_cases/{id}` — **delete** | ❌ | ❌ | ❌ | ✅ | ✅ |
| `.../tasks/{tid}` — **read** | ❌ | ❌ | ✅ si dossier parent existe | ✅ si dossier parent existe | ✅ si dossier parent existe |
| `.../tasks/{tid}` — **create** | ❌ | ❌ | ❌ | ✅ (`existsAfter` parent pour `writeBatch`) | ✅ |
| `.../tasks/{tid}` — **update** | ❌ | ❌ | Uniquement si `resource.data.stakeholder == user.intervenantDepartment` et champs `status`, `note`, `updatedByUid`, `updatedAt`, `completedByUid`, `completedAt` | ✅ (sauf `caseId`) | ✅ (sauf `caseId`) |
| `.../tasks/{tid}` — **delete** | ❌ | ❌ | ❌ | ✅ | ✅ |
| `mas_contacts/{id}` — **read** | ❌ | ✅ | ✅ | ✅ | ✅ |
| `mas_contacts/{id}` — **C/U/D** | ❌ | ❌ | ❌ | ✅ | ✅ |
| Tout autre chemin | ❌ | ❌ | ❌ | ❌ | ❌ (`allow read, write: if false;`) |

> **Note architecture prototype :** les compteurs `totalTasks`, `doneTasks` et `blockedTasks` sont recalculés côté client après chaque écriture de tâche (`recalculateCaseCounters`). À grande échelle (> 50 arrivées simultanées), il est recommandé de déplacer ce calcul vers une Cloud Function trigger Firestore.

---

## 4. Installation, build & déploiement pas-à-pas

### Prérequis poste administrateur

- Node.js `>= 20` (vérifier avec `node -v`) et `npm`
- Git et accès au dépôt privé GitHub
- Compte Google autorisé sur le projet Firebase `mas-lecourbe-onboarding`
- `firebase-tools` utilisable via `npx firebase-tools`

### Installation & test local

```powershell
Set-Location 'C:\Users\g.kalusevi\Documents\MAS\mas-onboarding-app'
npm install
npm run dev
```

Application accessible sur `http://localhost:5173`.

### Vérification qualité & build de production

```powershell
npm run lint
npm run build
```

Le build exécute `tsc -b && vite build` et génère le dossier `dist/`.  
Pour prévisualiser localement le bundle de production :

```powershell
npm run preview
```

### Déploiement **Hosting uniquement** (règle de sécurité standard)

```powershell
npx firebase-tools login
npx firebase-tools deploy --only hosting --project mas-lecourbe-onboarding
```

> ⚠️ **Règle d'exploitation critique :** ne lancez **jamais** `firebase deploy` nu ni `firebase deploy --only firestore` lors d'une mise à jour d'interface. Les règles `firestore.rules` sont verrouillées et auditées ; toute modification de règles doit faire l'objet d'une revue dédiée, d'un test en émulateur Firestore, puis d'un déploiement volontaire et séparé.

### Gestion du cache PWA (Service Worker)

À chaque évolution statique importante (HTML/CSS/manifest/icônes), incrémentez `CACHE_NAME` dans `public/sw.js` (ex. `mas-accueil-static-v2` → `mas-accueil-static-v3`) avant `npm run build` afin que les navigateurs mobiles purgent proprement l'ancien cache à la phase `activate`.

### Sauvegarde Git

```powershell
git status
git add index.html public/sw.js src/ DOC_TECHNIQUE_SAV_PASSATION.md
git commit -m "chore: description claire de la mise a jour"
git push origin main
```

Ne commitez jamais `dist/`, `node_modules/` ni de fichier `.env*` ou clé privée.

---

## 5. Maintenance préventive MCO & sauvegardes

### Calendrier MCO recommandé

| Fréquence | Action | Responsable |
| --- | --- | --- |
| **Mensuelle** | Vérifier la disponibilité de https://mas-lecourbe-onboarding.web.app et l'état des quotas dans la console Firebase (`Usage & Billing`). | Admin SI |
| **Mensuelle** | Vérifier les comptes `users` actifs (désactiver/rétrograder en `nouvel_arrivant` tout salarié parti). | Admin / RH |
| **Trimestrielle** | Mettre à jour l'annuaire interne `mas_contacts` et vérifier les guides logiciels (`src/data/masKnowledge.ts`) et seuils d'effectifs Hublo. | Cadre / Assistante de direction |
| **Trimestrielle** | Mettre à jour les dépendances mineures/sécurité (`npm audit`, `npm outdated`, `npm run lint`, `npm run build`). | Référent technique |
| **Semestrielle** | Archiver les dossiers d'arrivée terminés depuis plus de 6 mois (statut `archived`) pour limiter la charge de requêtes `onSnapshot`. | Cadre |
| **Annuelle** | Vérifier la liste des `Authorized domains` dans Firebase Auth et les `IAM Owner/Editor` sur le projet GCP/Firebase. | DSI / Direction |

### Procédure de sauvegarde & restauration Firestore

Cloud Firestore (`europe-west9`) ne fait pas d'export automatique sur le plan gratuit Spark. Deux méthodes sont possibles :

1. **Export managé (plan Blaze recommandé)** :
   ```powershell
   gcloud config set project mas-lecourbe-onboarding
   gcloud firestore export gs://<BUCKET-SAUVEGARDE>/mas-onboarding-YYYY-MM-DD
   ```
   Restauration :
   ```powershell
   gcloud firestore import gs://<BUCKET-SAUVEGARDE>/mas-onboarding-YYYY-MM-DD
   ```
2. **Export manuel JSON (plan Spark / ponctuel)** : via un script Node utilisant `firebase-admin` exécuté hors navigateur avec un compte de service temporaire (à révoquer/supprimer immédiatement après usage) ou depuis la console GCP → Firestore → Export.
3. **Sauvegarde code source** : dépôt GitHub privé + tags Git sur chaque version majeure (`git tag -a v1.1 -m "..." ; git push origin --tags`).

---

## 6. Guide dépannage SAV (Top 8 incidents N1/N2)

| # | Symptôme observé | Niveau | Cause probable | Résolution pas-à-pas |
| --- | --- | :---: | --- | --- |
| **1** | **Écran blanc ou ancienne version affichée après un déploiement** | N1 | Ancien Service Worker `sw.js` en cache sur le mobile/navigateur. | Vérifier que `CACHE_NAME` a bien été incrémenté dans `public/sw.js` avant build/deploy. Côté utilisateur : vider les données du site (Chrome → Paramètres du site → Effacer et réinitialiser / Safari → Réglages → Effacer données site) puis recharger. |
| **2** | **Bouton « Nouvelle arrivée » désactivé / bandeau « lecture / intervenant »** | N1 | L'utilisateur est connecté avec `accessRole = "nouvel_arrivant"` ou `"intervenant"`. | Demander à un `admin` d'ouvrir l'onglet **Compte → Gestion des droits d'accès**, puis passer le compte en `cadre` (ou `intervenant` avec son service). L'utilisateur recharge la page. |
| **3** | **Erreur « Droits insuffisants pour lire les dossiers » (`permission-denied`)** | N1/N2 | Compte authentifié mais document `users/{uid}` absent ou rôle non `isStaff()`, ou session expirée. | Se déconnecter puis reconnecter pour déclencher `ensureUserProfile()`. Vérifier dans Firestore → `users/{uid}` que `accessRole` ∈ `['intervenant','cadre','admin']` et que le `uid` du document correspond à Auth UID. |
| **4** | **Un intervenant ne peut pas cliquer sur les statuts d'une tâche** | N1 | `task.stakeholder` ≠ `user.intervenantDepartment` (ex. tâche `DSI` vue par un compte `RH`). | Comportement voulu par `firestore.rules`. Vérifier le service affecté au compte dans **Compte → Gestion des droits d'accès** ou demander au `cadre` d'ajuster la tâche. |
| **5** | **Erreur de connexion Google (`auth/popup-closed-by-user` ou `auth/unauthorized-domain`)** | N2 | Bloqueur de pop-up navigateur, ou domaine Hosting / localhost non listé dans Firebase Auth. | Tester en navigation standard sans bloqueur, ou utiliser la connexion Email/Mot de passe. Vérifier **Firebase Console → Authentication → Settings → Authorized domains** (`mas-lecourbe-onboarding.web.app`, `mas-lecourbe-onboarding.firebaseapp.com`). |
| **6** | **Les compteurs `doneTasks` / `blockedTasks` d'un dossier semblent décalés** | N2 | Coupure réseau mobile intervenue entre l'update de la tâche et `recalculateCaseCounters()`. | Mettre à jour une tâche du dossier une fois reconnecté (déclenche le recalcul automatique), ou corriger manuellement les 3 entiers dans la console Firestore en respectant `doneTasks + blockedTasks <= totalTasks`. |
| **7** | **Les dossiers créés disparaissent après rechargement** | N1 | L'utilisateur était en **mode aperçu local** (pastille orange *Aperçu* en haut à droite). | Se connecter dans l'onglet **Compte** pour passer sur la pastille verte *En direct* (synchronisation Firestore). Les tests démo sont volontairement non persistants entre sessions. |
| **8** | **Erreur `failed-precondition` ou lenteur réseau Firestore sur mobile** | N2 | Index composite manquant ou cache IndexedDB local corrompu après bascule multi-onglets. | Vérifier dans **Firebase Console → Firestore → Indexes** que les 2 index de `firestore.indexes.json` sont `Enabled`. Si persistant sur un seul appareil, fermer tous les onglets de l'app et effacer les données du site pour reconstruire le cache `persistentLocalCache`. |

### Contacts d'escalade

- **Support N1 (droits & contenu métier MAS)** : Cadre de direction / Assistante de direction / Admin désigné de la MAS Centre Lecourbe.
- **Support N2 (Firebase, GitHub, déploiement, incident technique)** : Guilit KALUSEVI — `guilitkaludevi@gmail.com` · https://www.linkedin.com/in/guilit-kalusevi/ (puis DSI Fondation SJD / repreneur désigné après passation).

---

## 7. Checklist de passation post-départ

À exécuter **avant ou le jour du départ** avec la Direction / DSI et le repreneur technique :

- [ ] **Transfert propriété Firebase / GCP (Owner)** :
  - Ouvrir la [Console Firebase](https://console.firebase.google.com/project/mas-lecourbe-onboarding/settings/iam) → Paramètres → Utilisateurs et autorisations.
  - Inviter le compte institutionnel du repreneur (ou DSI) en rôle **Propriétaire (Owner)**.
  - Valider l'acceptation et un test de déploiement Hosting depuis le poste du repreneur.
- [ ] **Transfert du dépôt GitHub privé** :
  - Transférer la propriété ou ajouter le compte GitHub institutionnel en **Admin** sur `guilitkaludevi-creator/mas-lecourbe-onboarding`.
  - Vérifier que le repreneur peut exécuter `git clone`, `npm install`, `npm run build` et `git push origin main`.
- [ ] **Rotation du rôle Admin & du bootstrap admin** :
  - Promouvoir le compte Firebase du repreneur en `accessRole: "admin"` depuis **Compte → Gestion des droits d'accès**.
  - Planifier une revue sécurisée pour remplacer ou supprimer l'email codé en dur `guilit.kaludevi@gmail.com` dans `firestore.rules` (`isBootstrapAdmin()`) et `src/services/authService.ts` (`BOOTSTRAP_ADMIN_EMAIL`), puis déployer uniquement après test validé en émulateur.
  - Rétrograder / révoquer les anciens accès personnels devenus inutiles (Firebase IAM, Auth, GitHub).
- [ ] **Vérification des configurations externes** :
  - Vérifier le `supportEmail` OAuth Google Sign-In (`firebase.json` et Console GCP → Écran de consentement OAuth).
  - Vérifier la facturation / alertes budget GCP si le projet passe sur le plan Blaze.
- [ ] **Formation du repreneur & des référents (session 45–60 min)** :
  - Démonstration complète côté nouvel arrivant (mobile), côté intervenant (filtre par service) et côté cadre (création dossier, gestion des blocages, annuaire).
  - Démonstration d'une mise à jour mineure (ex. texte d'une fiche métier dans `src/data/roles.ts`) → `npm run build` → bump `sw.js` → `firebase deploy --only hosting`.
- [ ] **Validation des livrables documentaires** :
  - Confirmer la présence de `DOC_TECHNIQUE_SAV_PASSATION.md` à la racine du dépôt **et** de la copie centrale `01_DOC_SAV_PASSATION_MAS_Onboarding.md` dans `Documentation_Technique_SAV_Passation\`.
  - Signer le procès-verbal de remise des accès.

---

*Document généré et vérifié par rapport au code source réel du dépôt `mas-onboarding-app` (et à `firestore.rules` en lecture seule).*
