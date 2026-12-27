# Conformité RGPD, HDS v2 & Qualification HAS (LAP/LAD) — `mas-lecourbe-onboarding`

> Document généré le **27 décembre 2026** pour le dépôt **`guilitkaludevi-creator/mas-lecourbe-onboarding`** (MAS Accueil Lecourbe — Boîte à outils d'intégration RH).

---

## Synthèse rapide

| Volet | Statut |
|---|---|
| **HDS v2 (post-16 mai 2026)** | **NON soumis à HDS v2** (aucune donnée de santé de patient/résident traitée ; outil strictement RH/onboarding). *Si un jour un dossier médical/santé au travail était stocké, HDS v2 deviendrait obligatoire.* |
| **Qualification HAS (LAP / LAD / DM)** | **NI LAP, NI LAD, NI DM** — Simple onglet documentaire BDPM en lecture seule (sans altération). |
| **DPIA / AIPD (Art. 35 RGPD)** | **AIPD non obligatoire à ce stade** (analyse de nécessité effectuée : pas de données de santé Art. 9, pas de surveillance systématique ni scoring RH automatisé). |
| **DPO (Art. 37 RGPD)** | **Recommandé / couvert par le DPO de l'établissement** (Art. 37 RGPD). |
| **Hébergement recommandé** | **GitHub Pages (gratuit)** + Firebase (Spark) parfaitement adaptés tant qu'aucune DSCP n'est saisie. |

---

## 1. Fiche Registre des activités de traitement (Art. 30 RGPD)

- **Responsable de traitement** : Direction de l'établissement / Éditeur du projet *(à compléter : raison sociale, adresse, contact)*
- **Finalité** : Accompagnement de l'intégration des nouveaux professionnels (fiches métiers, livret d'accueil, plan 3D, suivi de tâches RH/DSI/Cadres, annuaire fonctionnel et consultation documentaire BDPM).
- **Base légale** : Art. 6.1.b / 6.1.f (exécution du contrat de travail et intérêt légitime d'organisation de l'intégration RH).
- **Personnes concernées** : Nouveaux arrivants, tuteurs, cadres, intervenants RH/DSI/Qualité/Logistique.
- **Catégories de données** : Nom, prénom, e-mail professionnel, rôle d'accès, unité, type de contrat, date d'entrée, progression checklists, documents non-patients.
- **Destinataires & sous-traitants** : Firebase (`mas-lecourbe-onboarding`, Auth Google/Email + Firestore Rules strictes) + GitHub Pages (front statique).
- **Transferts hors UE/EEE** : Aucun transfert autorisé pour des données de santé en production réelle (stockage exclusif UE/EEE sous contrat HDS v2).
- **Durée de conservation** : Dossiers d'intégration terminés : archivage 1 à 2 ans max puis suppression ; comptes utilisateurs : durée du contrat + 3 mois.
- **Mesures de sécurité techniques** : HTTPS/TLS, `Content-Security-Policy`, `HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, validation stricte des schémas, `default deny`, journalisation structurée et résilience réseau.

---

### 2. Analyse formelle de nécessité d'AIPD (Art. 35 RGPD)

- **Critères CNIL vérifiés** :
  - Données sensibles de santé (Art. 9) : **Non**
  - Évaluation / scoring / notation automatisée : **Non**
  - Surveillance systématique à grande échelle : **Non**
  - Croisement de bases de données à risque élevé : **Non**
- **Conclusion** : **AIPD non obligatoire** en l'état (à réévaluer immédiatement si des données médicales ou un scoring RH étaient ajoutés).

---

## 3. Délégué à la Protection des Données — DPO (Art. 37 RGPD)

- **Statut** : **Recommandé / couvert par le DPO de l'établissement** (Art. 37 RGPD).
- **Contact DPO à renseigner avant mise en prod** : `dpo@<votre-etablissement>.fr`
- **Procédure officielle** : désignation en ligne sur [declarations.cnil.fr](https://www.cnil.fr/fr/designer-un-dpo) (pour les ESMS, un DPO mutualisé de fondation/groupe ou externe est accepté).

---

## 4. Hébergement certifié HDS v2 (fin des certificats v1 le 16 mai 2026)

> **Rappel ANS (`esante.gouv.fr`)** : Depuis le **16 mai 2026**, les certificats **HDS v1 ne sont plus valides**. Tout hébergeur traitant des données de santé à caractère personnel (DSCP) doit détenir un certificat **HDS v2.0 / v2.1** basé sur **ISO/IEC 27001:2022** et conforme au **décret SREN** (stockage exclusif UE/EEE).

**Point clé de transparence (coût)** :
- Aucun hébergeur certifié HDS v2 ne propose de **contrat HDS v2 gratuit** (GitHub Pages et Firebase Spark ne sont **pas** couverts par un contrat HDS v2).
- **Tant que le dépôt ne contient aucune vraie DSCP** (démos/données anonymisées), **GitHub Pages (100 % gratuit)** est parfaitement légal et reste modifiable à tout moment par `git push`.

| Hébergeur | Version cible | Activités couvertes | Déploiement depuis GitHub | Remarques |
|---|---|---|---|---|
| **Clever Cloud** *(FR)* | HDS v2 | **1 à 6** (PaaS complet) | **`git push` direct** | Le plus simple pour modifier et redéployer en continu |
| **Scaleway** *(FR/UE)* | HDS v2 | **1 à 4** (IaaS / conteneurs) | CI/CD Docker / Registry | Très économique en infra européenne |
| **OVHcloud** *(FR)* | HDS v2 | **1 à 6** | CI/CD Docker / Kubernetes | Offre souveraine SecNumCloud disponible |
| **3DS Outscale** *(FR)* | HDS v2 + SecNumCloud | **1 à 6** | CI/CD Docker | Référence marchés publics & hôpitaux |

**Vérification obligatoire avant contractualisation** : contrôler le certificat actif (numéro, validité, version v2.0/v2.1 et activités 1 à 6) sur le [registre officiel ANS — esante.gouv.fr](https://esante.gouv.fr/services/certification-des-hebergeurs-de-donnees-de-sante).

---

## 5. Qualification HAS — LAP / LAD / Dispositif Médical

- **Verdict** : **NI LAP, NI LAD, NI DM** — Simple onglet documentaire BDPM en lecture seule (sans altération).
- **Garde-fous d'évolution** : Ne jamais déposer de données médicales de résidents ni de documents RH sensibles (bulletins de paie, médecine du travail) dans l'onglet Documents.

---

## 6. Exercice des droits RGPD (Art. 13–22)

Les personnes concernées peuvent exercer leurs droits d'accès, de rectification, d'effacement, de limitation et d'opposition auprès du responsable de traitement / DPO de l'établissement, et introduire une réclamation auprès de la **CNIL** ([cnil.fr](https://www.cnil.fr)).
