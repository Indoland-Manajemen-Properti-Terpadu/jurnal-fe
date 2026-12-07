import type {
  Procurement,
  Quote,
  QuoteScores,
  ScoreCriterion,
} from '@/module/purchases/domain/procurement';
import {
  activeBiddingScoresComplete,
  allScored,
  highestScoreQuoteIds,
  lineDifference,
  weightedScore,
} from '@/module/purchases/domain/biddingScore';

const criteria: ScoreCriterion[] = [
  { key: 'price', label: 'Harga', weight: 45 },
  { key: 'spec', label: 'Spesifikasi', weight: 30 },
  { key: 'delivery', label: 'Waktu', weight: 15 },
  { key: 'term', label: 'Termin', weight: 10 },
];
const scores = (
  price: number | null,
  spec: number | null,
  delivery: number | null,
  term: number | null
): QuoteScores => ({
  price,
  spec,
  delivery,
  term,
});

describe('activeBiddingScoresComplete', () => {
  const quote = (id: string, score: QuoteScores): Quote =>
    ({
      id,
      vendor: { id, name: id },
      scores: score,
    }) as Quote;

  it('blocks bidding until every active vendor has four scores', () => {
    const procurement = {
      route: 'BIDDING',
      quotes: [quote('a', scores(5, 4, 3, 2)), quote('b', scores(5, 4, null, 2))],
      rejectedWinners: [],
      totals: {},
    } as unknown as Procurement;

    expect(activeBiddingScoresComplete(procurement)).toBe(false);
    expect(
      activeBiddingScoresComplete({
        ...procurement,
        quotes: [quote('a', scores(5, 4, 3, 2)), quote('b', scores(5, 4, 3, 2))],
      })
    ).toBe(true);
  });

  it('ignores rejected vendors and does not gate the single-vendor route', () => {
    const procurement = {
      route: 'BIDDING',
      quotes: [quote('a', scores(5, 4, 3, 2)), quote('b', scores(null, null, null, null))],
      rejectedWinners: [{ vendorId: 'b' }],
      totals: {},
    } as unknown as Procurement;

    expect(activeBiddingScoresComplete(procurement)).toBe(true);
    expect(activeBiddingScoresComplete({ ...procurement, route: 'SINGLE' })).toBe(true);
  });
});

describe('weightedScore', () => {
  it('is the weighted average of the four criteria', () => {
    expect(weightedScore(scores(5, 4, 3, 4), criteria)).toBeCloseTo(4.3);
    expect(weightedScore(scores(2, 3, 5, 2), criteria)).toBeCloseTo(2.75);
  });

  it('is null until every criterion is scored', () => {
    expect(weightedScore(scores(5, null, 3, 4), criteria)).toBeNull();
  });

  it('is null when the service sent no weights', () => {
    expect(weightedScore(scores(5, 5, 5, 5), [])).toBeNull();
  });
});

describe('allScored', () => {
  it('tells whether every criterion has a value', () => {
    expect(allScored(scores(1, 2, 3, 4))).toBe(true);
    expect(allScored(scores(1, null, 3, 4))).toBe(false);
  });
});

describe('highestScoreQuoteIds', () => {
  const totals = (list: [string, number | null][]) =>
    ({
      quotes: [],
      totals: Object.fromEntries(list.map(([id, score]) => [id, { score }])),
    }) as unknown as Procurement;

  it('names the quote with the highest score', () => {
    expect(
      highestScoreQuoteIds(
        totals([
          ['a', 4.3],
          ['b', 2.75],
        ])
      )
    ).toEqual(['a']);
  });

  it('names every quote on a tie', () => {
    expect(
      highestScoreQuoteIds(
        totals([
          ['a', 4],
          ['b', 4],
        ])
      )
    ).toEqual(['a', 'b']);
  });

  it('names none while fewer than two quotes are scored', () => {
    expect(
      highestScoreQuoteIds(
        totals([
          ['a', 4],
          ['b', null],
        ])
      )
    ).toEqual([]);
  });

  it('excludes a rejected vendor from highest-score comparisons', () => {
    const procurement = {
      quotes: [],
      totals: {
        rejected: { score: 5, rejected: true },
        first: { score: 4, rejected: false },
        second: { score: 3, rejected: false },
      },
    } as unknown as Procurement;

    expect(highestScoreQuoteIds(procurement)).toEqual(['first']);
  });
});

describe('lineDifference', () => {
  it('is how far a line is above the cheapest vendor line, never negative', () => {
    expect(lineDifference(4400000, [4000000, 4400000])).toBe(400000);
    expect(lineDifference(4000000, [4000000, 4400000])).toBe(0);
  });
});
