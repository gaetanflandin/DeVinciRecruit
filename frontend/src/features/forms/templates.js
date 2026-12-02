// Modèles de questions proposés à la création d'un formulaire (SDD : FormTemplate).
// Le backend n'expose pas encore GET /api/templates : les modèles sont définis ici.
// Le nom, l'email, l'année, la filière et la motivation sont déjà demandés à chaque candidat :
// les modèles ne les répètent pas.

/**
 * @typedef {Object} FormTemplate
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {{ label: string, type: string, required: boolean, options?: string[] }[]} fields
 */

/** @type {FormTemplate[]} */
export const FORM_TEMPLATES = [
  {
    id: 'general',
    name: 'Recrutement général',
    description: 'Pour recruter de nouveaux membres sans pôle précis.',
    fields: [
      { label: 'Comment avez-vous connu l’association ?', type: 'select', required: false, options: ['Forum des associations', 'Réseaux sociaux', 'Bouche-à-oreille', 'Autre'] },
      { label: 'Qu’aimeriez-vous apporter à l’association ?', type: 'textarea', required: true },
      { label: 'Combien d’heures par semaine pouvez-vous consacrer ?', type: 'number', required: true },
      { label: 'Je m’engage à participer aux réunions mensuelles', type: 'checkbox', required: true },
    ],
  },
  {
    id: 'bureau',
    name: 'Poste au bureau',
    description: 'Pour pourvoir un poste à responsabilités (trésorerie, communication…).',
    fields: [
      { label: 'Poste visé', type: 'select', required: true, options: ['Présidence', 'Vice-présidence', 'Trésorerie', 'Secrétariat', 'Communication'] },
      { label: 'Expériences associatives précédentes', type: 'textarea', required: false },
      { label: 'Quel projet porteriez-vous pendant votre mandat ?', type: 'textarea', required: true },
      { label: 'Date à partir de laquelle vous êtes disponible', type: 'date', required: false },
    ],
  },
  {
    id: 'technique',
    name: 'Pôle technique',
    description: 'Pour les associations de projets (robotique, informatique, ingénierie).',
    fields: [
      { label: 'Niveau en programmation', type: 'select', required: true, options: ['Débutant', 'Intermédiaire', 'Avancé'] },
      { label: 'Langages et outils maîtrisés', type: 'text', required: false },
      { label: 'Lien vers un projet personnel (GitHub, portfolio…)', type: 'text', required: false },
      { label: 'Décrivez un projet technique dont vous êtes fier', type: 'textarea', required: true },
    ],
  },
  {
    id: 'evenementiel',
    name: 'Événementiel',
    description: 'Pour les associations qui organisent soirées, galas ou tournois.',
    fields: [
      { label: 'Pôle souhaité', type: 'select', required: true, options: ['Logistique', 'Partenariats', 'Communication', 'Billetterie'] },
      { label: 'Avez-vous déjà organisé un événement ? Racontez.', type: 'textarea', required: false },
      { label: 'Je suis disponible certains soirs et week-ends', type: 'checkbox', required: false },
    ],
  },
]
