import React from 'react';
import { connect } from 'react-redux';
import { unstable_HistoryRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { CheckLogin } from './Services/Actions';

import history from '../src/history';

import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { LocalizationProvider } from '@mui/x-date-pickers';
import { ToastContainer } from 'react-toastify';


import PageWithDrawer from './Components/PageWithDrawer';

import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

// Each page is loaded when first opened, so phones don't download every page up front
const Clubs = React.lazy(() => import('./Pages/Clubs'));
const DataHealth = React.lazy(() => import('./Pages/DataHealth'));
const Competitions = React.lazy(() => import('./Pages/Competitions'));
const Events = React.lazy(() => import('./Pages/Events'));
const Insights = React.lazy(() => import('./Pages/Insights'));
const Locations = React.lazy(() => import('./Pages/Locations'));
const MatchDetail = React.lazy(() => import('./Pages/MatchDetail'));
const Matches = React.lazy(() => import('./Pages/Matches'));
const Login = React.lazy(() => import('./Pages/Login'));
const Logout = React.lazy(() => import('./Pages/Logout'));
const PlayerDetail = React.lazy(() => import('./Pages/PlayerDetail'));
const Players = React.lazy(() => import('./Pages/Players'));
const SeasonRecap = React.lazy(() => import('./Pages/SeasonRecap'));
const Seasons = React.lazy(() => import('./Pages/Seasons'));
const Statistics = React.lazy(() => import('./Pages/Statistics'));
const Teams = React.lazy(() => import('./Pages/Teams'));

const PageLoading = () => <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;

import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-toastify/dist/ReactToastify.css';

const IGNORE_PATHS = [ '/logout' ];

// Public pages: no login check, no drawer
const isPublicPath = pathname => pathname.startsWith('/recap/');

const HOME_PATH = '/statistics';

class App extends React.Component {
    state = {
        CurrentPathname: window.location.pathname
    }

    componentDidMount() {
        // Watch route changes straight away so the page title follows redirects too
        this.unlisten = history.listen(({ location }) => {
            this.onUpdateCurrentLocation(location.pathname);
        });

        if (IGNORE_PATHS.indexOf(window.location.pathname) === -1 && !isPublicPath(window.location.pathname)) this.props.CheckLogin();
    }

    componentWillUnmount() {
        if (this.unlisten) this.unlisten();
    }

    onUpdateCurrentLocation = CurrentPathname => {
        this.setState({ CurrentPathname });
    }

    render() {
        var { IsLoggedIn } = this.props;

        return (
            <>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <ToastContainer 
                        position="bottom-right" 
                        autoClose={3000} 
                        hideProgressBar={false}
                    />

                    <Router history={history}>
                        <React.Suspense fallback={<PageLoading />}>
                        <Routes>
                        <Route path="/recap/:token" element={<SeasonRecap />} />
                        <Route path="*" element={
                            !IsLoggedIn ?
                            <Routes>
                                <Route path="/login" exact element={<Login />} />

                                <Route path="/logout" exact element={<Logout />} />

                                {/* Only redirect once we know the user is logged out (null = still checking) */}
                                {IsLoggedIn === 0 && <Route path="*" element={<Navigate to="/login" replace />} />}
                            </Routes>
                        :
                            
                            <PageWithDrawer CurrentPathname={this.state.CurrentPathname}>
                                {/* Inner boundary keeps the menu and header on screen while a page loads */}
                                <React.Suspense fallback={<PageLoading />}>
                                <Routes>
                                    <Route path="/clubs" exact element={<Clubs />} />
                                    <Route path="/data-health" exact element={<DataHealth />} />
                                    <Route path="/competitions" exact element={<Competitions />} />
                                    <Route path="/events" exact element={<Events />} />
                                    <Route path="/insights" exact element={<Insights />} />
                                    <Route path="/locations" exact element={<Locations />} />
                                    <Route path="/matches" exact element={<Matches />} />
                                    <Route path="/matches/:MatchId" exact element={<MatchDetail />} />
                                    <Route path="/players/:PlayerId" exact element={<PlayerDetail />} />
                                    <Route path="/players" exact element={<Players />} />
                                    <Route path="/seasons" exact element={<Seasons />} />
                                    <Route path="/statistics" exact element={<Statistics />} />
                                    <Route path="/teams" exact element={<Teams />} />

                                    <Route path="/logout" exact element={<Logout />} />

                                    {/* Home page, and anything unknown (including /login once signed in) */}
                                    <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
                                </Routes>
                                </React.Suspense>
                            </PageWithDrawer>
                        } />
                        </Routes>
                        </React.Suspense>
                    </Router>
                </LocalizationProvider>
            </>
        );
    }
}

const mapStateToProps = state => {
    return {
        IsLoggedIn: state.Auth.IsLoggedIn,
        UserDetails: state.Auth.UserDetails,

        TryingLoginUser: state.Auth.TryingLoginUser,
        TryingLoginUserError: state.Auth.TryingLoginUserError
    };
}

export default connect(mapStateToProps, { CheckLogin })(App);