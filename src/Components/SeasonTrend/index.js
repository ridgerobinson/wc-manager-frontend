import React from 'react';

import { ResponsiveChartContainer } from '@mui/x-charts/ResponsiveChartContainer';
import { BarPlot } from '@mui/x-charts/BarChart';
import { LinePlot, MarkPlot } from '@mui/x-charts/LineChart';
import { ChartsXAxis } from '@mui/x-charts/ChartsXAxis';
import { ChartsYAxis } from '@mui/x-charts/ChartsYAxis';
import { ChartsTooltip } from '@mui/x-charts/ChartsTooltip';
import { ChartsAxisHighlight } from '@mui/x-charts/ChartsAxisHighlight';
import { ChartsGrid } from '@mui/x-charts/ChartsGrid';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { isSummer, perGame, shortSeasonName, trendSummary, winPct } from '../../Utils/seasonTrend';

const SUMMER_COLOR = '#e8710a';
const SCORED_COLOR = '#00897b';

function Tile({ label, value, hint }) {
    return (
        <Box sx={{ bgcolor: 'grey.100', borderRadius: 1, p: 1.5 }}>
            <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
            <Typography variant="h5" component="p" sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.3 }}>{value}</Typography>
            {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        </Box>
    );
}

function Key({ swatch, label }) {
    return <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>{swatch}{label}</Box>;
}

function ChartHeader({ title, children }) {
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 0.5 }}>
            <Typography variant="subtitle2">{title}</Typography>
            <Box sx={{ display: 'flex', gap: 2, fontSize: 12, color: 'text.secondary', flexWrap: 'wrap' }}>{children}</Box>
        </Box>
    );
}

const record = s => `${s.wins}W ${s.ties}T ${s.losses}L, ${s.games} games`;

// Win % and goals per game for each season, oldest first. Main seasons and summer seasons are
// drawn as separate lines because they're different competitions and sit at different levels.
export default function SeasonTrend({ seasons }) {
    const theme = useTheme();
    const mainColor = theme.palette.primary.main;

    if (!seasons?.length) return <Typography variant="body2" color="text.secondary">No completed matches for these filters.</Typography>;

    const summary = trendSummary(seasons);
    const labels = seasons.map(s => shortSeasonName(s.seasonname));
    const pct = seasons.map(winPct);
    const last = seasons.length - 1;
    const currentInProgress = !!seasons[last].inprogress;

    // The in-progress season gets its own dashed segment from the season before it of the same kind,
    // and a hollow point, so a part-finished season doesn't read like a final result
    const previousOfKind = currentInProgress
        ? seasons.slice(0, last).map((s, i) => i).reverse().find(i => isSummer(seasons[i]) === isSummer(seasons[last]))
        : undefined;
    const settled = (index, summer) => isSummer(seasons[index]) === summer && !(currentInProgress && index === last) ? pct[index] : null;

    const pctFormatter = (value, { dataIndex }) => value === null ? null : `${value}% (${record(seasons[dataIndex])})`;

    const lineSeries = [
        { type: 'line', id: 'main', curve: 'linear', label: 'Main season', data: seasons.map((s, i) => settled(i, false)), color: mainColor, connectNulls: true, valueFormatter: pctFormatter },
        { type: 'line', id: 'summer', curve: 'linear', label: 'Summer', data: seasons.map((s, i) => settled(i, true)), color: SUMMER_COLOR, connectNulls: true, valueFormatter: pctFormatter }
    ];
    if (currentInProgress) {
        const kindColor = isSummer(seasons[last]) ? SUMMER_COLOR : mainColor;
        lineSeries.push({
            type: 'line', id: 'current', curve: 'linear', label: 'In progress', color: kindColor, connectNulls: true,
            data: seasons.map((s, i) => i === last || i === previousOfKind ? pct[i] : null),
            showMark: ({ index }) => index === last,
            valueFormatter: (value, { dataIndex }) => dataIndex === last ? pctFormatter(value, { dataIndex }) : null
        });
    }

    const gf = seasons.map(s => perGame(s.goalsfor, s.games));
    const ga = seasons.map(s => perGame(s.goalsagainst, s.games));

    const xAxis = [ { id: 'seasons', scaleType: 'band', data: labels, categoryGapRatio: 0.4, barGapRatio: 0.15, valueFormatter: (value, context) => context.location === 'tick' ? value : seasons[labels.indexOf(value)]?.seasonname || value } ];
    const tickLabelStyle = { fontSize: 11 };

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5, mb: 3 }}>
                <Tile label={`${summary.current.name} win %`} value={`${summary.current.pct}%`} hint={`${summary.current.games} games${summary.current.inProgress ? ', in progress' : ''}`} />
                {summary.mainAverage && <Tile label="Main season average" value={`${summary.mainAverage.pct}%`} hint={`${summary.mainAverage.seasons} finished season${summary.mainAverage.seasons === 1 ? '' : 's'}`} />}
                {summary.summerAverage && <Tile label="Summer average" value={`${summary.summerAverage.pct}%`} hint={`${summary.summerAverage.seasons} season${summary.summerAverage.seasons === 1 ? '' : 's'}`} />}
                <Tile label="Goals per game, now" value={summary.goals.now.toFixed(2)} hint={summary.goals.previous !== null ? `vs ${summary.goals.previous.toFixed(2)} in ${summary.goals.previousName}` : undefined} />
            </Box>

            <ChartHeader title="Win % by season">
                <Key swatch={<Box sx={{ width: 14, height: 2, bgcolor: mainColor }} />} label="Main season (Sep to May)" />
                <Key swatch={<Box sx={{ width: 14, borderTop: `2px dashed ${SUMMER_COLOR}` }} />} label="Summer" />
                {currentInProgress && <Key swatch={<Box sx={{ width: 8, height: 8, borderRadius: '50%', border: `2px solid ${mainColor}` }} />} label="In progress" />}
            </ChartHeader>
            <Box sx={{
                width: '100%', height: 260, mb: 3,
                '& .MuiLineElement-series-summer': { strokeDasharray: '6 4' },
                '& .MuiLineElement-series-current': { strokeDasharray: '2 4' },
                '& .MuiMarkElement-series-main': { fill: mainColor },
                '& .MuiMarkElement-series-summer': { fill: SUMMER_COLOR }
            }}>
                <ResponsiveChartContainer
                    margin={{ top: 12, right: 12, bottom: 28, left: 40 }}
                    xAxis={xAxis}
                    yAxis={[ { id: 'pct', min: 0, max: 100, tickInterval: [ 0, 25, 50, 75, 100 ], valueFormatter: value => `${value}%` } ]}
                    series={lineSeries}
                >
                    <ChartsGrid horizontal />
                    <LinePlot skipAnimation />
                    <MarkPlot skipAnimation />
                    <ChartsAxisHighlight x="line" />
                    <ChartsXAxis disableTicks tickLabelStyle={tickLabelStyle} />
                    <ChartsYAxis disableTicks />
                    <ChartsTooltip trigger="axis" />
                </ResponsiveChartContainer>
            </Box>

            <ChartHeader title="Goals per game">
                <Key swatch={<Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: SCORED_COLOR }} />} label="Scored" />
                <Key swatch={<Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: 'grey.500' }} />} label="Conceded" />
            </ChartHeader>
            <Box sx={{ width: '100%', height: 220 }}>
                <ResponsiveChartContainer
                    margin={{ top: 12, right: 12, bottom: 28, left: 40 }}
                    xAxis={xAxis}
                    yAxis={[ { id: 'goals', min: 0 } ]}
                    series={[
                        { type: 'bar', id: 'scored', label: 'Scored', data: gf, color: SCORED_COLOR, valueFormatter: (value, { dataIndex }) => `${value.toFixed(2)} (${seasons[dataIndex].goalsfor} in ${seasons[dataIndex].games})` },
                        { type: 'bar', id: 'conceded', label: 'Conceded', data: ga, color: theme.palette.grey[500], valueFormatter: (value, { dataIndex }) => `${value.toFixed(2)} (${seasons[dataIndex].goalsagainst} in ${seasons[dataIndex].games})` }
                    ]}
                >
                    <ChartsGrid horizontal />
                    <BarPlot borderRadius={3} skipAnimation />
                    <ChartsAxisHighlight x="band" />
                    <ChartsXAxis disableTicks tickLabelStyle={tickLabelStyle} />
                    <ChartsYAxis disableTicks />
                    <ChartsTooltip trigger="axis" />
                </ResponsiveChartContainer>
            </Box>

            <Typography variant="caption" color="text.secondary">
                Oldest on the left. Shootouts count as ties. Hover or tap a season for its record.
            </Typography>
        </Paper>
    );
}
