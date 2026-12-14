// Figure 2, page 7 of Tyler Zenz's CSCI 4521 report. Rows are actual
// genres, columns are predicted genres, and each cell counts songs.
export const genres = ['Country', 'Metal', 'Pop', 'Rap', 'Rock'] as const;
export type Genre = typeof genres[number];
export const counts: Record<Genre, readonly [number, number, number, number, number]> = {
  Country: [309, 7, 79, 16, 39],
  Metal:   [12, 377, 44, 6, 11],
  Pop:     [75, 95, 195, 27, 58],
  Rap:     [14, 19, 24, 374, 19],
  Rock:    [73, 82, 100, 26, 169],
};

export function breakdown(actual: Genre) {
  const predictions = genres.map((genre, i) => ({genre, count: counts[actual][i]}));
  const total = predictions.reduce((sum, p) => sum + p.count, 0);
  const correct = counts[actual][genres.indexOf(actual)];
  const mixup = predictions.filter(p => p.genre !== actual).reduce((a, b) => a.count >= b.count ? a : b);
  const summary = `Of ${total} ${actual.toLowerCase()} songs, the model correctly identified ${correct}. Its most frequent mistake was calling ${mixup.count} of them ${mixup.genre.toLowerCase()}.`;
  return {predictions, total, summary};
}

export const musicFigure = {
  number: 2, file: 'music/genre-predictions.png',
  title: 'Genre predictions from the trained classifier',
  alt: 'Original confusion matrix. Rows show each song’s actual genre and columns show its predicted genre. The diagonal counts are 309 country, 377 metal, 195 pop, 374 rap and 169 rock.',
};
