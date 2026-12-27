import type { DocCategory, MasDocument } from "../types/models";

export const DOC_CATEGORIES: DocCategory[] = [
  "Livret d'accueil",
  "Fiches méthodes",
  "Protocoles",
  "RH & Vie pratique",
  "Qualité & Ageval",
  "Formation",
];

export const DEFAULT_DOCUMENTS: Omit<MasDocument, "id" | "createdByUid" | "createdAt" | "updatedAt">[] = [
  {
    title: "Livret d'accueil MAS Centre Lecourbe (Synthèse)",
    category: "Livret d'accueil",
    kind: "note",
    summary: "L'essentiel pour vos premiers pas au sein du Pôle Adulte (77 places, horaires, sécurité et repères).",
    targetRoleIds: [],
    pinned: true,
    externalUrl: "",
    bodyText: `BIENVENUE AU PÔLE ADULTE — CENTRE LECOURBE

1. Notre organisation (77 places)
• Pôle Hébergement : MAS Hébergement permanent (46 pl., Unités 1 à 3) et Accueil temporaire (2 pl.).
• Pôle Répit-Transition : Accueil de Jour (11 pl., RDC), Maison des Répits Adulte (14 pl.) et Appartements de Transition Autonomie (4 pl., RDC).

2. Réflexes dès la prise de poste
• S'inscrire sur le registre de présence à l'arrivée ET au départ (1er étage pendant les transmissions, sinon RDC).
• Participer aux transmissions (7h00–7h15 et 21h15–21h30 au 1er étage).
• Consulter la fiche de présentation, les besoins et le mode de communication de chaque résident (bannette à l'entrée de la chambre).

3. Absence ou retard
• Entre 18h30 et 9h00 : contacter l'astreinte MAS.
• Entre 9h00 et 18h30 : contacter la cheffe de service (+ agence si intérimaire).

4. Salle de pause & vestiaires
• Salle de pause équipe : 4e étage (salle 403).
• Professionnels fixes : vestiaires & casiers attitrés au sous-sol, tenues fournies.
• Vacataires : casiers gris sur chaque étage, tenue personnelle et repas non fourni.`,
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Direction MAS",
  },
  {
    title: "Fiche méthode — Connexion Windows, Outlook & NetSoins",
    category: "Fiches méthodes",
    kind: "note",
    summary: "Formats d'identifiants et premières étapes de connexion sur les ordinateurs portables.",
    targetRoleIds: [],
    pinned: true,
    externalUrl: "",
    bodyText: `CONNEXION À VOS OUTILS INFORMATIQUES

1. Session Windows
• Appuyer sur une touche du clavier.
• Identifiant : initiale du prénom + point + nom (ex : p.nom).
• Saisir son mot de passe puis Entrée.
• Réflexe confidentialité : verrouiller avec Win + L dès que vous quittez le poste.

2. Messagerie Outlook
• Ouvrir Outlook et saisir votre adresse complète : p.nom@fondation-sjd.fr.
• Entrer votre mot de passe puis Se connecter.

3. NetSoins / NetVie
• Cliquer sur NetSoins.
• Identifiant : votre adresse mail Outlook complète.
• Mot de passe : celui associé à votre boîte mail Outlook.`,
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Support SI / Direction",
  },
  {
    title: "Tutoriel — Partager son calendrier Outlook (Relecteur)",
    category: "Fiches méthodes",
    kind: "note",
    summary: "Autoriser un collègue ou l'équipe à consulter le détail de son agenda sans droit de modification.",
    targetRoleIds: ["cadre-direction", "idec", "assistante-direction", "educateur", "ergotherapeute", "psychomotricien", "psychologue", "medecin", "ass", "gouvernante"],
    pinned: false,
    externalUrl: "",
    bodyText: `PARTAGER LE CONTENU DE SON CALENDRIER OUTLOOK

1. Ouvrir Microsoft Outlook et cliquer sur l'icône Calendrier en bas à gauche.
2. Faire un clic droit sur votre calendrier principal (Calendar) puis Propriétés…
3. Ouvrir le 3e onglet : Autorisations d'accès.
4. Cliquer sur Ajouter… (ou sélectionner « Par défaut » pour toute l'organisation).
5. Rechercher le nom du collègue, cliquer Ajouter puis OK.
6. Sélectionner la personne ajoutée et choisir le niveau « Relecteur » (Tous les détails en lecture seule).
7. Cliquer sur Appliquer puis OK.

Astuce confidentialité : les rendez-vous marqués du cadenas « Privé » restent masqués pour tous.`,
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Direction MAS",
  },
  {
    title: "Procédure — Effectifs minimaux & remplacements Hublo",
    category: "Protocoles",
    kind: "note",
    summary: "Seuils réglementaires AS/AES et IDE (jour/nuit/week-end) et conduite à tenir en cas d'absence inopinée.",
    targetRoleIds: ["idec", "cadre-direction", "ide", "as-aes-amp"],
    pinned: true,
    externalUrl: "",
    bodyText: `GESTION DES EFFECTIFS MINIMAUX & ABSENCES INOPINÉES

1. Seuils minimaux requis
• Journée AS/AES (U1, U2, U3) : 5 pros par unité (dont 2 à 7h00 et 2 à 21h30).
• Journée IDE (MAS) : 2 IDE (1 à 7h00 et 1 jusqu'à 21h30).
• Nuit semaine AS/AES (MAS) : 3 pros minimum.
• Nuit semaine IDE : 1 IDE MAS + 1 IDE IEM.
• Nuit week-end AS/AES (MAS / MDRA) : 4 pros minimum (dont 1 MDRA).
• Nuit week-end IDE : 1 IDE MAS + 1 IDE MDRA.

2. Conduite à tenir si seuil non respecté
• IDE : lancer immédiatement une demande de remplacement sur Hublo.
• AS/AES de jour : solliciter d'abord les 6 pros finissant à 20h00 pour prolonger jusqu'à 21h30 ; à défaut, lancer une mission Hublo.`,
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Encadrement MAS",
  },
  {
    title: "Charte de sécurité — Formation NetVie en environnement réel",
    category: "Formation",
    kind: "note",
    summary: "Les 4 règles d'or pour se former sur NetVie sans jamais altérer la traçabilité médico-légale.",
    targetRoleIds: ["as-aes-amp", "ide", "idec", "educateur", "ergotherapeute", "psychomotricien", "psychologue", "medecin"],
    pinned: false,
    externalUrl: "",
    bodyText: `CHARTE SÉCURITÉ — FORMATION NETVIE EN RÉEL

Toute donnée validée dans le dossier de production est un acte médico-légal traçable.

1. Pas de « faux cas » sur de vrais dossiers : tracer uniquement les observations réelles du jour.
2. Double validation visuelle avec le formateur avant tout clic sur « Valider » ou « Enregistrer ».
3. Circuit du médicament : les validations IDE se font uniquement pendant le véritable tour de distribution.
4. Droit à l'erreur tracé : en cas d'erreur de frappe, utiliser exclusivement la fonction « Erreur de saisie » avec motif.`,
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Qualité & Formation",
  },
  {
    title: "Portail Qualité Ageval — Centre Lecourbe",
    category: "Qualité & Ageval",
    kind: "link",
    summary: "Accès direct à la gestion documentaire, aux procédures validées et à la déclaration des FEI / EIG.",
    targetRoleIds: [],
    pinned: true,
    externalUrl: "https://cmslecourbe.ageval.fr",
    bodyText: "",
    fileName: "",
    fileMimeType: "",
    fileSize: 0,
    createdByName: "Service Qualité",
  },
];
