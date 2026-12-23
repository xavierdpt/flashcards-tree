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
    sceneBack: 'Back', sceneNext: 'Next step', sceneRestart: 'Start again', sceneDrag: 'Drag to turn', sceneDragFree: 'Drag to turn, double-click to reset the view',
    sceneLoading: 'Loading the 3D scene…', sceneUnsupported: 'This 3D scene is not supported by your browser.',
    search: 'Search', searchIn: 'Search the cards of', searchMedia: 'With image or 3D scene only', searchChecked: 'Fact-checked only',
    bookmark: 'Bookmark this card', searchBookmarked: 'Bookmarked only',
    searchLoading: 'Loading the search index…', searchNone: 'No card found.', searchMore: 'Show more',
    searchError: 'The search index could not be loaded. Search again to retry.', image: 'image', scene: '3D scene',
    references: 'References', supports: 'supports', nuances: 'nuances', contradicts: 'contradicts',
    citedBy: 'Cited by', allCitations: 'All the cards citing this source',
    referencesIntro: 'The sources the cards are checked against. Each citation says whether the source supports, nuances or contradicts the card, and why.',
    toCheck: 'To be fact-checked', toCheckNote: 'Not yet verified against published sources.',
  },
  fr: {
    showAnswer: 'Voir la réponse', showExplanation: 'Voir l’explication', explanation: 'Explication',
    previous: 'Précédente', next: 'Suivante', cards: 'cartes', card: 'carte',
    decks: 'paquets', contents: 'Sommaire', seeAlso: 'Voir aussi', tags: 'Mots-clés', home: 'Accueil',
    generated: 'Généré le', emptyCategory: 'Rien ici pour le moment.', emptyDeck: 'Pas encore de cartes.',
    game: 'Jeu', loading: 'Chargement des cartes…', loadError: 'Les cartes n’ont pas pu être chargées.',
    needsJs: 'Les cartes de ce paquet s’affichent avec JavaScript : activez-le pour les voir.',
    zoomImage: 'Agrandir l’image', zoomMore: 'Zoomer ou dézoomer', close: 'Fermer',
    sceneBack: 'Retour', sceneNext: 'Étape suivante', sceneRestart: 'Recommencer', sceneDrag: 'Glisser pour tourner', sceneDragFree: 'Glisser pour tourner, double-cliquer pour rétablir la vue',
    sceneLoading: 'Chargement de la scène 3D…', sceneUnsupported: 'Votre navigateur ne prend pas en charge cette scène 3D.',
    search: 'Rechercher', searchIn: 'Rechercher dans les cartes de', searchMedia: 'Avec image ou scène 3D seulement', searchChecked: 'Vérifiées seulement',
    bookmark: 'Ajouter la carte aux favoris', searchBookmarked: 'Favoris seulement',
    searchLoading: 'Chargement de l’index de recherche…', searchNone: 'Aucune carte trouvée.', searchMore: 'Afficher plus',
    searchError: 'L’index de recherche n’a pas pu être chargé. Relancez la recherche pour réessayer.', image: 'image', scene: 'scène 3D',
    references: 'Références', supports: 'confirme', nuances: 'nuance', contradicts: 'contredit',
    citedBy: 'Cité par', allCitations: 'Toutes les cartes qui citent cette source',
    referencesIntro: 'Les sources avec lesquelles les cartes sont vérifiées. Chaque citation dit si la source confirme, nuance ou contredit la carte, et pourquoi.',
    toCheck: 'À vérifier', toCheckNote: 'Pas encore vérifiée avec des sources publiées.',
  },
};

export function labels(lang) {
  return LABELS[lang] ?? LABELS[String(lang).split('-')[0]] ?? LABELS.en;
}
