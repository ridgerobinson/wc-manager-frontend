import React from 'react';
import { formatMatchResult } from '../../Utils/matchResult';
import { connect } from 'react-redux';
import { useParams } from 'react-router-dom';
import history from '../../history';
import { GetPlayerDetails } from '../../Services/Actions';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { DataGrid } from '@mui/x-data-grid';
import PlayerForm from '../../Components/PlayerForm';
import RecordCard from '../../Components/RecordCard';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { withMinWidths } from '../../Utils/gridColumns';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'America/New_York';

const MatchStatsTable_columns = withMinWidths([
    { field: 'eventname', headerName: 'Event', flex: 3, minWidth: 160 },
    { field: 'matchdate', headerName: 'Match Date', flex: 2, minWidth: 170,
        valueFormatter: value => {
            // Check if value is valid to avoid errors
            if (!value) return '';
            return dayjs(value).tz(TIMEZONE).format('YYYY/MM/DD hh:mm A');
        }
    },
    { field: 'opponentname', headerName: 'Opponent', flex: 2 },
    { field: 'locationname', headerName: 'Location', flex: 2 },
    { field: 'score', headerName: 'Score', flex: 1 },
    { field: 'matchresult', headerName: 'Result', flex: 1, minWidth: 110, valueFormatter: (value, row) => formatMatchResult(value, row) },
    { field: 'goals', headerName: 'Goals', flex: 1 },
    { field: 'assists', headerName: 'Assists', flex: 1 },
    {
        field: 'starter', headerName: 'Started', flex: 1,
        valueGetter: (value, row) => !!row.trackstarts ? row.starter : 'n/a'
    },
    { field: 'captain', headerName: 'Captain', flex: 1 },
    { field: 'mom', headerName: 'MOM', flex: 1 }
]);

const playerStatsColumns = withMinWidths([
    { field: 'gamesplayed', headerName: 'Apps', description: 'Appearances: started or came on as a sub', flex: 1 },
    { field: 'available', headerName: 'Avail', description: 'Named in the squad, whether used or not', flex: 1 },
    { field: 'goals', headerName: 'Goals', flex: 1 },
    { field: 'assists', headerName: 'Assists', flex: 1 },
    { field: 'goalcontributions', headerName: 'GC', flex: 1 },
    { field: 'goalcontributionspg', headerName: 'GC PG', flex: 1 },
    { field: 'moms', headerName: 'MOM', flex: 1 },
    { field: 'captains', headerName: 'Capt', flex: 1 }
]);

function PlayerDetailWrapper(props) {
    const params = useParams();
    return <PlayerDetail PlayerId={params.PlayerId} {...props} />;
}

class PlayerDetail extends React.Component {
    state = {
        Loading: true,

        MatchStats: [],
        OverallStats: [],
        PlayerDetails: {}
    }
    
    componentDidMount() {
        var { PlayerId } = this.props;
        PlayerId = +PlayerId;

        if (!PlayerId) history.push('/players');

        this.onLoadPlayerDetails();
    }

    onLoadPlayerDetails = () => {
        var { PlayerId } = this.props;
        PlayerId = +PlayerId;

        this.setState({ Loading: true }, () => {
            this.props.GetPlayerDetails({ PlayerId }).then(({ MatchStats, OverallStats, PlayerDetails }) => {
                this.setState({ Loading: false, MatchStats, OverallStats, PlayerDetails });
            });
        });
    }

    renderLoading = () => {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <CircularProgress />
            </Box>
        );
    }

    renderMatchStats = () => {
        return (
            <DataGrid
                autoHeight
                rows={this.state.MatchStats}
                columns={MatchStatsTable_columns}
                hideFooterSelectedRowCount
                getRowId={row => row.matchid}
                // loading={this.props.TryingGetData}
                // pagination
                // paginationMode="server"
                // rowCount={TotalRecords}

                // pageSize={PageSize}
                // rowsPerPageOptions={[ 10, 20 ]}
                // page={PageNo}
                // onPageChange={page => this.onLoadPastMatches({ page })}
                // onPageSizeChange={pageSize => this.onLoadPastMatches({ pageSize })}

                onRowClick={({ row }) => window.open(`/matches/${row.matchid}`, '_blank').focus()}
            />
        );
    }

    renderOverallStats = () => {
        return (
            <RecordCard
                minColumnWidth={80}
                rows={this.state.OverallStats}
                columns={playerStatsColumns}
                getRowId={row => row.playerid}
                loading={this.props.TryingGetData}
                hideFooter
            />
        );
    }

    renderPlayerHeader = () => {
        var { playername, position, playeremail, playerphone } = this.state.PlayerDetails;

        var Details = [
            { label: 'Position', value: position },
            { label: 'Email', value: playeremail },
            { label: 'Phone', value: playerphone }
        ].filter(({ value }) => !!value);

        return (
            <Paper variant="outlined" sx={{ p: 2 }}>
                <Typography variant="h5">{playername}</Typography>

                {
                    Details.length > 0 &&
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 1, mt: 1 }}>
                        {Details.map(({ label, value }) => (
                            <Box key={label} sx={{ minWidth: 0 }}>
                                <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                                <Typography sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
                            </Box>
                        ))}
                    </Box>
                }
            </Paper>
        );
    }

    render() {
        if (this.state.Loading) return this.renderLoading();

        return (
            <>
                {this.renderPlayerHeader()}

                <Box sx={{ height: { xs: 24, sm: 40 } }} />

                <Typography variant="h5" gutterBottom>Overall Stats</Typography>

                {this.renderOverallStats()}

                <Box sx={{ height: { xs: 24, sm: 40 } }} />

                <PlayerForm matches={this.state.MatchStats} />

                <Typography variant="h5" gutterBottom>Matches ({this.state.MatchStats.length})</Typography>

                {this.renderMatchStats()}
            </>
        )
    }
}

const mapStateToProps = state => {
    return {
        TryingGetData: state.Regular.TryingGetData,
        TryingGetDataError: state.Regular.TryingGetDataError
    }
}

export default connect(mapStateToProps, { GetPlayerDetails })(PlayerDetailWrapper);