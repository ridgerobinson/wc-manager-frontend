import React from 'react';
import { formatMatchResult, shootoutToSave } from '../../Utils/matchResult';
import { connect } from 'react-redux';
import history from '../../history';
import { DeleteMatch, DeleteMatchVideo, GetCompetitions, GetEvents, GetLocations, GetMatchDetails, GetMatches, GetMatchStatuses, GetMatchTypes, GetSeasons, GetTeams, InsertEditMatch, InsertEditMatchVideo } from '../../Services/Actions';
import { setMatchesNoVideo } from '../../Services/insightsApi';
import { readIds, readInt, readQuery, scrollMemory, writeQuery } from '../../Utils/listState';

import Calendar from '../../Components/Calendar';
import MatchVideos from '../../Components/MatchVideos';
import CollapsibleFilters from '../../Components/CollapsibleFilters';
import TeamLevelToggle, { getSavedTeamLevel } from '../../Components/TeamLevelToggle';
import ScoreInput from '../../Components/ScoreInput';
import { withMinWidths } from '../../Utils/gridColumns';

import { DataGrid } from '@mui/x-data-grid';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import Dialog from '../../Components/ResponsiveDialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import AddIcon from '@mui/icons-material/LibraryAdd';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ListIcon from '@mui/icons-material/List';
import SearchIcon from '@mui/icons-material/Search';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import Badge from '@mui/material/Badge';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

dayjs.extend(utc);
dayjs.extend(timezone);

const TIMEZONE = 'America/New_York';

const COMPLETED_STATUS_ID = 2; // only played matches can be missing a video (same rule as Data health)

// Video icon: with one link it opens the video; with several it opens the match page, where they're all shown.
// With no link: a grey crossed-out camera if it was marked as not filmed (any status, e.g. a forfeit), or a
// camera with an hourglass on a played match, meaning a video is still to be added (clicking the row opens
// the popup, where one can be added).
function VideoCell({ row }) {
    const count = +row.videocount || 0;
    if (!count) {
        if (row.novideo) {
            return (
                <Tooltip title="No video recorded">
                    <VideocamOffIcon fontSize="small" aria-label="No video recorded" sx={{ color: 'text.disabled', verticalAlign: 'middle' }} />
                </Tooltip>
            );
        }

        if (+row.matchstatusid !== COMPLETED_STATUS_ID) return null;

        return (
            <Tooltip title="Video still to be added">
                <Box component="span" role="img" aria-label="Video still to be added" sx={{ position: 'relative', display: 'inline-flex', verticalAlign: 'middle' }}>
                    <VideocamOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                    <HourglassTopIcon sx={{ position: 'absolute', right: -6, bottom: -4, fontSize: 13, color: 'warning.main', bgcolor: 'background.paper', borderRadius: '50%' }} />
                </Box>
            </Tooltip>
        );
    }

    const single = count === 1;
    const stop = event => event.stopPropagation(); // the row click opens the edit window

    return (
        <Tooltip title={single ? 'Watch video' : `${count} videos`}>
            <IconButton
                size="small"
                color="primary"
                aria-label={single ? 'Watch video (opens in a new tab)' : `See ${count} videos`}
                {...(single
                    ? { component: 'a', href: row.firstvideourl, target: '_blank', rel: 'noopener noreferrer', onClick: stop }
                    : { onClick: event => { stop(event); history.push(`/matches/${row.matchid}`); } })}
            >
                <Badge badgeContent={single ? 0 : count} color="primary" max={99} sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16, px: 0.5 } }}>
                    <VideocamIcon fontSize="small" />
                </Badge>
            </IconButton>
        </Tooltip>
    );
}

const pastMatchesColumns = withMinWidths([
    // { field: 'matchid', headerName: 'Id', width: 70 },
    { field: 'eventname', headerName: 'Event', flex: 3, minWidth: 160 },
    { field: 'matchdate', headerName: 'Match Date', flex: 2, minWidth: 190,
        valueFormatter: value => {
            // Check if value is valid to avoid errors
            if (!value) return '';
            return dayjs(value).tz(TIMEZONE).format('ddd MMM D, YYYY h:mm A');
        }
    },
    { field: 'opponentname', headerName: 'Opponent', flex: 1, minWidth: 130 },
    // { field: 'homeawayname', headerName: 'Home/Away', flex: 1 },
    { field: 'locationname', headerName: 'Location', flex: 1, minWidth: 130 },
    // { field: 'matchstatusname', headerName: 'Match Status', flex: 1 },
    // { field: 'matchtypename', headerName: 'Match Type', flex: 1 },
    { field: 'score', headerName: 'Score', flex: 1 },
    { field: 'matchresult', headerName: 'Result', flex: 1, minWidth: 110, valueFormatter: (value, row) => formatMatchResult(value, row) },
    { field: 'hasroster', headerName: 'Roster'
        // valueFormatter: value => {
        //     if (!value) return 0;
        // }
    },
    { field: 'hasstats', headerName: 'Stats' },
    { field: 'videocount', headerName: 'Video', width: 80, minWidth: 80, sortable: false, align: 'center', headerAlign: 'center', renderCell: ({ row }) => <VideoCell row={row} /> }
]);

const futureMatchesColumns = withMinWidths([
    { field: 'eventname', headerName: 'Event', flex: 3, minWidth: 160 },
    { field: 'matchdate', headerName: 'Match Date', flex: 1, minWidth: 190,
        valueFormatter: value => {
            // Check if value is valid to avoid errors
            if (!value) return '';
            return dayjs(value).tz(TIMEZONE).format('ddd MMM D, YYYY h:mm A');
        }
    },
    { field: 'opponentname', headerName: 'Opponent', flex: 1, minWidth: 130 },
    { field: 'locationname', headerName: 'Location', flex: 1, minWidth: 130 }
]);

const postponedMatchesColumns = withMinWidths([
    { field: 'eventname', headerName: 'Event', flex: 3, minWidth: 160 },
    { field: 'matchdate', headerName: 'Original Date', flex: 2, minWidth: 190,
        valueFormatter: value => {
            // Check if value is valid to avoid errors
            if (!value) return '';
            return dayjs(value).tz(TIMEZONE).format('ddd MMM D, YYYY h:mm A');
        }
    },
    { field: 'opponentname', headerName: 'Opponent', flex: 1, minWidth: 130 },
    { field: 'locationname', headerName: 'Location', flex: 1, minWidth: 130 }
]);

const ShowEditPopup_Data_Init = { matchid: 0, eventid: 0, eventname: '', gamenotes: '', matchdate: dayjs(), opponentid: 0, opponentname: '', homeawayid: 0, homeawayname: '', locationid: 0, locationname: '', matchtypeid: 0, matchtypename: '', matchstatusid: 0, matchstatusname: '', teamscore: '', opponentscore: '', pkteamscore: '', pkopponentscore: '', trackstarts: 0, delete_warning: false, last_added_match_id: 0 };
const FILTERS_INIT = { Competitions: [], EndDate: dayjs().endOf('month').endOf('week').tz(TIMEZONE).format('YYYY-MM-DD'), Events: [], Search: '', Seasons: [], StartDate: dayjs().startOf('month').startOf('week').tz(TIMEZONE).format('YYYY-MM-DD'), TeamsOpponents: [], Teams: [], VideoStatus: '' };

// Video filter (the server knows the same keys); labels match the video column's icons
const VIDEO_STATUS_OPTIONS = [
    { value: 'HasVideo', label: 'Has video' },
    { value: 'Missing', label: 'Video still to be added' },
    { value: 'NotRecorded', label: 'No video recorded' }
];
const SEARCH_DELAY_MS = 350; // wait for a pause in typing before searching

// Filters, paging and view are kept in the address bar (ids only), so Back and refresh bring them back.
// Each filter: query key, Filters key, the id and name fields of its options.
const FILTER_PARAMS = [
    { param: 'competitions', key: 'Competitions', id: 'competitionid', name: 'competitionname' },
    { param: 'events', key: 'Events', id: 'eventid', name: 'eventname' },
    { param: 'seasons', key: 'Seasons', id: 'seasonid', name: 'seasonname' },
    { param: 'opponents', key: 'TeamsOpponents', id: 'teamid', name: 'teamname' },
    { param: 'teams', key: 'Teams', id: 'teamid', name: 'teamname' }
];
// Each table: state key and the query keys for its page (1-based in the address) and page size
const TABLE_PARAMS = [
    { key: 'FutureMatches', page: 'futurePage', size: 'futureSize' },
    { key: 'PastMatches', page: 'pastPage', size: 'pastSize' },
    { key: 'PostponedMatches', page: 'postponedPage', size: 'postponedSize' }
];
const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [ 10, 20 ];

// Starting state from the address bar. Filters start as id-only placeholders; their names are looked up after.
const stateFromQuery = () => {
    var query = readQuery();
    var Filters = { ...FILTERS_INIT };
    FILTER_PARAMS.forEach(({ param, key, id, name }) => {
        Filters[key] = readIds(query[param]).map(value => ({ [id]: value, [name]: '…' }));
    });
    Filters.Search = (query.q || '').trim();
    Filters.VideoStatus = VIDEO_STATUS_OPTIONS.some(({ value }) => value === query.video) ? query.video : '';

    var tables = {};
    TABLE_PARAMS.forEach(({ key, page, size }) => {
        var PageSize = readInt(query[size], DEFAULT_PAGE_SIZE);
        tables[key] = {
            Matches: [],
            IsMoreResults: null,
            PageNo: Math.max(readInt(query[page], 1) - 1, 0),
            PageSize: PAGE_SIZE_OPTIONS.includes(PageSize) ? PageSize : DEFAULT_PAGE_SIZE,
            TotalRecords: 0
        };
    });

    return { CalendarType: query.view === 'calendar' ? 'Calendar' : 'List', Filters, SearchText: Filters.Search, ...tables };
};

const queryFromState = state => {
    var params = { view: state.CalendarType === 'Calendar' ? 'calendar' : '' };
    FILTER_PARAMS.forEach(({ param, key, id }) => { params[param] = state.Filters[key].map(option => option[id]); });
    params.q = state.Filters.Search;
    params.video = state.Filters.VideoStatus;
    TABLE_PARAMS.forEach(({ key, page, size }) => {
        params[page] = state[key].PageNo + 1;
        params[size] = state[key].PageSize;
    });
    return params;
};

const QUERY_DEFAULTS = TABLE_PARAMS.reduce((defaults, { page, size }) => ({ ...defaults, [page]: 1, [size]: DEFAULT_PAGE_SIZE }), {});

const PopupVideos_Init = { Loaded: false, MatchId: 0, NoVideo: false, Videos: [] };

class Matches extends React.Component {
    state = {
        CalendarType: 'List', // opens in list view unless the address says calendar; the calendar is one click away
        TeamLevel: getSavedTeamLevel(),
        CalendarMatches: {
            Matches: [],
            TotalRecords: 0
        },
        FutureMatches: {
            Matches: [],
            IsMoreResults: null,
            PageNo: 0,
            PageSize: 10,
            TotalRecords: 0
        },
        PastMatches: {
            Matches: [],
            IsMoreResults: null,
            PageNo: 0,
            PageSize: 10,
            TotalRecords: 0
        },
        PostponedMatches: {
            Matches: [],
            IsMoreResults: null,
            PageNo: 0,
            PageSize: 10,
            TotalRecords: 0
        },

        ShowEditPopup: false,
        ShowEditPopup_Data: {},

        // Video links of the match open in the edit popup (loaded when it opens)
        PopupVideos: { ...PopupVideos_Init },

        
        AutocompleteData_Competitions: {
            Competitions: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_Events: {
            Events: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_Filters_Events: {
            IsOpen: false
        },
        AutocompleteData_HomeAway: {
            HomeAway: [{ homeawayid: 1, homeawayname: 'Home' }, { homeawayid: 2, homeawayname: 'Away' }, { homeawayid: 3, homeawayname: 'Neutral' }],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_Locations: {
            Locations: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_MatchStatuses: {
            MatchStatuses: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_MatchTypes: {
            MatchTypes: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_MyTeams: {
            Teams: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_Opponents: {
            Opponents: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_Seasons: {
            Seasons: [],
            IsOpen: false,
            Loading: false
        },
        AutocompleteData_TeamsOpponents: {
            Teams: [],
            IsOpen: false,
            Loading: false
        },

        Filters: { ...FILTERS_INIT },

        ...stateFromQuery()
    }
    
    componentDidMount() {
        this.scrollMemory = scrollMemory();
        this.onLoadAllMatches({});
        this.onLoadFilterNames();
    }

    componentDidUpdate(prevProps, prevState) {
        var { CalendarType, Filters, FutureMatches, PastMatches, PostponedMatches } = this.state;
        var changed = CalendarType !== prevState.CalendarType || Filters !== prevState.Filters
            || TABLE_PARAMS.some(({ key }) => this.state[key].PageNo !== prevState[key].PageNo || this.state[key].PageSize !== prevState[key].PageSize);

        if (changed) writeQuery(queryFromState(this.state), QUERY_DEFAULTS);

        // Once the lists have loaded, go back to where the page was scrolled (only when returning with Back)
        var loaded = CalendarType === 'Calendar' || [ FutureMatches, PastMatches, PostponedMatches ].every(table => table.Loading === false);
        if (loaded) this.scrollMemory.restore();
    }

    componentWillUnmount() {
        clearTimeout(this.searchTimer);
        this.scrollMemory.stop();
        this.PopupVideos_MatchId = 0;
    }

    // Filters from the address bar only have ids; fetch the option lists to show their names
    onLoadFilterNames = () => {
        var loaders = {
            Competitions: () => this.props.GetCompetitions({ GetAll: true }).then(({ Competitions }) => ({ options: Competitions, list: 'AutocompleteData_Competitions', listKey: 'Competitions' })),
            Events: () => this.props.GetEvents({ GetAll: true }).then(({ Events }) => ({ options: Events, list: 'AutocompleteData_Events', listKey: 'Events' })),
            Seasons: () => this.props.GetSeasons({ GetAll: true }).then(({ Seasons }) => ({ options: Seasons, list: 'AutocompleteData_Seasons', listKey: 'Seasons' })),
            TeamsOpponents: () => this.props.GetTeams({ GetAll: true }).then(({ Teams }) => ({ options: Teams, list: 'AutocompleteData_TeamsOpponents', listKey: 'Teams' })),
            Teams: () => this.props.GetTeams({ GetAll: true, MyClub: 1 }).then(({ Teams }) => ({ options: Teams, list: 'AutocompleteData_MyTeams', listKey: 'Teams' }))
        };

        FILTER_PARAMS.forEach(({ key, id }) => {
            if (!this.state.Filters[key].length) return;

            loaders[key]().then(({ options = [], list, listKey }) => {
                if (!options.length) return;
                // Keep whatever was picked meanwhile; only swap placeholders for the real options
                var Filters = { ...this.state.Filters };
                Filters[key] = Filters[key].map(selected => options.find(option => option[id] === selected[id]) || selected);
                this.setState({ Filters, [list]: { ...this.state[list], [listKey]: [ ...options ] } });
            });
        });
    }

    // Video links for the match open in the popup. A refresh keeps showing the current links until the new ones arrive.
    onLoadPopupVideos = MatchId => {
        this.PopupVideos_MatchId = MatchId;
        if (this.state.PopupVideos.MatchId !== MatchId) this.setState({ PopupVideos: { ...PopupVideos_Init, MatchId } });

        // A failed refresh keeps the links already shown; only a failed first load says so
        var onFailed = () => this.setState({ PopupVideos: { ...this.state.PopupVideos, Failed: !this.state.PopupVideos.Loaded } });

        this.props.GetMatchDetails({ MatchId }).then(({ MatchDetails, MatchVideos }) => {
            if (this.PopupVideos_MatchId !== MatchId) return; // popup closed or moved to another match meanwhile
            if (!MatchDetails) return onFailed();
            this.setState({ PopupVideos: { Loaded: true, MatchId, NoVideo: !!MatchDetails.novideo, Videos: MatchVideos || [] } });
        }).catch(() => { if (this.PopupVideos_MatchId === MatchId) onFailed(); });
    }

    onChangePopupVideos = () => {
        this.onLoadPopupVideos(this.state.PopupVideos.MatchId);
        this.onLoadAllMatches(); // the lists show a video icon per match
    }

    onChangePopupNoVideo = NoVideo => {
        var { MatchId, NoVideo: Previous } = this.state.PopupVideos;
        this.setState({ PopupVideos: { ...this.state.PopupVideos, NoVideo } });

        // Put the box back if the save fails (the request shows its own error)
        // On success, reload the lists so the match's video icon changes
        setMatchesNoVideo({ MatchIds: [ MatchId ], NoVideo }).then(() => this.onLoadAllMatches(), () => {
            if (this.state.PopupVideos.MatchId === MatchId) this.setState({ PopupVideos: { ...this.state.PopupVideos, NoVideo: Previous } });
        });
    }

    onChangeDates_Calendar = ({ end, start }) => {
        var Filters = { ...this.state.Filters };
        Filters.StartDate = start;
        Filters.EndDate = end;

        this.setState({ Filters }, () => {
            this.onLoadCalendarMatches()
        })
    }

    onChangeEvent = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.eventid = !!newValue ? newValue.eventid : 0;
        ShowEditPopup_Data.eventname = !!newValue ? newValue.eventname : '';

        this.setState({ ShowEditPopup_Data });
    }

    // Any filter change starts every table back on its first page, since the results are different
    onChangeFilters = Filters => {
        var firstPage = key => ({ ...this.state[key], PageNo: 0 });
        this.setState({ Filters, FutureMatches: firstPage('FutureMatches'), PastMatches: firstPage('PastMatches'), PostponedMatches: firstPage('PostponedMatches') }, () => this.onLoadAllMatches());
    }

    onChangeFilters_VideoStatus = event => {
        this.onChangeFilters({ ...this.state.Filters, VideoStatus: event.target.value });
    }

    // The box updates as you type; the search runs once typing pauses
    onChangeSearchText = event => {
        var SearchText = event.target.value;
        this.setState({ SearchText });

        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            var Search = SearchText.trim();
            if (Search !== this.state.Filters.Search) this.onChangeFilters({ ...this.state.Filters, Search });
        }, SEARCH_DELAY_MS);
    }

    // What every list request sends for the current filters
    getFilterParams = () => {
        var { Competitions, Events, Search, Seasons, Teams, TeamsOpponents, VideoStatus } = this.state.Filters;

        return {
            CompetitionIds: Competitions.map(({ competitionid }) => competitionid),
            EventIds: Events.map(({ eventid }) => eventid),
            OpponentIds: TeamsOpponents.map(({ teamid }) => teamid),
            Search,
            SeasonIds: Seasons.map(({ seasonid }) => seasonid),
            TeamIds: Teams.map(({ teamid }) => teamid),
            TeamLevel: this.state.TeamLevel,
            VideoStatus
        };
    }

    onChangeFilters_Competitions = Competitions => {
        var Filters = { ...this.state.Filters };
        Filters.Competitions = [ ...Competitions.sort((a, b) => {
            if (a.competitionname < b.competitionname) return -1;
            if (a.competitionname > b.competitionname) return 1;
            return 0;
        }) ];

        this.onChangeFilters(Filters);
    }

    onChangeFilters_Events = Events => {
        var Filters = { ...this.state.Filters };
        Filters.Events = [ ...Events.sort((a, b) => {
            if (a.eventname < b.eventname) return -1;
            if (a.eventname > b.eventname) return 1;
            return 0;
        }) ];

        this.onChangeFilters(Filters);
    }

    onChangeFilters_MyTeams = Teams => {
        var Filters = { ...this.state.Filters };
        Filters.Teams = [ ...Teams.sort((a, b) => {
            if (a.teamname < b.teamname) return -1;
            if (a.teamname > b.teamname) return 1;
            return 0;
        }) ];

        this.onChangeFilters(Filters);
    }

    onChangeFilters_Seasons = Seasons => {
        var Filters = { ...this.state.Filters };
        Filters.Seasons = [ ...Seasons.sort((a, b) => {
            if (a.seasonname < b.seasonname) return -1;
            if (a.seasonname > b.seasonname) return 1;
            return 0;
        }) ];

        this.onChangeFilters(Filters);
    }

    onChangeFilters_TeamsOpponents = TeamsOpponents => {
        var Filters = { ...this.state.Filters };
        Filters.TeamsOpponents = [ ...TeamsOpponents.sort((a, b) => {
            if (a.teamname < b.teamname) return -1;
            if (a.teamname > b.teamname) return 1;
            return 0;
        }) ];

        this.onChangeFilters(Filters);
    }

    onChangeGameNotes = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.gamenotes = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangeHomeAway = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.homeawayid = !!newValue ? newValue.homeawayid : 0;
        ShowEditPopup_Data.homeawayname = !!newValue ? newValue.homeawayname : '';

        this.setState({ ShowEditPopup_Data });
    }

    onChangeLocation = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.locationid = !!newValue ? newValue.locationid : 0;
        ShowEditPopup_Data.locationname = !!newValue ? newValue.locationname : '';

        this.setState({ ShowEditPopup_Data });
    }

    onChangeMatchDate = newDateTime => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.matchdate = newDateTime;
        this.setState({ ShowEditPopup_Data });
    }

    onChangeMatchStatus = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.matchstatusid = !!newValue ? newValue.matchstatusid : 0;
        ShowEditPopup_Data.matchstatusname = !!newValue ? newValue.matchstatusname : '';

        this.setState({ ShowEditPopup_Data });
    }

    onChangeMatchType = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.matchtypeid = !!newValue ? newValue.matchtypeid : 0;
        ShowEditPopup_Data.matchtypename = !!newValue ? newValue.matchtypename : '';

        this.setState({ ShowEditPopup_Data });
    }

    onChangeOpponent = newValue => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };

        ShowEditPopup_Data.opponentid = !!newValue ? newValue.teamid : 0;
        ShowEditPopup_Data.opponentname = !!newValue ? newValue.teamname : '';

        this.setState({ ShowEditPopup_Data });
    }

    onChangeOpponentScore = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.opponentscore = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangePkTeamScore = event => {
        this.setState({ ShowEditPopup_Data: { ...this.state.ShowEditPopup_Data, pkteamscore: event.target.value } });
    }

    onChangePkOpponentScore = event => {
        this.setState({ ShowEditPopup_Data: { ...this.state.ShowEditPopup_Data, pkopponentscore: event.target.value } });
    }

    onChangeTeamScore = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.teamscore = event.target.value;
        this.setState({ ShowEditPopup_Data });
    }

    onChangeTrackStarts = event => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.trackstarts = +event.target.checked;
        this.setState({ ShowEditPopup_Data });
    }

    onDeleteMatch = () => {
        this.props.DeleteMatch({ MatchId: this.state.ShowEditPopup_Data.matchid }).then(() => {
            this.onToggleShowEditPopup({});
            this.onLoadAllMatches({});
        });
    }

    onDeleteMatch_ShowWarning = () => {
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data };
        ShowEditPopup_Data.delete_warning = true;
        this.setState({ ShowEditPopup_Data });
    }

    onInsertEditMatch = event => {
        event.preventDefault();

        var { matchid: MatchId, eventid: EventId, gamenotes: GameNotes, matchdate: MatchDate, locationid: LocationId, opponentid: OpponentId, homeawayname: HomeAway, matchtypeid: MatchTypeId, matchstatusid: MatchStatusId, teamscore: TeamScore, opponentscore: OpponentScore, trackstarts: TrackStarts } = this.state.ShowEditPopup_Data;

        this.props.InsertEditMatch({ EventId, GameNotes, HomeAway, MatchDate, MatchId, MatchStatusId, MatchTypeId, LocationId, OpponentId, OpponentScore, TeamScore, TrackStarts, ...shootoutToSave(this.state.ShowEditPopup_Data) }).then(({ Match }) => {
            if (this.state.CalendarType === 'Calendar') this.onToggleShowEditPopup({});
            else this.onResetMatch({ last_added_match_id: Match.id });

            this.onLoadAllMatches({});
        });
    }

    onLoadAllMatches = () => {
        if (this.state.CalendarType === 'Calendar') this.onLoadCalendarMatches();
        else {
            this.onLoadFutureMatches({});
            this.onLoadPastMatches({});
            this.onLoadPostponedMatches({});
        }
    }

    onLoadCalendarMatches = () => {
        var { EndDate, StartDate } = this.state.Filters;

        this.props.GetMatches({ ...this.getFilterParams(), EndDate, GetAll: 1, StartDate }).then(({ Matches, TotalRecords }) => {
            Matches = Matches.map(({ matchdate, matchend, ...rest }) => ({ ...rest, matchdate: new Date(matchdate), matchend: new Date(matchend) }));

            var CalendarMatches = { ...this.state.CalendarMatches, Matches, TotalRecords };
            this.setState({ CalendarMatches });
        });
    }

    onLoadFutureMatches = ({ page: PageNo, pageSize: PageSize }) => {
        PageNo = PageNo !== undefined ? PageNo : this.state.FutureMatches.PageNo;
        PageSize = PageSize !== undefined ? PageSize : this.state.FutureMatches.PageSize;

        // Each table tracks its own loading state, so paging one doesn't show a spinner on the others
        var FutureMatches = { ...this.state.FutureMatches, PageNo, PageSize, Loading: true };

        // if (Increment) PageNo++;

        this.setState({ FutureMatches }, () => {
            PageNo++;

            this.props.GetMatches({ ...this.getFilterParams(), DateRange: 'Future', PageNo, PageSize }).then(({ Matches, IsMoreResults, TotalRecords }) => {
                FutureMatches = { ...this.state.FutureMatches, Matches, IsMoreResults, TotalRecords, Loading: false };
                this.setState({ FutureMatches });
            }).catch(() => this.setState({ FutureMatches: { ...this.state.FutureMatches, Loading: false } }));
        });
    }
    
    onLoadPastMatches = ({ page: PageNo, pageSize: PageSize }) => {
        PageNo = PageNo !== undefined ? PageNo : this.state.PastMatches.PageNo;
        PageSize = PageSize !== undefined ? PageSize : this.state.PastMatches.PageSize;

        // Each table tracks its own loading state, so paging one doesn't show a spinner on the others
        var PastMatches = { ...this.state.PastMatches, PageNo, PageSize, Loading: true };

        // if (Increment) PageNo++;

        this.setState({ PastMatches }, () => {
            PageNo++;

            this.props.GetMatches({ ...this.getFilterParams(), DateRange: 'Past', PageNo, PageSize }).then(({ Matches, IsMoreResults, TotalRecords }) => {
                PastMatches = { ...this.state.PastMatches, Matches, IsMoreResults, TotalRecords, Loading: false };
                this.setState({ PastMatches });
            }).catch(() => this.setState({ PastMatches: { ...this.state.PastMatches, Loading: false } }));
        });
    }
    
    onLoadPostponedMatches = ({ page: PageNo, pageSize: PageSize }) => {
        PageNo = PageNo !== undefined ? PageNo : this.state.PostponedMatches.PageNo;
        PageSize = PageSize !== undefined ? PageSize : this.state.PostponedMatches.PageSize;

        // Each table tracks its own loading state, so paging one doesn't show a spinner on the others
        var PostponedMatches = { ...this.state.PostponedMatches, PageNo, PageSize, Loading: true };

        // if (Increment) PageNo++;

        this.setState({ PostponedMatches }, () => {
            PageNo++;

            this.props.GetMatches({ ...this.getFilterParams(), DateRange: 'Postponed', PageNo, PageSize }).then(({ Matches, IsMoreResults, TotalRecords }) => {
                PostponedMatches = { ...this.state.PostponedMatches, Matches, IsMoreResults, TotalRecords, Loading: false };
                this.setState({ PostponedMatches });
            }).catch(() => this.setState({ PostponedMatches: { ...this.state.PostponedMatches, Loading: false } }));
        });
    }

    onResetMatch = ({ last_added_match_id = 0 }) => {
        // var ShowEditPopup_Data = { ...ShowEditPopup_Data_Init, last_added_match_id };
        var ShowEditPopup_Data = { ...this.state.ShowEditPopup_Data, last_added_match_id };

        this.setState({ ShowEditPopup_Data });
    }

    onChangeTeamLevel = TeamLevel => {
        // Back to the first page of each list, since the result sets change
        var reset = key => ({ ...this.state[key], PageNo: 0 });
        this.setState({ TeamLevel, FutureMatches: reset('FutureMatches'), PastMatches: reset('PastMatches'), PostponedMatches: reset('PostponedMatches') }, () => this.onLoadAllMatches());
    }

    onToggleMatchTypeSelection = (event, CalendarType) => {
        if (CalendarType !== null) this.setState({ CalendarType }, () => {
            this.onLoadAllMatches();
        });
    }

    onToggleShowAutocompleteList_Competitions = ShowAutocompleteList_Competitions => {
        var AutocompleteData_Competitions = { ...this.state.AutocompleteData_Competitions };

        var Competitions = AutocompleteData_Competitions.Competitions;
        AutocompleteData_Competitions.IsOpen = ShowAutocompleteList_Competitions;
        this.setState({ AutocompleteData_Competitions }, () => {
            if (!Competitions.length) {
                this.props.GetCompetitions({ GetAll: true }).then(({ Competitions }) => {
                    AutocompleteData_Competitions.Competitions = [ ...Competitions ];

                    this.setState({ AutocompleteData_Competitions });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_Events = ShowAutocompleteList_Events => {
        var AutocompleteData_Events = { ...this.state.AutocompleteData_Events };

        var Events = AutocompleteData_Events.Events;
        AutocompleteData_Events.IsOpen = ShowAutocompleteList_Events;
        this.setState({ AutocompleteData_Events }, () => {
            if (!Events.length) {
                this.props.GetEvents({ GetAll: true }).then(({ Events }) => {
                    AutocompleteData_Events.Events = [ ...Events ];

                    this.setState({ AutocompleteData_Events });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_Filters_Events = ShowAutocompleteList_Events => {
        var AutocompleteData_Events = { ...this.state.AutocompleteData_Events };
        var AutocompleteData_Filters_Events = { ...this.state.AutocompleteData_Filters_Events };

        var Events = AutocompleteData_Events.Events;
        AutocompleteData_Filters_Events.IsOpen = ShowAutocompleteList_Events;
        this.setState({ AutocompleteData_Filters_Events }, () => {
            if (!Events.length) {
                this.props.GetEvents({ GetAll: true }).then(({ Events }) => {
                    AutocompleteData_Events.Events = [ ...Events ];

                    this.setState({ AutocompleteData_Events });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_HomeAway = ShowAutocompleteList_HomeAway => {
        var AutocompleteData_HomeAway = { ...this.state.AutocompleteData_HomeAway };
        AutocompleteData_HomeAway.IsOpen = ShowAutocompleteList_HomeAway;
        this.setState({ AutocompleteData_HomeAway });    
    }

    onToggleShowAutocompleteList_Locations = ShowAutocompleteList_Locations => {
        var AutocompleteData_Locations = { ...this.state.AutocompleteData_Locations };

        var Locations = AutocompleteData_Locations.Locations;
        AutocompleteData_Locations.IsOpen = ShowAutocompleteList_Locations;
        this.setState({ AutocompleteData_Locations }, () => {
            if (!Locations.length) {
                this.props.GetLocations({ GetAll: true }).then(({ Locations }) => {
                    AutocompleteData_Locations.Locations = [ ...Locations ];

                    this.setState({ AutocompleteData_Locations });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_MatchStatuses = ShowAutocompleteList_MatchStatuses => {
        var AutocompleteData_MatchStatuses = { ...this.state.AutocompleteData_MatchStatuses };

        var MatchStatuses = AutocompleteData_MatchStatuses.MatchStatuses;
        AutocompleteData_MatchStatuses.IsOpen = ShowAutocompleteList_MatchStatuses;
        this.setState({ AutocompleteData_MatchStatuses }, () => {
            if (!MatchStatuses.length) {
                this.props.GetMatchStatuses({ GetAll: true }).then(({ MatchStatuses }) => {
                    AutocompleteData_MatchStatuses.MatchStatuses = [ ...MatchStatuses ];

                    this.setState({ AutocompleteData_MatchStatuses });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_MatchTypes = ShowAutocompleteList_MatchTypes => {
        var AutocompleteData_MatchTypes = { ...this.state.AutocompleteData_MatchTypes };

        var MatchTypes = AutocompleteData_MatchTypes.MatchTypes;
        AutocompleteData_MatchTypes.IsOpen = ShowAutocompleteList_MatchTypes;
        this.setState({ AutocompleteData_MatchTypes }, () => {
            if (!MatchTypes.length) {
                this.props.GetMatchTypes({ GetAll: true }).then(({ MatchTypes }) => {
                    AutocompleteData_MatchTypes.MatchTypes = [ ...MatchTypes ];

                    this.setState({ AutocompleteData_MatchTypes });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_MyTeams = ShowAutocompleteList_MyTeams => {
        var AutocompleteData_MyTeams = { ...this.state.AutocompleteData_MyTeams };

        var Teams = AutocompleteData_MyTeams.Teams;
        AutocompleteData_MyTeams.IsOpen = ShowAutocompleteList_MyTeams;
        this.setState({ AutocompleteData_MyTeams }, () => {
            if (!Teams.length) {
                this.props.GetTeams({ GetAll: true, MyClub: 1 }).then(({ Teams }) => {
                    AutocompleteData_MyTeams.Teams = [ ...Teams ];

                    this.setState({ AutocompleteData_MyTeams });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_Opponents = ShowAutocompleteList_Opponents => {
        var AutocompleteData_Opponents = { ...this.state.AutocompleteData_Opponents };

        var Opponents = AutocompleteData_Opponents.Opponents;
        AutocompleteData_Opponents.IsOpen = ShowAutocompleteList_Opponents;
        this.setState({ AutocompleteData_Opponents }, () => {
            if (!Opponents.length) {
                this.props.GetTeams({ GetAll: true }).then(({ Teams }) => {
                    AutocompleteData_Opponents.Opponents = [ ...Teams ];

                    this.setState({ AutocompleteData_Opponents });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_Seasons = ShowAutocompleteList_Seasons => {
        var AutocompleteData_Seasons = { ...this.state.AutocompleteData_Seasons };

        var Seasons = AutocompleteData_Seasons.Seasons;
        AutocompleteData_Seasons.IsOpen = ShowAutocompleteList_Seasons;
        this.setState({ AutocompleteData_Seasons }, () => {
            if (!Seasons.length) {
                this.props.GetSeasons({ GetAll: true }).then(({ Seasons }) => {
                    AutocompleteData_Seasons.Seasons = [ ...Seasons ];

                    this.setState({ AutocompleteData_Seasons });
                });
            }
        });    
    }

    onToggleShowAutocompleteList_TeamsOpponents = ShowAutocompleteList_Teams => {
        var AutocompleteData_TeamsOpponents = { ...this.state.AutocompleteData_TeamsOpponents };

        var Teams = AutocompleteData_TeamsOpponents.Teams;
        AutocompleteData_TeamsOpponents.IsOpen = ShowAutocompleteList_Teams;
        this.setState({ AutocompleteData_TeamsOpponents }, () => {
            if (!Teams.length) {
                this.props.GetTeams({ GetAll: true }).then(({ Teams }) => {
                    AutocompleteData_TeamsOpponents.Teams = [ ...Teams ];

                    this.setState({ AutocompleteData_TeamsOpponents });
                });
            }
        });    
    }

    onToggleShowEditPopup = ({ FromCalendar = null, ShowEditPopup = false, ShowEditPopup_Data = {} }) => {
        if (!!ShowEditPopup) {
            if (FromCalendar) {
                var { start } = ShowEditPopup_Data;
                var matchdate = dayjs(start).set('hour', 12).set('minute', 0).set('second', 0);
                ShowEditPopup_Data = { ...ShowEditPopup_Data_Init, matchdate };
            }
            else ShowEditPopup_Data = { ...ShowEditPopup_Data_Init, ...ShowEditPopup_Data };
        }

        var MatchId = ShowEditPopup ? +ShowEditPopup_Data.matchid || 0 : 0;
        if (MatchId && MatchId !== this.state.PopupVideos.MatchId) this.onLoadPopupVideos(MatchId);
        else if (!MatchId) {
            this.PopupVideos_MatchId = 0;
            if (this.state.PopupVideos.MatchId) this.setState({ PopupVideos: { ...PopupVideos_Init } });
        }

        this.setState({ ShowEditPopup, ShowEditPopup_Data });
    }

    renderPopupVideos = () => {
        var { Failed, Loaded, MatchId, NoVideo, Videos } = this.state.PopupVideos;
        if (!MatchId) return null;

        if (Failed) return <Typography variant="body2" color="text.secondary">Couldn't load the video links. Open the match page to manage them.</Typography>;

        if (!Loaded) {
            return (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
                    <CircularProgress size={20} />
                    <Typography variant="body2" color="text.secondary">Loading video links…</Typography>
                </Box>
            );
        }

        return (
            <MatchVideos
                compact
                MatchId={MatchId}
                Videos={Videos}
                NoVideo={NoVideo}
                onChangeNoVideo={this.onChangePopupNoVideo}
                onSave={this.props.InsertEditMatchVideo}
                onDelete={this.props.DeleteMatchVideo}
                onChanged={this.onChangePopupVideos}
            />
        );
    }

    renderAutocompleteList_Competitions = () => {
        var { Competitions, IsOpen, Loading } = this.state.AutocompleteData_Competitions;

        return (
            <Autocomplete
                multiple
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Competitions(true)}
                onClose={() => this.onToggleShowAutocompleteList_Competitions(false)}
                isOptionEqualToValue={(option, value) => option.competitionid === value.competitionid}
                getOptionLabel={option => option.competitionname}
                options={Competitions}
                loading={Loading}
                value={this.state.Filters.Competitions}
                disableCloseOnSelect
                onChange={(event, newValue) => this.onChangeFilters_Competitions(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Competitions"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_Events = () => {
        var { eventid, eventname } = this.state.ShowEditPopup_Data;
        var { Events, IsOpen, Loading } = this.state.AutocompleteData_Events;

        var value = { eventid, eventname };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Events(true)}
                onClose={() => this.onToggleShowAutocompleteList_Events(false)}
                isOptionEqualToValue={(option, value) => option.eventid === value.eventid}
                getOptionLabel={option => option.eventname}
                options={Events}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeEvent(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Event"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_Filters_Events = () => {
        var { IsOpen } = this.state.AutocompleteData_Filters_Events;
        var { Events, Loading } = this.state.AutocompleteData_Events;

        return (
            <Autocomplete
                multiple
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Filters_Events(true)}
                onClose={() => this.onToggleShowAutocompleteList_Filters_Events(false)}
                isOptionEqualToValue={(option, value) => option.eventid === value.eventid}
                getOptionLabel={option => option.eventname}
                options={Events}
                loading={Loading}
                value={this.state.Filters.Events}
                disableCloseOnSelect
                onChange={(event, newValue) => this.onChangeFilters_Events(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Events"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_HomeAway = () => {
        var { homeawayid, homeawayname } = this.state.ShowEditPopup_Data;
        var { HomeAway, IsOpen, Loading } = this.state.AutocompleteData_HomeAway;

        var value = { homeawayid, homeawayname };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_HomeAway(true)}
                onClose={() => this.onToggleShowAutocompleteList_HomeAway(false)}
                isOptionEqualToValue={(option, value) => option.homeawayid === value.homeawayid}
                getOptionLabel={option => option.homeawayname}
                options={HomeAway}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeHomeAway(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Home / Away"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_Locations = () => {
        var { locationid, locationname } = this.state.ShowEditPopup_Data;
        var { Locations, IsOpen, Loading } = this.state.AutocompleteData_Locations;

        var value = { locationid, locationname };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Locations(true)}
                onClose={() => this.onToggleShowAutocompleteList_Locations(false)}
                isOptionEqualToValue={(option, value) => option.locationid === value.locationid}
                getOptionLabel={option => option.locationname}
                options={Locations}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeLocation(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Location"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_MatchStatuses = () => {
        var { matchstatusid, matchstatusname } = this.state.ShowEditPopup_Data;
        var { MatchStatuses, IsOpen, Loading } = this.state.AutocompleteData_MatchStatuses;

        var value = { matchstatusid, matchstatusname };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_MatchStatuses(true)}
                onClose={() => this.onToggleShowAutocompleteList_MatchStatuses(false)}
                isOptionEqualToValue={(option, value) => option.matchstatusid === value.matchstatusid}
                getOptionLabel={option => option.matchstatusname}
                options={MatchStatuses}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeMatchStatus(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Match status"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_MatchTypes = () => {
        var { matchtypeid, matchtypename } = this.state.ShowEditPopup_Data;
        var { MatchTypes, IsOpen, Loading } = this.state.AutocompleteData_MatchTypes;

        var value = { matchtypeid, matchtypename };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_MatchTypes(true)}
                onClose={() => this.onToggleShowAutocompleteList_MatchTypes(false)}
                isOptionEqualToValue={(option, value) => option.matchtypeid === value.matchtypeid}
                getOptionLabel={option => option.matchtypename}
                options={MatchTypes}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeMatchType(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Match type"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_MyTeams = () => {
        var { Teams, IsOpen, Loading } = this.state.AutocompleteData_MyTeams;

        return (
            <Autocomplete
                multiple
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_MyTeams(true)}
                onClose={() => this.onToggleShowAutocompleteList_MyTeams(false)}
                isOptionEqualToValue={(option, value) => option.teamid === value.teamid}
                getOptionLabel={option => option.teamname}
                options={Teams}
                loading={Loading}
                value={this.state.Filters.Teams}
                disableCloseOnSelect
                onChange={(event, newValue) => this.onChangeFilters_MyTeams(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="My Teams"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_Opponents = () => {
        var { opponentid: teamid, opponentname: teamname } = this.state.ShowEditPopup_Data;
        var { Opponents, IsOpen, Loading } = this.state.AutocompleteData_Opponents;

        var value = { teamid, teamname };

        return (
            <Autocomplete
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Opponents(true)}
                onClose={() => this.onToggleShowAutocompleteList_Opponents(false)}
                isOptionEqualToValue={(option, value) => option.teamid === value.teamid}
                getOptionLabel={option => option.teamname}
                options={Opponents}
                loading={Loading}
                value={value}
                onChange={(event, newValue) => this.onChangeOpponent(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Opponent"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_Seasons = () => {
        var { Seasons, IsOpen, Loading } = this.state.AutocompleteData_Seasons;

        return (
            <Autocomplete
                multiple
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_Seasons(true)}
                onClose={() => this.onToggleShowAutocompleteList_Seasons(false)}
                isOptionEqualToValue={(option, value) => option.seasonid === value.seasonid}
                getOptionLabel={option => option.seasonname}
                options={Seasons}
                loading={Loading}
                value={this.state.Filters.Seasons}
                disableCloseOnSelect
                onChange={(event, newValue) => this.onChangeFilters_Seasons(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Seasons"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderAutocompleteList_TeamsOpponents = () => {
        var { Teams, IsOpen, Loading } = this.state.AutocompleteData_TeamsOpponents;

        return (
            <Autocomplete
                multiple
                sx={{ width: '100%' }}
                open={IsOpen}
                onOpen={() => this.onToggleShowAutocompleteList_TeamsOpponents(true)}
                onClose={() => this.onToggleShowAutocompleteList_TeamsOpponents(false)}
                isOptionEqualToValue={(option, value) => option.teamid === value.teamid}
                getOptionLabel={option => option.teamname}
                options={Teams}
                loading={Loading}
                value={this.state.Filters.TeamsOpponents}
                disableCloseOnSelect
                onChange={(event, newValue) => this.onChangeFilters_TeamsOpponents(newValue)}
                renderInput={params => (
                    <TextField
                        {...params}
                        label="Opponents"
                        InputProps={{
                            ...params.InputProps,
                            endAdornment: (
                                <React.Fragment>
                                    {Loading ? <CircularProgress color="inherit" size={20} /> : null}
                                    {params.InputProps.endAdornment}
                                </React.Fragment>
                            ),
                        }}
                    />
                )}
            />
        );
    }

    renderEditPopup = () => {
        var { ShowEditPopup, ShowEditPopup_Data } = this.state;

        if (!ShowEditPopup) return null;

        if (!!ShowEditPopup_Data.delete_warning) {
            return (
                <React.Fragment>
                    <Dialog
                        maxWidth="md"
                        fullWidth={true}
                        open={ShowEditPopup}
                        onClose={this.onToggleShowEditPopup}
                    >
                        <DialogTitle>Delete match</DialogTitle>
    
                        <DialogContent>
                            <DialogContentText>Are you sure you want to delete the match? You will not be able to undo this</DialogContentText>
                        </DialogContent>
    
                        <DialogActions>
                            <Button onClick={this.onToggleShowEditPopup}>Cancel</Button>
                            <Button variant="outlined" color="error" type="button" onClick={this.onDeleteMatch}>Delete</Button>
                        </DialogActions>
                    </Dialog>
                </React.Fragment>
            );
        }

        var IsEditing = !!+ShowEditPopup_Data.matchid;

        var Disabled = false; // !ShowEditPopup_Data.eventid || !ShowEditPopup_Data.locationid || !ShowEditPopup_Data.opponentid;

        return (
            <React.Fragment>
                <Dialog
                    maxWidth="md"
                    fullWidth={true}
                    open={ShowEditPopup}
                    onClose={this.onToggleShowEditPopup}
                    PaperProps={{
                        component: 'form',
                        onSubmit: this.onInsertEditMatch
                    }}
                >
                    <DialogTitle>{IsEditing ? 'Edit' : 'Insert'} Match</DialogTitle>

                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1, px: 3, pb: 1 }}>

                    {
                        !!IsEditing &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => history.push(`/matches/${ShowEditPopup_Data.matchid}`)}
                        >
                            View match details
                        </Link>
                    }

                    {
                        !!IsEditing &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => window.open(`/matches/${ShowEditPopup_Data.matchid}`, '_blank').focus()}
                        >
                            View match details in new tab
                        </Link>
                    }

                    {
                        !IsEditing && !!ShowEditPopup_Data.last_added_match_id &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => history.push(`/matches/${ShowEditPopup_Data.last_added_match_id}`)}
                            >
                            View last added match details
                        </Link>
                    }

                    {
                        !IsEditing && !!ShowEditPopup_Data.last_added_match_id &&
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => window.open(`/matches/${ShowEditPopup_Data.last_added_match_id}`, '_blank').focus()}
                        >
                            View last added match details in new tab
                        </Link>
                    }
                    </Box>

                    <DialogContent>
                        <DialogContentText>{IsEditing ? 'Edit' : 'Insert'} the match details here</DialogContentText>

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_Events()}

                        <Box sx={{ height: 20 }} />

                        <DateTimePicker
                            label="Match date"
                            timezone="America/New_York"
                            value={dayjs(ShowEditPopup_Data.matchdate)}
                            onChange={this.onChangeMatchDate}
                            slotProps={{ textField: { fullWidth: true } }}
                        />

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_Opponents()}

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_HomeAway()}

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_Locations()}

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_MatchStatuses()}

                        <Box sx={{ height: 20 }} />

                        {this.renderAutocompleteList_MatchTypes()}

                        <Box sx={{ height: 20 }} />

                        <TextField
                            margin="dense"
                            id="gamenotes"
                            name="gamenotes"
                            label="Game notes"
                            type="text"
                            fullWidth
                            variant="standard"
                            onChange={this.onChangeGameNotes}
                            value={ShowEditPopup_Data.gamenotes === null ? '' : ShowEditPopup_Data.gamenotes}
                        />

                        <Box sx={{ height: 20 }} />

                        <FormControlLabel
                            control={<Checkbox checked={!!+ShowEditPopup_Data.trackstarts} onChange={this.onChangeTrackStarts} />}
                            label="Track starts?"
                        />

                        <Box sx={{ height: 12 }} />

                        <ScoreInput
                            teamScore={ShowEditPopup_Data.teamscore}
                            opponentScore={ShowEditPopup_Data.opponentscore}
                            onChangeTeamScore={this.onChangeTeamScore}
                            onChangeOpponentScore={this.onChangeOpponentScore}
                            pkTeamScore={ShowEditPopup_Data.pkteamscore}
                            pkOpponentScore={ShowEditPopup_Data.pkopponentscore}
                            onChangePkTeamScore={this.onChangePkTeamScore}
                            onChangePkOpponentScore={this.onChangePkOpponentScore}
                            opponentLabel={ShowEditPopup_Data.opponentname || 'Opponent'}
                        />

                        {
                            IsEditing &&
                            <>
                                <Box sx={{ height: 28 }} />
                                {this.renderPopupVideos()}
                            </>
                        }
                    </DialogContent>

                    <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, py: 1.5 }}>
                        {IsEditing && <Button variant="outlined" color="error" type="button" onClick={this.onDeleteMatch_ShowWarning} sx={{ mr: 'auto' }}>Delete</Button>}
                        <Button onClick={this.onToggleShowEditPopup}>Cancel</Button>
                        <Button variant="contained" color="primary" disabled={Disabled} type="submit">{IsEditing ? 'Save' : 'Insert'}</Button>
                    </DialogActions>
                </Dialog>
            </React.Fragment>
        );
    }

    renderFutureMatchesTable = () => {
        var { Loading, Matches, PageNo, PageSize, TotalRecords } = this.state.FutureMatches;

        return (
            <DataGrid
                autoHeight
                rows={Matches}
                columns={futureMatchesColumns}
                getRowId={row => row.matchid}
                loading={!!Loading}
                pagination
                paginationMode="server"
                rowCount={TotalRecords}

                paginationModel={{ page: PageNo, pageSize: PageSize }}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                onPaginationModelChange={({ page, pageSize }) => this.onLoadFutureMatches({ page, pageSize })}

                onRowClick={({ row }) => this.onToggleShowEditPopup({ ShowEditPopup: true, ShowEditPopup_Data: row })}
            />
        );
    }

    renderPastMatchesTable = () => {
        var { Loading, Matches, PageNo, PageSize, TotalRecords } = this.state.PastMatches;

        return (
            <DataGrid
                autoHeight
                rows={Matches}
                columns={pastMatchesColumns}
                getRowId={row => row.matchid}
                loading={!!Loading}
                pagination
                paginationMode="server"
                rowCount={TotalRecords}

                paginationModel={{ page: PageNo, pageSize: PageSize }}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                onPaginationModelChange={({ page, pageSize }) => this.onLoadPastMatches({ page, pageSize })}

                onRowClick={({ row }) => this.onToggleShowEditPopup({ ShowEditPopup: true, ShowEditPopup_Data: row })}
            />
        );
    }

    renderPostponedMatchesTable = () => {
        var { Loading, Matches, PageNo, PageSize, TotalRecords } = this.state.PostponedMatches;

        return (
            <DataGrid
                autoHeight
                rows={Matches}
                columns={postponedMatchesColumns}
                getRowId={row => row.matchid}
                loading={!!Loading}
                pagination
                paginationMode="server"
                rowCount={TotalRecords}

                paginationModel={{ page: PageNo, pageSize: PageSize }}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                onPaginationModelChange={({ page, pageSize }) => this.onLoadPostponedMatches({ page, pageSize })}

                onRowClick={({ row }) => this.onToggleShowEditPopup({ ShowEditPopup: true, ShowEditPopup_Data: row })}
            />
        );
    }

    renderMatches = () => {
        var { CalendarMatches, CalendarType } = this.state;

        if (CalendarType === 'Calendar') {
            return (
                <Calendar
                    CalendarEvents={CalendarMatches.Matches}
                    OnRangeChange={this.onChangeDates_Calendar}
                    OnSelectEvent={event => this.onToggleShowEditPopup({ ShowEditPopup: true, ShowEditPopup_Data: event })}
                    OnSelectSlot={event => this.onToggleShowEditPopup({ FromCalendar: true, ShowEditPopup: true, ShowEditPopup_Data: event })}
                />
            );
        }

        return (
            <>
                <Typography variant="h5" gutterBottom>
                    Future Matches
                </Typography>

                {this.renderFutureMatchesTable()}

                <Box sx={{ height: 40 }} />

                <Typography variant="h5" gutterBottom>
                    Past Matches
                </Typography>

                {this.renderPastMatchesTable()}

                <Box sx={{ height: 40 }} />

                <Typography variant="h5" gutterBottom>
                    Postponed Matches
                </Typography>

                {this.renderPostponedMatchesTable()}
            </>
        );
    }

    renderMatchTypeToggle = () => {
        return (
            <ToggleButtonGroup
                value={this.state.CalendarType}
                exclusive
                onChange={this.onToggleMatchTypeSelection}
                aria-label="text alignment"
            >
                <ToggleButton value="Calendar" aria-label="left aligned">
                    <CalendarMonthIcon />
                </ToggleButton>
                <ToggleButton value="List" aria-label="centered">
                    <ListIcon />
                </ToggleButton>
            </ToggleButtonGroup>
        );
    }

    render() {
        var { Filters } = this.state;
        var ActiveFilterCount = ['Competitions', 'Events', 'Seasons', 'Teams', 'TeamsOpponents'].reduce((total, key) => total + ((Filters[key] || []).length), 0) + (Filters.Search ? 1 : 0) + (Filters.VideoStatus ? 1 : 0);

        return (
            <>
                <CollapsibleFilters activeCount={ActiveFilterCount}>
                <Paper elevation={3} style={{ padding: 16 }}>
                    <TextField
                        fullWidth
                        type="search"
                        label="Search"
                        placeholder="Competition, event, season, opponent or team"
                        value={this.state.SearchText}
                        onChange={this.onChangeSearchText}
                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
                    />
                </Paper>

                <Box sx={{ height: 20 }} />

                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            {this.renderAutocompleteList_Competitions()}
                        </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            {this.renderAutocompleteList_Filters_Events()}
                        </Paper>
                    </Grid>
                </Grid>

                <Box sx={{ height: 20 }} />

                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            {this.renderAutocompleteList_Seasons()}
                        </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            {this.renderAutocompleteList_TeamsOpponents()}
                        </Paper>
                    </Grid>
                </Grid>

                <Box sx={{ height: 20 }} />

                <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            {this.renderAutocompleteList_MyTeams()}
                        </Paper>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <Paper elevation={3} style={{ padding: 16 }}>
                            <TextField
                                select
                                fullWidth
                                label="Video"
                                value={Filters.VideoStatus}
                                // Show "All matches" for the empty value instead of a blank box
                                SelectProps={{ displayEmpty: true }}
                                InputLabelProps={{ shrink: true }}
                                onChange={this.onChangeFilters_VideoStatus}
                            >
                                <MenuItem value="">All matches</MenuItem>
                                {VIDEO_STATUS_OPTIONS.map(({ value, label }) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                            </TextField>
                        </Paper>
                    </Grid>
                </Grid>
                </CollapsibleFilters>

                <Box sx={{ height: 12 }} />

                <TeamLevelToggle value={this.state.TeamLevel} onChange={this.onChangeTeamLevel} />

                <Box sx={{ height: { xs: 16, sm: 32 } }} />

                <Button
                    color="primary"
                    onClick={() => this.onToggleShowEditPopup({ ShowEditPopup: true })}
                    startIcon={<AddIcon />}
                    variant="contained"
                >
                    Add new match
                </Button>

                <Box sx={{ height: 20 }} />

                {this.renderMatchTypeToggle()}

                <Box sx={{ height: 20 }} />

                {this.renderMatches()}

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

export default connect(mapStateToProps, { DeleteMatch, DeleteMatchVideo, GetCompetitions, GetEvents, GetLocations, GetMatchDetails, GetMatches, GetMatchStatuses, GetMatchTypes, GetSeasons, GetTeams, InsertEditMatch, InsertEditMatchVideo })(Matches);