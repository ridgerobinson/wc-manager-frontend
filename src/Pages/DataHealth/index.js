import React from 'react';

import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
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
import { getDataHealth, setMatchesNoVideo } from '../../Services/insightsApi';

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
        key: 'MissingVideo', title: 'Matches without video', canMarkNoVideo: true,
        why: 'Played matches with no video link. Add the link on the match page, or tick the matches that weren\'t filmed and mark them as no video recorded so they stop showing here.', minor: true
    },
    {
        key: 'MissingPosition', title: 'Players without a position', isPlayer: true,
        why: 'Set it in the player\'s edit window on the Players page. Most matches played first.', minor: true,
        detail: row => `${row.apps} app${row.apps === 1 ? '' : 's'} · ${row.available} avail · last ${formatDate(row.lastmatch)}`
    }
];

function MatchRow({ row, detail, selectable, selected, onToggle }) {
    return (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: 1, borderColor: 'divider', flexWrap: 'wrap', alignItems: 'center' }}>
            {selectable && <Checkbox size="small" checked={selected} onChange={onToggle} inputProps={{ 'aria-label': `Select ${row.opponentname} on ${formatDate(row.matchdate)}` }} sx={{ p: 0.5, mr: -1 }} />}
            <Box sx={{ minWidth: 0, flex: 1 }}>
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

// Missing video: tick matches that weren't filmed and mark them all at once (most old matches weren't)
function NoVideoList({ rows, onMarked }) {
    const [ selected, setSelected ] = React.useState(() => new Set());
    const [ saving, setSaving ] = React.useState(false);

    const allSelected = rows.length > 0 && selected.size === rows.length;
    const toggle = id => setSelected(previous => {
        const next = new Set(previous);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    const markSelected = async () => {
        setSaving(true);
        try {
            const MatchIds = [ ...selected ];
            await setMatchesNoVideo({ MatchIds, NoVideo: true });
            setSelected(new Set());
            onMarked(MatchIds);
        } catch {
            // The request's own error toast explains what went wrong
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', py: 1, borderBottom: 1, borderColor: 'divider', position: 'sticky', top: { xs: 56, sm: 64 }, bgcolor: 'background.paper', zIndex: 1 }}>
                <FormControlLabel
                    sx={{ ml: -0.25 }}
                    control={
                        <Checkbox
                            size="small"
                            checked={allSelected}
                            indeterminate={selected.size > 0 && !allSelected}
                            onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map(row => row.matchid)))}
                            sx={{ p: 0.5 }}
                        />
                    }
                    label={<Typography variant="body2">{selected.size ? `${selected.size} selected` : 'Select all'}</Typography>}
                />
                <Button size="small" variant="contained" disabled={!selected.size || saving} onClick={markSelected}>
                    {saving ? 'Saving…' : `Mark ${selected.size || ''} as no video recorded`.replace('  ', ' ')}
                </Button>
            </Box>

            {rows.map(row => <MatchRow key={row.matchid} row={row} selectable selected={selected.has(row.matchid)} onToggle={() => toggle(row.matchid)} />)}
        </>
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
                            {check.canMarkNoVideo
                                ? <NoVideoList rows={rows} onMarked={ids => setState(previous => ({ ...previous, data: { ...previous.data, [check.key]: rows.filter(row => !ids.includes(row.matchid)) } }))} />
                                : rows.map(row => <Row key={row.matchid || row.playerid} row={row} detail={check.detail} />)}
                        </AccordionDetails>
                    </Accordion>
                );
            })}
        </>
    );
}
