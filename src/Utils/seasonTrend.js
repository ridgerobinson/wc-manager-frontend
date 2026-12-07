// Helpers for the season trend chart on Insights. Seasons alternate between the main season
// (named like "2024 / 2025", Sep to May) and a summer season (named like "Summer 2025").

export const isSummer = season => /summer/i.test(season.seasonname || '');

// "2024 / 2025" -> "24/25", "Summer 2025" -> "Sum 25"; anything else is shown as named
export function shortSeasonName(name = '') {
    const main = name.match(/^\s*(\d{4})\s*\/\s*(\d{4})\s*$/);
    if (main) return `${main[1].slice(2)}/${main[2].slice(2)}`;

    const summer = name.match(/summer\s*(\d{4})/i);
    if (summer) return `Sum ${summer[1].slice(2)}`;

    return name;
}

const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;

export const winPct = ({ wins, games }) => games ? round((wins / games) * 100, 1) : null;
export const perGame = (goals, games) => games ? round(goals / games, 2) : null;

// Pooled over seasons (total wins / total games), so a short season counts for less than a long one
function average(seasons) {
    const games = seasons.reduce((sum, s) => sum + s.games, 0);
    const wins = seasons.reduce((sum, s) => sum + s.wins, 0);
    return games ? { pct: Math.round((wins / games) * 100), seasons: seasons.length } : null;
}

// Headline numbers above the charts. Seasons must be in date order.
export function trendSummary(seasons) {
    if (!seasons.length) return null;

    const current = seasons[seasons.length - 1];
    const finished = seasons.filter(s => !s.inprogress);
    const previousOfKind = [ ...seasons.slice(0, -1) ].reverse().find(s => isSummer(s) === isSummer(current));

    return {
        current: { name: current.seasonname, pct: Math.round(winPct(current)), games: current.games, inProgress: !!current.inprogress },
        mainAverage: average(finished.filter(s => !isSummer(s))),
        summerAverage: average(finished.filter(isSummer)),
        goals: {
            now: perGame(current.goalsfor, current.games),
            previous: previousOfKind ? perGame(previousOfKind.goalsfor, previousOfKind.games) : null,
            previousName: previousOfKind?.seasonname
        }
    };
}
