// Interface words of the generated site and the viewer, by language. A language that is not
// listed falls back to English.
export const LABELS = {
  en: {
    showAnswer: 'Show answer', showExplanation: 'Show explanation', explanation: 'Explanation',
    previous: 'Previous', next: 'Next', cards: 'cards', card: 'card',
    decks: 'decks', contents: 'Contents', seeAlso: 'See also', tags: 'Tags', home: 'Home',
    generated: 'Generated on', emptyCategory: 'Nothing here yet.', emptyDeck: 'No cards yet.',
    game: 'Game', loading: 'Loading the cards…', loadError: 'The cards could not be loaded.',
    needsJs: 'The cards of this deck are shown with JavaScript: turn it on to see them.',
    zoomImage: 'Enlarge the image', zoomMore: 'Zoom in or out', close: 'Close',
  },
  fr: {
    showAnswer: 'Voir la réponse', showExplanation: 'Voir l’explication', explanation: 'Explication',
    previous: 'Précédente', next: 'Suivante', cards: 'cartes', card: 'carte',
    decks: 'paquets', contents: 'Sommaire', seeAlso: 'Voir aussi', tags: 'Mots-clés', home: 'Accueil',
    generated: 'Généré le', emptyCategory: 'Rien ici pour le moment.', emptyDeck: 'Pas encore de cartes.',
    game: 'Jeu', loading: 'Chargement des cartes…', loadError: 'Les cartes n’ont pas pu être chargées.',
    needsJs: 'Les cartes de ce paquet s’affichent avec JavaScript : activez-le pour les voir.',
    zoomImage: 'Agrandir l’image', zoomMore: 'Zoomer ou dézoomer', close: 'Fermer',
  },
};

export function labels(lang) {
  return LABELS[lang] ?? LABELS[String(lang).split('-')[0]] ?? LABELS.en;
}
