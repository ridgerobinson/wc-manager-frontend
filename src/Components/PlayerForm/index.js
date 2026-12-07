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
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import dayjs from 'dayjs';

import { formSummary, playedMatches, ROLLING } from '../../Utils/playerForm';

function Stat({ label, value, hint }) {
    return (
        <Box>
            <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
            <Typography variant="h6" component="p" sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.3 }}>{value}</Typography>
            {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        </Box>
    );
}

export default function PlayerForm({ matches }) {
    const theme = useTheme();
    const [ count, setCount ] = React.useState(20);

    const played = React.useMemo(() => playedMatches(matches), [ matches ]);
    const summary = React.useMemo(() => formSummary(played), [ played ]);

    if (played.length < 3) return null;

    const window = count === 'all' ? played : played.slice(-count);
    const offset = played.length - window.length;
    const rolling = window.map((match, index) => {
        const slice = played.slice(Math.max(0, offset + index - ROLLING + 1), offset + index + 1);
        return Math.round((slice.reduce((sum, m) => sum + (+m.goals || 0) + (+m.assists || 0), 0) / slice.length) * 100) / 100;
    });
    const labels = window.map(match => `${dayjs(match.matchdate).format('MMM D, YY')} vs ${match.opponentname}`);

    const trend = summary.recentPerGame - summary.careerPerGame;

    return (
        <Box sx={{ mb: { xs: 3, sm: 5 } }}>
        <Typography variant="h5" gutterBottom>Form</Typography>
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
                <Stat label={`Last ${ROLLING} games`} value={`${summary.recentPerGame.toFixed(2)} GC/game`} hint={`${trend >= 0 ? '+' : ''}${trend.toFixed(2)} vs career`} />
                <Stat label="Scoring streak" value={`${summary.currentScoring} game${summary.currentScoring === 1 ? '' : 's'}`} hint={`Best: ${summary.longest}`} />
                <Stat label="Goal or assist streak" value={`${summary.currentInvolved} game${summary.currentInvolved === 1 ? '' : 's'}`} />
                <Stat label="Since last goal" value={summary.sinceLastGoal === null ? 'No goals yet' : `${summary.sinceLastGoal} game${summary.sinceLastGoal === 1 ? '' : 's'}`} />
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', gap: 2, fontSize: 12, color: 'text.secondary', flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}><Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: theme.palette.primary.main }} />Goals</Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}><Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: theme.palette.primary.light }} />Assists</Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}><Box sx={{ width: 14, height: 2, bgcolor: theme.palette.warning.dark }} />{ROLLING}-game average</Box>
                </Box>
                <ToggleButtonGroup size="small" exclusive value={count} onChange={(event, value) => value && setCount(value)} aria-label="Matches shown">
                    <ToggleButton value={10}>10</ToggleButton>
                    <ToggleButton value={20}>20</ToggleButton>
                    <ToggleButton value="all">All</ToggleButton>
                </ToggleButtonGroup>
            </Box>

            <Box sx={{ width: '100%', height: 260 }}>
                <ResponsiveChartContainer
                    margin={{ top: 16, right: 8, bottom: 28, left: 32 }}
                    xAxis={[ { id: 'matches', scaleType: 'band', data: labels, valueFormatter: (value, context) => context.location === 'tick' ? '' : value, categoryGapRatio: 0.35 } ]}
                    yAxis={[ { id: 'count', min: 0, tickMinStep: 1 } ]}
                    series={[
                        { type: 'bar', id: 'goals', label: 'Goals', data: window.map(m => +m.goals || 0), stack: 'gc', color: theme.palette.primary.main },
                        { type: 'bar', id: 'assists', label: 'Assists', data: window.map(m => +m.assists || 0), stack: 'gc', color: theme.palette.primary.light },
                        { type: 'line', id: 'rolling', label: `${ROLLING}-game average`, data: rolling, color: theme.palette.warning.dark, curve: 'monotoneX', showMark: false, valueFormatter: value => value.toFixed(2) }
                    ]}
                >
                    <ChartsGrid horizontal />
                    <BarPlot borderRadius={3} />
                    <LinePlot />
                    <MarkPlot />
                    <ChartsAxisHighlight x="band" />
                    <ChartsXAxis disableTicks tickLabelStyle={{ display: 'none' }} />
                    <ChartsYAxis />
                    <ChartsTooltip trigger="axis" />
                </ResponsiveChartContainer>
            </Box>
            <Typography variant="caption" color="text.secondary">Oldest on the left. Each bar is a match played; hover or tap for details.</Typography>
        </Paper>
        </Box>
    );
}
