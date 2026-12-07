export const FORFEIT_STATUS = 4;

// "TIE (won 4–3 pens)", "WIN (forfeit)" or just the result
export function formatMatchResult(result, row = {}) {
    if (!result) return '';
    if (+row.matchstatusid === FORFEIT_STATUS) return `${result} (forfeit)`;
    if (row.shootoutresult) return `${result} (${row.shootoutresult === 'WIN' ? 'won' : 'lost'} ${row.pkteamscore}–${row.pkopponentscore} pens)`;
    return result;
}

// What to send for the shootout: only when the score is tied, otherwise nothing
export function shootoutToSave({ teamscore, opponentscore, pkteamscore, pkopponentscore }) {
    const blank = value => value === '' || value === null || value === undefined;
    const tied = !blank(teamscore) && !blank(opponentscore) && +teamscore === +opponentscore;
    if (!tied || (blank(pkteamscore) && blank(pkopponentscore))) return { PkTeamScore: '', PkOpponentScore: '' };
    return { PkTeamScore: pkteamscore, PkOpponentScore: pkopponentscore };
}
