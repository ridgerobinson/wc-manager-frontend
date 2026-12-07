import React from 'react';
import { DataGrid } from '@mui/x-data-grid';

import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import AssistNetwork from '../../Components/AssistNetwork';
import SeasonTrend from '../../Components/SeasonTrend';
import CollapsibleFilters from '../../Components/CollapsibleFilters';
import TeamLevelToggle, { getSavedTeamLevel } from '../../Components/TeamLevelToggle';
import { withMinWidths } from '../../Utils/gridColumns';
import { getAssistNetwork, getPlayerImpact, getRecapLink, getSeasonList, getSeasonTrend } from '../../Services/insightsApi';

const MIN_APPS_OPTIONS = [ 5, 10, 20, 40 ];

const formatSigned = (value, digits = 1) => value === null || value === undefined ? '' : `${value > 0 ? '+' : ''}${Number(value).toFixed(digits)}`;

// A small diverging bar: right and blue when the team does better with the player, left and red when worse
function DiffBar({ value, max, digits }) {
    const width = max ? Math.min(Math.abs(value) / max, 1) * 50 : 0;
    const positive = value >= 0;

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%', height: '100%' }}>
            <Box sx={{ position: 'relative', flex: 1, height: 10, minWidth: 60 }}>
                <Box sx={{ position: 'absolute', left: '50%', top: -2, bottom: -2, width: '1px', bgcolor: 'divider' }} />
                <Box sx={{
                    position: 'absolute', top: 0, bottom: 0, borderRadius: 0.5,
                    left: positive ? '50%' : `${50 - width}%`, width: `${width}%`,
                    bgcolor: positive ? 'primary.main' : 'error.main'
                }} />
            </Box>
            <Typography variant="body2" sx={{ width: 44, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatSigned(value, digits)}</Typography>
        </Box>
    );
}

function useAsync(load, deps) {
    const [ state, setState ] = React.useState({ loading: true, data: null, error: null });

    React.useEffect(() => {
        let cancelled = false;
        setState(previous => ({ ...previous, loading: true, error: null }));
        load().then(
            data => !cancelled && setState({ loading: false, data, error: null }),
            error => !cancelled && setState({ loading: false, data: null, error: error.message })
        );
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return state;
}

function Section({ title, subtitle, children }) {
    return (
        <Box component="section" sx={{ mb: { xs: 3, sm: 5 } }}>
            <Typography variant="h5">{title}</Typography>
            {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{subtitle}</Typography>}
            {children}
        </Box>
    );
}

const Loading = () => <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

function ShareRecap({ seasons }) {
    const [ season, setSeason ] = React.useState(null);
    const [ teamLevel, setTeamLevel ] = React.useState(getSavedTeamLevel());
    const [ link, setLink ] = React.useState('');
    const [ copied, setCopied ] = React.useState(false);
    const [ error, setError ] = React.useState('');

    React.useEffect(() => { if (!season && seasons.length) setSeason(seasons[0]); }, [ seasons, season ]);

    const createLink = async () => {
        setError(''); setCopied(false);
        try {
            const token = await getRecapLink({ SeasonId: season.seasonid, TeamLevel: teamLevel });
            setLink(`${window.location.origin}/recap/${token}`);
        } catch (e) {
            setError(e.message);
        }
    };

    const copy = async () => {
        await navigator.clipboard.writeText(link);
        setCopied(true);
    };

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                <Autocomplete
                    sx={{ minWidth: 220 }}
                    options={seasons}
                    value={season}
                    onChange={(event, value) => { setSeason(value); setLink(''); }}
                    getOptionLabel={option => option.seasonname}
                    isOptionEqualToValue={(option, value) => option.seasonid === value.seasonid}
                    renderInput={params => <TextField {...params} label="Season" size="small" />}
                />
                <TeamLevelToggle value={teamLevel} onChange={value => { setTeamLevel(value); setLink(''); }} />
                <Button variant="contained" onClick={createLink} disabled={!season}>Create link</Button>
            </Stack>

            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

            {link && (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }} alignItems={{ sm: 'center' }}>
                    <TextField size="small" value={link} fullWidth InputProps={{ readOnly: true }} onFocus={event => event.target.select()} />
                    <Button onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
                    <Button href={link} target="_blank" rel="noopener">Open</Button>
                </Stack>
            )}

            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
                Anyone with the link can see the season's results and player names and stats; no contact details. It can't be used to edit anything.
            </Typography>
        </Paper>
    );
}

export default function Insights() {
    const [ seasons, setSeasons ] = React.useState([]);
    const [ selectedSeasons, setSelectedSeasons ] = React.useState([]);
    const [ teamLevel, setTeamLevel ] = React.useState(getSavedTeamLevel());
    const [ hideFriendlies, setHideFriendlies ] = React.useState(true);
    const [ minApps, setMinApps ] = React.useState(10);

    React.useEffect(() => {
        getSeasonList().then(list => setSeasons([ ...list ].sort((a, b) => b.seasonid - a.seasonid))).catch(() => setSeasons([]));
    }, []);

    const filters = {
        SeasonIds: selectedSeasons.map(season => season.seasonid),
        TeamLevel: teamLevel,
        HideFriendlies: hideFriendlies ? 1 : 0
    };
    const filterKey = JSON.stringify(filters);

    // The trend always covers every season; the team and friendlies filters still apply
    const trendFilters = { TeamLevel: teamLevel, HideFriendlies: hideFriendlies ? 1 : 0 };
    const trend = useAsync(() => getSeasonTrend(trendFilters), [ JSON.stringify(trendFilters) ]);
    const network = useAsync(() => getAssistNetwork(filters), [ filterKey ]);
    const impact = useAsync(() => getPlayerImpact({ ...filters, MinApps: minApps }), [ filterKey, minApps ]);

    const impactRows = impact.data || [];
    const maxWinDiff = Math.max(1, ...impactRows.map(row => Math.abs(row.winpctdiff)));
    const maxGdDiff = Math.max(0.1, ...impactRows.map(row => Math.abs(row.gdpgdiff)));

    const impactColumns = withMinWidths([
        { field: 'playername', headerName: 'Player', flex: 2, minWidth: 150 },
        { field: 'gameswith', headerName: 'Apps', flex: 1 },
        { field: 'winpctwith', headerName: 'Win % with', flex: 1, minWidth: 110 },
        { field: 'winpctwithout', headerName: 'Win % without', flex: 1, minWidth: 125 },
        { field: 'winpctdiff', headerName: 'Win % difference', flex: 2, minWidth: 190, renderCell: params => <DiffBar value={params.value} max={maxWinDiff} digits={1} /> },
        { field: 'gdpgwith', headerName: 'GD/game with', flex: 1, minWidth: 120 },
        { field: 'gdpgwithout', headerName: 'GD/game without', flex: 1, minWidth: 140 },
        { field: 'gdpgdiff', headerName: 'GD/game difference', flex: 2, minWidth: 190, renderCell: params => <DiffBar value={params.value} max={maxGdDiff} digits={2} /> }
    ]);

    const activeFilterCount = (selectedSeasons.length ? 1 : 0) + (teamLevel ? 1 : 0) + (hideFriendlies ? 0 : 1);

    return (
        <>
            <CollapsibleFilters activeCount={activeFilterCount}>
                <Stack spacing={2}>
                    <Autocomplete
                        multiple
                        options={seasons}
                        value={selectedSeasons}
                        onChange={(event, value) => setSelectedSeasons(value)}
                        getOptionLabel={option => option.seasonname}
                        isOptionEqualToValue={(option, value) => option.seasonid === value.seasonid}
                        renderInput={params => <TextField {...params} label="Seasons (all if empty)" sx={{ bgcolor: 'background.paper' }} />}
                    />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                        <TeamLevelToggle value={teamLevel} onChange={setTeamLevel} />
                        <FormControlLabel control={<Switch checked={hideFriendlies} onChange={event => setHideFriendlies(event.target.checked)} />} label="Hide friendlies" />
                    </Stack>
                </Stack>
            </CollapsibleFilters>

            <Box sx={{ height: { xs: 16, sm: 24 } }} />

            <Section title="Season trend" subtitle="Every season, whatever seasons are picked above. The team and friendlies filters apply.">
                {trend.loading ? <Loading /> : trend.error ? <Alert severity="error">{trend.error}</Alert> : <SeasonTrend seasons={trend.data} />}
            </Section>

            <Section title="Assist network" subtitle="Who sets up whom.">
                {network.loading ? <Loading /> : network.error ? <Alert severity="error">{network.error}</Alert> : <AssistNetwork data={network.data} />}
            </Section>

            <Section title="Impact on results" subtitle="How the team does when each player plays, against matches they missed. Only matches with a squad recorded count. It shows a link, not the cause: who else played and the opposition matter too.">
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: 'wrap' }}>
                    <Typography variant="body2" color="text.secondary">Minimum apps</Typography>
                    {MIN_APPS_OPTIONS.map(option => (
                        <Button key={option} size="small" variant={option === minApps ? 'contained' : 'outlined'} onClick={() => setMinApps(option)}>{option}</Button>
                    ))}
                </Stack>
                {impact.error ? <Alert severity="error">{impact.error}</Alert> : (
                    <DataGrid
                        autoHeight
                        rows={impactRows}
                        columns={impactColumns}
                        loading={impact.loading}
                        getRowId={row => row.playerid}
                        initialState={{
                            sorting: { sortModel: [ { field: 'winpctdiff', sort: 'desc' } ] },
                            pagination: { paginationModel: { pageSize: 25 } }
                        }}
                        pageSizeOptions={[ 25, 50, 100 ]}
                        onRowClick={({ row }) => window.open(`/players/${row.playerid}`, '_blank')}
                    />
                )}
            </Section>

            <Section title="Share a season recap" subtitle="A read-only page with the season's results and leaders, for the squad.">
                <ShareRecap seasons={seasons} />
            </Section>
        </>
    );
}
