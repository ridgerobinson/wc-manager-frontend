import { describe, expect, it } from 'vitest';

import { isSummer, shortSeasonName, trendSummary, winPct } from '../Utils/seasonTrend';

const season = (seasonname, games, wins, goalsfor, inprogress = false) => ({ seasonname, games, wins, goalsfor, inprogress });

describe('season trend', () => {
    it('shortens season names', () => {
        expect(shortSeasonName('2024 / 2025')).toBe('24/25');
        expect(shortSeasonName('Summer 2025')).toBe('Sum 25');
        expect(shortSeasonName('Spring cup')).toBe('Spring cup');
    });

    it('tells summer seasons apart', () => {
        expect(isSummer({ seasonname: 'Summer 2024' })).toBe(true);
        expect(isSummer({ seasonname: '2024 / 2025' })).toBe(false);
    });

    it('computes win % and leaves out empty seasons', () => {
        expect(winPct({ wins: 38, games: 44 })).toBe(86.4);
        expect(winPct({ wins: 0, games: 0 })).toBe(null);
    });

    it('averages finished seasons only, pooled by games, and compares goals with the last season of the same kind', () => {
        const summary = trendSummary([
            season('2024 / 2025', 60, 54, 300),
            season('Summer 2025', 40, 20, 80),
            season('2025 / 2026', 40, 32, 160),
            season('2026 / 2027', 20, 10, 100, true)
        ]);

        expect(summary.current).toEqual({ name: '2026 / 2027', pct: 50, games: 20, inProgress: true });
        expect(summary.mainAverage).toEqual({ pct: 86, seasons: 2 });
        expect(summary.summerAverage).toEqual({ pct: 50, seasons: 1 });
        expect(summary.goals).toEqual({ now: 5, previous: 4, previousName: '2025 / 2026' });
    });

    it('returns nothing without seasons', () => {
        expect(trendSummary([])).toBe(null);
    });
});
