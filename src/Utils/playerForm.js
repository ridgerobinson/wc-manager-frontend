export const ROLLING = 5;

// Matches the player actually played (started or came on). Matches that didn't track starts count as played.
export const playedMatches = matches => (matches || [])
    .filter(match => (match.matchresult || '') !== '')
    .filter(match => !match.trackstarts || +match.starter === 1 || +match.sub === 1)
    .sort((a, b) => new Date(a.matchdate) - new Date(b.matchdate));

export function formSummary(played) {
    const contributions = played.map(match => (+match.goals || 0) + (+match.assists || 0));
    const scored = played.map(match => (+match.goals || 0) > 0);

    let currentScoring = 0;
    for (let i = scored.length - 1; i >= 0 && scored[i]; i--) currentScoring++;

    let currentInvolved = 0;
    for (let i = contributions.length - 1; i >= 0 && contributions[i] > 0; i--) currentInvolved++;

    let longest = 0, run = 0;
    scored.forEach(goal => { run = goal ? run + 1 : 0; longest = Math.max(longest, run); });

    const lastGoalIndex = scored.lastIndexOf(true);
    const sinceLastGoal = lastGoalIndex === -1 ? null : scored.length - 1 - lastGoalIndex;

    const average = list => list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;

    return {
        currentScoring,
        currentInvolved,
        longest,
        sinceLastGoal,
        recentPerGame: average(contributions.slice(-ROLLING)),
        careerPerGame: average(contributions)
    };
}
