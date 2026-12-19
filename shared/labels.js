// Interface words of the generated site and the viewer, by language. A language that is not
// listed falls back to English.
const LABELS = {
  en: {
    showAnswer: 'Show answer', explanation: 'Explanation', cards: 'cards', card: 'card',
    decks: 'decks', contents: 'Contents', seeAlso: 'See also', tags: 'Tags', home: 'Home',
    generated: 'Generated on', emptyCategory: 'Nothing here yet.', emptyDeck: 'No cards yet.',
  },
  fr: {
    showAnswer: 'Voir la réponse', explanation: 'Explication', cards: 'cartes', card: 'carte',
    decks: 'paquets', contents: 'Sommaire', seeAlso: 'Voir aussi', tags: 'Mots-clés', home: 'Accueil',
    generated: 'Généré le', emptyCategory: 'Rien ici pour le moment.', emptyDeck: 'Pas encore de cartes.',
  },
};

export function labels(lang) {
  return LABELS[lang] ?? LABELS[String(lang).split('-')[0]] ?? LABELS.en;
}
