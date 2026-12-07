import React from 'react';

import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

import history from '../../history';
import { getDataHealth } from '../../Services/insightsApi';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'America/New_York';
const formatDate = value => value ? dayjs(value).tz(TIMEZONE).format('ddd MMM D, YYYY') : '';

// Most damaging to the stats first
const CHECKS = [
    {
        key: 'MissingScorers', title: 'Goals without a scorer',
        why: 'The score doesn\'t match the goals logged, so player goal and assist totals are short (or too high). Forfeits are left out. If a match went to penalties, the score should be the tie before the shootout.',
        detail: row => row.possibleshootout
            ? `${row.goalslogged} of ${row.teamscore} logged. Won on penalties? Enter the tied score and the shootout instead`
            : `${row.goalslogged} of ${row.teamscore} goals logged`
    },
    {
        key: 'MissingRoster', title: 'Played matches with no squad',
        why: 'Nobody gets an appearance, and these matches are left out of Impact on results.'
    },
    {
        key: 'MissingResult', title: 'Past matches without a score',
        why: 'Matches that have been played but are still waiting for a result, so they\'re missing from every stat.'
    },
    {
        key: 'MissingStarters', title: 'Starts tracked but no starters marked',
        why: 'With starts tracked and nobody marked as starting or coming on, the squad shows no appearances for this match.'
    },
    {
        key: 'MissingMOM', title: 'No man of the match',
        why: 'Only matters if you pick one every game.', minor: true
    },
    {
        key: 'MissingPosition', title: 'Players without a position', isPlayer: true,
        why: 'Set it in the player\'s edit window on the Players page. Most matches played first.', minor: true,
        detail: row => `${row.apps} app${row.apps === 1 ? '' : 's'} · ${row.available} avail · last ${formatDate(row.lastmatch)}`
    }
];

function MatchRow({ row, detail }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: 1, borderColor: 'divider', flexWrap: 'wrap' }}>
            <Box sx={{ minWidth: 0 }}>
                <Link component="button" type="button" variant="body2" onClick={() => history.push(`/matches/${row.matchid}`)} sx={{ textAlign: 'left' }}>
                    {formatDate(row.matchdate)} vs {row.opponentname}{row.teamscore !== null && row.teamscore !== undefined ? ` (${row.teamscore} - ${row.opponentscore})` : ''}
                </Link>
                <Typography variant="caption" color="text.secondary" display="block">{row.eventname}</Typography>
            </Box>
            {detail && <Typography variant="body2" color="text.secondary">{detail(row)}</Typography>}
        </Box>
    );
}

function PlayerRow({ row, detail }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: 1, borderColor: 'divider', flexWrap: 'wrap' }}>
            <Link component="button" type="button" variant="body2" onClick={() => history.push('/players', { search: row.playername })}>{row.playername}</Link>
            {detail && <Typography variant="body2" color="text.secondary">{detail(row)}</Typography>}
        </Box>
    );
}

export default function DataHealth() {
    const [ state, setState ] = React.useState({ loading: true, data: null, error: null });

    React.useEffect(() => {
        getDataHealth().then(
            data => setState({ loading: false, data, error: null }),
            error => setState({ loading: false, data: null, error: error.message })
        );
    }, []);

    if (state.loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;
    if (state.error) return <Alert severity="error">{state.error}</Alert>;

    const issueCount = CHECKS.filter(check => !check.minor).reduce((sum, check) => sum + (state.data[check.key] || []).length, 0);

    return (
        <>
            <Typography variant="body1" sx={{ mb: 2 }}>
                {issueCount === 0 ? 'No gaps affecting the stats.' : `${issueCount} match${issueCount === 1 ? '' : 'es'} need${issueCount === 1 ? 's' : ''} fixing for the stats to be complete.`} Open a match to fix it; this page updates when you come back.
            </Typography>

            {CHECKS.map(check => {
                const rows = state.data[check.key] || [];
                const Row = check.isPlayer ? PlayerRow : MatchRow;

                return (
                    <Accordion key={check.key} disableGutters defaultExpanded={rows.length > 0 && !check.minor} disabled={rows.length === 0}>
                        <AccordionSummary expandIcon={rows.length ? <ExpandMoreIcon /> : null}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                                {rows.length === 0
                                    ? <CheckCircleOutlineIcon color="success" fontSize="small" />
                                    : <Chip size="small" label={rows.length} color={check.minor ? 'default' : 'warning'} />}
                                <Typography sx={{ fontWeight: 500 }}>{check.title}</Typography>
                            </Box>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{check.why}</Typography>
                            {rows.map(row => <Row key={row.matchid || row.playerid} row={row} detail={check.detail} />)}
                        </AccordionDetails>
                    </Accordion>
                );
            })}
        </>
    );
}
