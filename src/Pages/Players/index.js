import React from 'react';
import { connect } from 'react-redux';
import { DeletePlayer, GetPlayers, InsertEditPlayer } from '../../Services/Actions';
import history from '../../history';
import { readInt, readQuery, scrollMemory, writeQuery } from '../../Utils/listState';

import { DataGrid } from '@mui/x-data-grid';
import { withMinWidths } from '../../Utils/gridColumns';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '../../Components/ResponsiveDialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import AddIcon from '@mui/icons-material/LibraryAdd';

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'America/New_York';

const formatDate = value => value ? dayjs(value).tz(TIMEZONE).format('MMM D, YYYY') : '';

// Sorting happens on the server (the list is paged), so only columns it knows how to sort are sortable
const columns = withMinWidths([
    { field: 'playerid', headerName: 'Id', width: 70, sortable: false },
    { field: 'playername', headerName: 'Player', flex: 2, minWidth: 150 },
    { field: 'playerposition', headerName: 'Position', flex: 1, minWidth: 100 },
    { field: 'apps', headerName: 'Apps', flex: 1, minWidth: 120, type: 'number' },
    { field: 'available', headerName: 'Avail', flex: 1, minWidth: 120, type: 'number' },
    { field: 'lastmatch', headerName: 'Last match', flex: 1, minWidth: 130, valueFormatter: formatDate },
    { field: 'playeremail', headerName: 'Email', flex: 1, minWidth: 180, sortable: false },
    { field: 'playerphone', headerName: 'Phone', flex: 1, sortable: false }
]);

const POSITIONS = [ 'GK', 'CB', 'FB', 'CM', 'FWD' ];
const DEFAULT_SORT = [ { field: 'playername', sort: 'asc' } ];
const MOST_MATCHES_SORT = [ { field: 'apps', sort: 'desc' } ];

// Search, position, sort and page are kept in the address bar, so Back and refresh bring them back
const DEFAULT_PAGE_SIZE = 100;
const QUERY_DEFAULTS = { page: 1, size: DEFAULT_PAGE_SIZE, sort: `${DEFAULT_SORT[0].field}.${DEFAULT_SORT[0].sort}` };
const SORTABLE = columns.filter(column => column.sortable !== false).map(column => column.field);

const stateFromQuery = () => {
    var query = readQuery();
    var [ field, sort ] = (query.sort || '').split('.');
    var PageSize = readInt(query.size, DEFAULT_PAGE_SIZE);

    return {
        // Data health links here with a player's name to search for
        SearchName: query.search ?? history.location.state?.search ?? '',
        PositionFilter: POSITIONS.includes(query.position) || query.position === 'None' ? query.position : '',
        SortModel: SORTABLE.includes(field) && (sort === 'asc' || sort === 'desc') ? [ { field, sort } ] : DEFAULT_SORT,
        PageNo: Math.max(readInt(query.page, 1) - 1, 0),
        PageSize: PageSize > 0 && PageSize <= 100 ? PageSize : DEFAULT_PAGE_SIZE
    };
};

const ShowEditPopup_Data_Init = { id: 0, playeremail: '', playername: '', playerphone: '', playerposition: '', delete_warning: false, matchingplayer_warning: false };

class Players extends React.Component {
    state = {
        Players: [],
        IsMoreResults: null,
        PageNo: 0,
        PageSize: 100,
        SearchName_Previous: '',
        SearchName: '',
        PositionFilter: '',
        SortModel: DEFAULT_SORT,
        SkipCheck: 0,
        TotalRecords: 0,

        ShowEditPopup: false,
        ShowEditPopup_Data: {},

        ...stateFromQuery()
    }
    
    componentDidMount() {
        this.scrollMemory = scrollMemory();
        this.onLoadPlayers({});
    }

    componentDidUpdate(prevProps, prevState) {
        var { PageNo, PageSize, PositionFilter, SearchName, SortModel } = this.state;
        if (PageNo !== prevState.PageNo || PageSize !== prevState.PageSize || PositionFilter !== prevState.PositionFilter || SearchName !== prevState.SearchName || SortModel !== prevState.SortModel) {
            var { field, sort } = SortModel[0] || DEFAULT_SORT[0];
            writeQuery({ search: SearchName, position: PositionFilter, sort: `${field}.${sort}`, page: PageNo + 1, size: PageSize }, QUERY_DEFAULTS);
        }
    }

    componentWillUnmount() {
        this.scrollMemory.stop();
    }

    onAddSameNamePlayer = () => {
        this.setState({ SkipCheck: 1 }, () => {
            this.onInsertEditPlayer();
        });
    }

    onChangeEmail = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.playeremail = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangeName = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.playername = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangeName_Search = event => {
        this.setState({ SearchName: event.target.value, SearchName_Previous: event.target.value, PageNo: 0 }, () => this.onLoadPlayers({}));
    }

    // Picking "No position" shows the most-played players first, the ones most worth filling in
    onChangePositionFilter = event => {
        const PositionFilter = event.target.value;
        const SortModel = PositionFilter === 'None' ? MOST_MATCHES_SORT : this.state.SortModel;
        this.setState({ PositionFilter, SortModel, PageNo: 0 }, () => this.onLoadPlayers({}));
    }

    onChangeSort = SortModel => {
        this.setState({ SortModel: SortModel.length ? SortModel : DEFAULT_SORT, PageNo: 0 }, () => this.onLoadPlayers({ page: 0 }));
    }

    onChangePosition = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.playerposition = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangePhone = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.playerphone = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onDeletePlayer = () => {
        this.props.DeletePlayer({ PlayerId: this.state.ShowEditPopup_Data.playerid }).then(() => {
            this.onToggleShowEditPopup({});
            this.onLoadPlayers({});
        });
    }

    onDeletePlayer_ShowWarning = () => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.delete_warning = true;
        this.setState({ ShowEditPopup_Data });
    }

    onInsertEditPlayer = event => {
        event.preventDefault();

        var { playerid: PlayerId, playeremail: PlayerEmail, playername: PlayerName, playerphone: PlayerPhone, playerposition: PlayerPosition } = this.state.ShowEditPopup_Data;
        var { SkipCheck } = this.state;

        this.props.InsertEditPlayer({ PlayerId, PlayerEmail, PlayerName, PlayerPhone, PlayerPosition, SkipCheck }).then(({ MatchingPlayer }) => {
            if (MatchingPlayer) this.onShowMatchingPlayerWarning();
            else {
                // this.onToggleShowEditPopup({});
                this.onResetPlayer();
                this.onLoadPlayers({});
            }
        });
    }

    onLoadPlayers = ({ page: PageNo, pageSize: PageSize }) => {
        var { PositionFilter: Position, SearchName, SortModel } = this.state;
        var { field: SortField, sort: SortDirection } = SortModel[0] || DEFAULT_SORT[0];
        PageNo = PageNo !== undefined ? PageNo : this.state.PageNo;
        PageSize = PageSize !== undefined ? PageSize : this.state.PageSize;

        // if (Increment) PageNo++;

        this.setState({ PageNo, PageSize }, () => {
            PageNo++;

            this.props.GetPlayers({ PageNo, PageSize, SearchName, Position, SortField, SortDirection }).then(({ Players, IsMoreResults, TotalRecords }) => {
                // Once the list has loaded, go back to where the page was scrolled (only when returning with Back)
                this.setState({ Players, IsMoreResults, TotalRecords }, () => this.scrollMemory.restore());
            });
        });
    }

    onResetPlayer = () => {
        var ShowEditPopup_Data = { ...ShowEditPopup_Data_Init };

        this.setState({ ShowEditPopup_Data, SkipCheck: 0 });
    }

    onShowMatchingPlayerWarning = () => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data, matchingplayer_warning: 1 };

        this.setState({ ShowEditPopup_Data });
    }

    onToggleShowEditPopup = ({ ShowEditPopup = false, ShowEditPopup_Data = {} }) => {
        if (!!ShowEditPopup) ShowEditPopup_Data = { ...ShowEditPopup_Data_Init, ...ShowEditPopup_Data };

        this.setState({ ShowEditPopup, ShowEditPopup_Data });
    }

    renderPlayersTable = () => {
        var { Players, PageNo, PageSize, SortModel, TotalRecords } = this.state;

        return (
            <DataGrid
                autoHeight
                rows={Players}
                columns={columns}
                getRowId={row => row.playerid}
                loading={this.props.TryingGetData}
                pagination
                paginationMode="server"
                rowCount={TotalRecords}
                
                paginationModel={{ page: PageNo, pageSize: PageSize }}
                pageSizeOptions={[ 10, 20 ]}
                onPaginationModelChange={({ page, pageSize }) => this.onLoadPlayers({ page, pageSize })}

                sortingMode="server"
                sortModel={SortModel}
                onSortModelChange={this.onChangeSort}

                onRowClick={({ row }) => this.onToggleShowEditPopup({ ShowEditPopup: true, ShowEditPopup_Data: row })}
            />
        );
    }

    renderEditPopup = () => {
        var { ShowEditPopup, ShowEditPopup_Data } = this.state;

        if (!ShowEditPopup) return null;

        if (!!ShowEditPopup_Data.matchingplayer_warning) {
            return (
                <React.Fragment>
                    <Dialog
                        maxWidth="md"
                        fullWidth={true}
                        open={ShowEditPopup}
                        onClose={this.onResetPlayer}
                    >
                        <DialogTitle>Matching player</DialogTitle>
    
                        <DialogContent>
                            <DialogContentText>Are you sure you want to add the player? There is already a player with the same name</DialogContentText>
                        </DialogContent>
    
                        <DialogActions>
                            <Button onClick={this.onResetPlayer}>Cancel</Button>
                            <Button variant="outlined" color="error" type="button" onClick={this.onAddSameNamePlayer}>Add</Button>
                        </DialogActions>
                    </Dialog>
                </React.Fragment>
            );
        }

        if (!!ShowEditPopup_Data.delete_warning) {
            return (
                <React.Fragment>
                    <Dialog
                        maxWidth="md"
                        fullWidth={true}
                        open={ShowEditPopup}
                        onClose={this.onToggleShowEditPopup}
                    >
                        <DialogTitle>Delete player</DialogTitle>
    
                        <DialogContent>
                            <DialogContentText>Are you sure you want to delete the player? You will not be able to undo this</DialogContentText>
                        </DialogContent>
    
                        <DialogActions>
                            <Button onClick={this.onToggleShowEditPopup}>Cancel</Button>
                            <Button variant="outlined" color="error" type="button" onClick={this.onDeletePlayer}>Delete</Button>
                        </DialogActions>
                    </Dialog>
                </React.Fragment>
            );
        }

        var IsEditing = !!+ShowEditPopup_Data.playerid;

        var Disabled = !ShowEditPopup_Data.playername;

        return (
            <React.Fragment>
                <Dialog
                    maxWidth="md"
                    fullWidth={true}
                    open={ShowEditPopup}
                    onClose={this.onToggleShowEditPopup}
                    PaperProps={{
                        component: 'form',
                        onSubmit: this.onInsertEditPlayer
                    }}
                >
                    <DialogTitle>{IsEditing ? 'Edit' : 'Insert'} Player</DialogTitle>

                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1, px: 3, pb: 1 }}>

                    {
                        !!IsEditing &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => history.push(`/players/${ShowEditPopup_Data.playerid}`)}
                        >
                            View player details
                        </Link>
                    }

                    {
                        !!IsEditing &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => window.open(`/players/${ShowEditPopup_Data.playerid}`, '_blank').focus()}
                        >
                            View player details in new tab
                        </Link>
                    }
                    </Box>

                    <DialogContent>
                        <DialogContentText>{IsEditing ? 'Edit' : 'Insert'} the player details here</DialogContentText>
                        <TextField
                            autoFocus
                            required
                            margin="dense"
                            id="playername"
                            name="playername"
                            label="Player name"
                            type="text"
                            fullWidth
                            variant="standard"
                            onChange={this.onChangeName}
                            value={ShowEditPopup_Data.playername}
                        />

                        <TextField
                            margin="dense"
                            id="playeremail"
                            name="playeremail"
                            label="Player email"
                            type="email"
                            fullWidth
                            variant="standard"
                            onChange={this.onChangeEmail}
                            value={ShowEditPopup_Data.playeremail}
                        />

                        <TextField
                            margin="dense"
                            id="playerphone"
                            name="playerphone"
                            label="Player phone"
                            type="phone"
                            fullWidth
                            variant="standard"
                            onChange={this.onChangePhone}
                            value={ShowEditPopup_Data.playerphone}
                        />

                        <TextField
                            select
                            margin="dense"
                            id="playerposition"
                            name="playerposition"
                            label="Position"
                            fullWidth
                            variant="standard"
                            onChange={this.onChangePosition}
                            value={ShowEditPopup_Data.playerposition || ''}
                        >
                            <MenuItem value=""><em>None</em></MenuItem>
                            {POSITIONS.map(position => <MenuItem key={position} value={position}>{position}</MenuItem>)}
                        </TextField>
                    </DialogContent>

                    <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, py: 1.5 }}>
                        {IsEditing && <Button variant="outlined" color="error" type="button" onClick={this.onDeletePlayer_ShowWarning} sx={{ mr: 'auto' }}>Delete</Button>}
                        <Button onClick={this.onToggleShowEditPopup}>Cancel</Button>
                        <Button variant="contained" color="primary" disabled={Disabled} type="submit">{IsEditing ? 'Save' : 'Insert'}</Button>
                    </DialogActions>
                </Dialog>
            </React.Fragment>
        );
    }

    renderSearchPlayer = () => {
        return (
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                <TextField
                    sx={{ width: { xs: '100%', sm: 320 } }}
                    label="Search by player name"
                    value={this.state.SearchName}
                    onChange={this.onChangeName_Search}
                />
                <TextField
                    select
                    sx={{ width: { xs: '100%', sm: 200 } }}
                    label="Position"
                    value={this.state.PositionFilter}
                    onChange={this.onChangePositionFilter}
                    SelectProps={{ displayEmpty: true }}
                    InputLabelProps={{ shrink: true }}
                >
                    <MenuItem value="">All positions</MenuItem>
                    <MenuItem value="None">No position</MenuItem>
                    {POSITIONS.map(position => <MenuItem key={position} value={position}>{position}</MenuItem>)}
                </TextField>
            </Box>
        );
    }

    render() {
        return (
            <>
                <Button
                    color="primary"
                    onClick={() => this.onToggleShowEditPopup({ ShowEditPopup: true })}
                    startIcon={<AddIcon />}
                    variant="contained"
                >
                    Add new player
                </Button>

                <Box sx={{ height: 20 }} />

                {this.renderSearchPlayer()}

                <Box sx={{ height: 20 }} />

                {this.renderPlayersTable()}

                {this.renderEditPopup()}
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

export default connect(mapStateToProps, { DeletePlayer, GetPlayers, InsertEditPlayer })(Players);