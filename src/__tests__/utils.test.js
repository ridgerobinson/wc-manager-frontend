import { describe, expect, it, beforeEach } from 'vitest';

import { formSummary, playedMatches } from '../Utils/playerForm';
import { withMinWidths } from '../Utils/gridColumns';
import { getSavedTeamLevel, TEAM_LEVEL_STORAGE_KEY } from '../Components/TeamLevelToggle';

const match = (date, goals, assists, extra = {}) => ({ matchdate: date, goals, assists, matchresult: 'WIN', trackstarts: 1, starter: 1, sub: 0, ...extra });

describe('playedMatches', () => {
    it('keeps played matches in date order and drops unused subs and unplayed fixtures', () => {
        const played = playedMatches([
            match('2026-03-01', 1, 0),
            match('2026-01-01', 0, 0, { starter: 0, sub: 1 }),
            match('2026-02-01', 2, 0, { starter: 0, sub: 0 }),             // on the bench, never came on
            match('2026-04-01', 0, 0, { matchresult: '' }),               // not played yet
            match('2025-12-01', 0, 1, { trackstarts: 0, starter: null })  // starts not tracked: counts
        ]);
        expect(played.map(m => m.matchdate)).toEqual([ '2025-12-01', '2026-01-01', '2026-03-01' ]);
    });
});

describe('formSummary', () => {
    it('counts current and longest scoring streaks and games since the last goal', () => {
        const played = [ 1, 1, 1, 0, 1, 0, 0 ].map((goals, i) => match(`2026-01-${10 + i}`, goals, 0));
        const summary = formSummary(played);
        expect(summary.longest).toBe(3);
        expect(summary.currentScoring).toBe(0);
        expect(summary.sinceLastGoal).toBe(2);
    });

    it('compares the last five games with the whole career', () => {
        const played = [ ...Array(5).fill(0), ...Array(5).fill(2) ].map((goals, i) => match(`2026-01-${10 + i}`, goals, 0));
        const summary = formSummary(played);
        expect(summary.recentPerGame).toBe(2);
        expect(summary.careerPerGame).toBe(1);
        expect(summary.currentScoring).toBe(5);
    });

    it('handles a player who has never scored', () => {
        expect(formSummary([ match('2026-01-01', 0, 0) ]).sinceLastGoal).toBeNull();
    });
});

describe('withMinWidths', () => {
    it('adds a minimum width from the header but keeps an explicit one', () => {
        const [ a, b ] = withMinWidths([ { field: 'x', headerName: 'Goals' }, { field: 'y', headerName: 'Player', minWidth: 150 } ]);
        expect(a.minWidth).toBe(89);
        expect(b.minWidth).toBe(150);
    });
});

describe('getSavedTeamLevel', () => {
    beforeEach(() => localStorage.clear());

    it('only returns known values', () => {
        localStorage.setItem(TEAM_LEVEL_STORAGE_KEY, 'First');
        expect(getSavedTeamLevel()).toBe('First');
        localStorage.setItem(TEAM_LEVEL_STORAGE_KEY, 'Banana');
        expect(getSavedTeamLevel()).toBe('');
    });
});

import { formatMatchResult, shootoutToSave } from '../Utils/matchResult';

describe('formatMatchResult', () => {
    it('labels shootouts and forfeits', () => {
        expect(formatMatchResult('TIE', { shootoutresult: 'WIN', pkteamscore: 4, pkopponentscore: 3 })).toBe('TIE (won 4–3 pens)');
        expect(formatMatchResult('TIE', { shootoutresult: 'LOSS', pkteamscore: 2, pkopponentscore: 4 })).toBe('TIE (lost 2–4 pens)');
        expect(formatMatchResult('WIN', { matchstatusid: 4 })).toBe('WIN (forfeit)');
        expect(formatMatchResult('LOSS', {})).toBe('LOSS');
        expect(formatMatchResult('', {})).toBe('');
    });
});

describe('shootoutToSave', () => {
    it('only sends a shootout when the score is tied', () => {
        expect(shootoutToSave({ teamscore: '2', opponentscore: '2', pkteamscore: '4', pkopponentscore: '3' })).toEqual({ PkTeamScore: '4', PkOpponentScore: '3' });
        expect(shootoutToSave({ teamscore: '3', opponentscore: '2', pkteamscore: '4', pkopponentscore: '3' })).toEqual({ PkTeamScore: '', PkOpponentScore: '' });
        expect(shootoutToSave({ teamscore: '2', opponentscore: '2', pkteamscore: null, pkopponentscore: null })).toEqual({ PkTeamScore: '', PkOpponentScore: '' });
    });
});
