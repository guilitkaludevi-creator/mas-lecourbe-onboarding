# MAS Accueil — Boîte à outils d'intégration & Suivi cadre

Application **Web & Mobile (PWA)** en style **Apple Liquid Glass translucide** pour l'intégration des nouveaux professionnels de la **MAS Centre Lecourbe (Pôle Adulte)** et le pilotage multi-intervenants par l'encadrement.

## Fonctionnalités

- **15 fiches de prise de poste** couvrant tous les métiers de la MAS (AS/AES/AMP, IDE, IDEC, Cadre de direction, Éducateur, Ergothérapeute, Psychomotricien, Psychologue, Médecin, ASS, Assistante de direction / Secrétariat médical, Gouvernante, ASR, ASL, Stagiaire/Alternant/Vacataire) avec checklists interactives (`Avant J1`, `Jour J`, `Semaine 1`, `Mois 1`).
- **Boîte à outils opérationnelle** :
  - Guides pas-à-pas logiciels (Windows, Outlook + partage calendrier 7 étapes, NetSoins/NetVie 9 modules, NEXT/VivaLit, Ageval, Hublo + seuils d'effectifs minimaux, Octime).
  - Plan interactif des locaux (Sous-sol, RDC, Unités 1–3, 4e étage) avec recherche par salle ou numéro.
  - Planning des réunions et transmissions.
  - Aiguillage « Qui contacter ? », annuaire fonctionnel Firestore, vie pratique et glossaire des sigles MAS.
- **Tableau de suivi d'arrivée multi-intervenants** (Cadre, RH, DSI, Logistique, Admin, Qualité) :
  - Génération automatique des tâches (`J-15` à `J+60`) selon le poste et le type de contrat.
  - Double vue : **Par nouvel arrivant** et **Par intervenant** (badges RH, PC/comptes DSI, tenues/casier Logistique, doublure Cadre, protocoles Qualité).
  - Synchronisation temps réel via **Cloud Firestore** (`europe-west9`, Paris) avec cache hors ligne mobile.
- **Design Mobile-Native & Liquid Glass** : thèmes clair (*Givre Céleste*) et sombre (*Obsidienne Polaire*), bottom dock flottant mobile, bottom sheets glissables, safe areas iOS/Android, inputs ≥ 16px, support `prefers-reduced-motion` et `prefers-reduced-transparency`.

## Confidentialité & Sécurité

- Aucun nom, email ou téléphone personnel d'employé réel ni donnée de résident n'est inclus dans le dépôt.
- Les règles Firestore (`firestore.rules`) protègent les PII (`users`), empêchent toute auto-escalade de rôle, limitent les intervenants aux tâches de leur propre service et exigent une authentification sur toutes les collections.

## Développement local

```bash
npm install
npm run dev
```

## Build & Déploiement

```bash
npm run build
npx firebase-tools deploy --only firestore,hosting --project mas-lecourbe-onboarding
```

## URLs

- **Firebase Hosting** : https://mas-lecourbe-onboarding.web.app
- **Console Firebase** : https://console.firebase.google.com/project/mas-lecourbe-onboarding/overview
