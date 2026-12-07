import React from 'react';
import { useParams } from 'react-router-dom';
import { DataGrid } from '@mui/x-data-grid';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import CssBaseline from '@mui/material/CssBaseline';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

import { getPublicRecap } from '../../Services/insightsApi';
import { withMinWidths } from '../../Utils/gridColumns';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'America/New_York';
const TEAM_LEVEL_LABELS = { First: 'First team', Second: 'Second team', '': 'All teams' };
const RESULT_COLORS = { WIN: 'success', TIE: 'default', LOSS: 'error' };

const playerColumns = withMinWidths([
    { field: 'playername', headerName: 'Player', flex: 2, minWidth: 150 },
    { field: 'apps', headerName: 'Apps', flex: 1 },
    { field: 'goals', headerName: 'Goals', flex: 1 },
    { field: 'assists', headerName: 'Assists', flex: 1 },
    { field: 'moms', headerName: 'MOM', flex: 1 }
]);

function Tile({ label, value }) {
    return (
        <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}>
            <Typography variant="h5" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
        </Paper>
    );
}

function Leaders({ title, players, field }) {
    const top = [ ...players ].filter(player => player[field] > 0).sort((a, b) => b[field] - a[field] || a.playername.localeCompare(b.playername)).slice(0, 5);
    if (!top.length) return null;

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" gutterBottom>{title}</Typography>
            {top.map((player, index) => (
                <Box key={player.playername} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, borderBottom: index < top.length - 1 ? 1 : 0, borderColor: 'divider' }}>
                    <Typography variant="body2" sx={{ fontWeight: index === 0 ? 500 : 400 }}>{player.playername}</Typography>
                    <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>{player[field]}</Typography>
                </Box>
            ))}
        </Paper>
    );
}

export default function SeasonRecap() {
    const { token } = useParams();
    const [ state, setState ] = React.useState({ loading: true, recap: null, error: null });

    React.useEffect(() => {
        getPublicRecap(token).then(
            recap => setState({ loading: false, recap, error: null }),
            error => setState({ loading: false, recap: null, error: error.response ? 'This recap link is no longer valid' : error.message })
        );
    }, [ token ]);

    React.useEffect(() => {
        if (state.recap) document.title = `${state.recap.SeasonName} recap`;
    }, [ state.recap ]);

    const { loading, recap, error } = state;

    return (
        <Box sx={{ bgcolor: 'grey.100', minHeight: '100vh', py: { xs: 2, sm: 4 } }}>
            <CssBaseline />
            <Container maxWidth="md">
                {loading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>}
                {error && <Alert severity="warning">{error}</Alert>}

                {recap && (() => {
                    const { Record, Results, Players } = recap;
                    const winPct = Record.Games ? Math.round((Record.Wins / Record.Games) * 100) : 0;
                    const biggestWin = [ ...Results ].sort((a, b) => (b.teamscore - b.opponentscore) - (a.teamscore - a.opponentscore))[0];

                    return (
                        <>
                            <Typography variant="overline" color="text.secondary">Season recap · {TEAM_LEVEL_LABELS[recap.TeamLevel] || 'All teams'}</Typography>
                            <Typography variant="h4" component="h1" sx={{ mb: 2 }}>{recap.SeasonName}</Typography>

                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(6, 1fr)' }, gap: 1.5, mb: 3 }}>
                                <Tile label="Played" value={Record.Games} />
                                <Tile label="Won" value={Record.Wins} />
                                <Tile label="Tied" value={Record.Ties} />
                                <Tile label="Lost" value={Record.Losses} />
                                <Tile label="Goals" value={`${Record.GoalsFor}–${Record.GoalsAgainst}`} />
                                <Tile label="Win %" value={`${winPct}%`} />
                            </Box>

                            {biggestWin && biggestWin.teamscore > biggestWin.opponentscore && (
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                                    Biggest win: {biggestWin.teamscore}–{biggestWin.opponentscore} against {biggestWin.opponentname}, {dayjs(biggestWin.matchdate).tz(TIMEZONE).format('MMM D')}.
                                </Typography>
                            )}

                            <Typography variant="h6" component="h2" gutterBottom>Leaders</Typography>
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mb: 3 }}>
                                <Leaders title="Goals" players={Players} field="goals" />
                                <Leaders title="Assists" players={Players} field="assists" />
                                <Leaders title="Man of the match" players={Players} field="moms" />
                                <Leaders title="Appearances" players={Players} field="apps" />
                            </Box>

                            <Typography variant="h6" component="h2" gutterBottom>Results</Typography>
                            <Paper variant="outlined" sx={{ mb: 3 }}>
                                {Results.map((result, index) => (
                                    <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1, borderBottom: index < Results.length - 1 ? 1 : 0, borderColor: 'divider' }}>
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography variant="body2" noWrap>{result.homeaway === 'Away' ? 'at' : 'vs'} {result.opponentname}</Typography>
                                            <Typography variant="caption" color="text.secondary" noWrap display="block">
                                                {dayjs(result.matchdate).tz(TIMEZONE).format('ddd MMM D')} · {result.competitionname}{recap.TeamLevel === '' ? ` · ${result.teamname}` : ''}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ textAlign: 'right' }}>
                                            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{result.teamscore}–{result.opponentscore}</Typography>
                                            {result.isforfeit && <Typography variant="caption" color="text.secondary" display="block">forfeit</Typography>}
                                            {result.pkteamscore !== null && <Typography variant="caption" color="text.secondary" display="block" sx={{ whiteSpace: 'nowrap' }}>{result.pkteamscore > result.pkopponentscore ? 'won' : 'lost'} {result.pkteamscore}–{result.pkopponentscore} pens</Typography>}
                                        </Box>
                                        <Chip size="small" label={result.matchresult.charAt(0)} color={RESULT_COLORS[result.matchresult] || 'default'} sx={{ minWidth: 32 }} />
                                    </Box>
                                ))}
                            </Paper>

                            <Typography variant="h6" component="h2" gutterBottom>Squad</Typography>
                            <DataGrid
                                autoHeight
                                rows={Players}
                                columns={playerColumns}
                                getRowId={row => row.playername}
                                density="compact"
                                hideFooterSelectedRowCount
                                initialState={{ sorting: { sortModel: [ { field: 'apps', sort: 'desc' } ] }, pagination: { paginationModel: { pageSize: 50 } } }}
                                pageSizeOptions={[ 50, 100 ]}
                                sx={{ bgcolor: 'background.paper' }}
                            />
                        </>
                    );
                })()}
            </Container>
        </Box>
    );
}
