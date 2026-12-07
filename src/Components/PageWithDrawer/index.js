import * as React from 'react';
import { styled, createTheme, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import MuiDrawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import MuiAppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Container from '@mui/material/Container';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import useMediaQuery from '@mui/material/useMediaQuery';
import { MainListItems } from './listItems';

const drawerWidth = 240;

const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  zIndex: theme.zIndex.drawer + 1,
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  ...(open && {
    marginLeft: drawerWidth,
    width: `calc(100% - ${drawerWidth}px)`,
    transition: theme.transitions.create(['width', 'margin'], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  }),
}));

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
  ({ theme, open }) => ({
    '& .MuiDrawer-paper': {
      position: 'relative',
      whiteSpace: 'nowrap',
      width: drawerWidth,
      transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.enteringScreen,
      }),
      boxSizing: 'border-box',
      ...(!open && {
        overflowX: 'hidden',
        transition: theme.transitions.create('width', {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.leavingScreen,
        }),
        width: theme.spacing(7),
        [theme.breakpoints.up('sm')]: {
          width: theme.spacing(9),
        },
      }),
    },
  }),
);

const GetPageTitleFromPathname = CurrentPathname => {
    let PageTitle = 'WC Manager';

    if (CurrentPathname.indexOf('/competitions') !== -1) PageTitle = 'Competitions';
    else if (CurrentPathname.indexOf('/clubs') !== -1) PageTitle = 'Clubs';
    else if (CurrentPathname.indexOf('/events') !== -1) PageTitle = 'Events';
    else if (CurrentPathname.indexOf('/insights') !== -1) PageTitle = 'Insights';
    else if (CurrentPathname.indexOf('/data-health') !== -1) PageTitle = 'Data health';
    else if (CurrentPathname.indexOf('/locations') !== -1) PageTitle = 'Locations';
    else if (CurrentPathname.indexOf('/matches/') !== -1) PageTitle = 'Match Detail';
    else if (CurrentPathname.indexOf('/matches') !== -1) PageTitle = 'Matches';
    else if (CurrentPathname.indexOf('/players/') !== -1) PageTitle = 'Player Detail';
    else if (CurrentPathname.indexOf('/players') !== -1) PageTitle = 'Players';
    else if (CurrentPathname.indexOf('/seasons') !== -1) PageTitle = 'Seasons';
    else if (CurrentPathname.indexOf('/statistics') !== -1) PageTitle = 'Statistics';
    else if (CurrentPathname.indexOf('/teams') !== -1) PageTitle = 'Teams';

    return PageTitle;
}

const baseTheme = createTheme();

const buildTheme = isMobile => createTheme({
  components: {
    MuiDataGrid: {
      defaultProps: {
        density: isMobile ? 'compact' : 'standard',
        // Rows open a pop-up or page on click; there's no multi-select, so the "1 row selected" footer is noise
        hideFooterSelectedRowCount: true,
      },
      styleOverrides: {
        root: {
          backgroundColor: '#fff',
          // Rows are clickable throughout the app
          '& .MuiDataGrid-row': { cursor: 'pointer' },
        },
      },
    },
    ...(isMobile && {
      MuiTypography: {
        styleOverrides: {
          h5: { fontSize: '1.3rem' },
        },
      },
    }),
  },
});

export default function Dashboard(props) {
  const isMobile = useMediaQuery(baseTheme.breakpoints.down('sm'));
  const theme = React.useMemo(() => buildTheme(isMobile), [isMobile]);

  const [open, setOpen] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const toggleDrawer = () => {
    if (isMobile) setMobileOpen(!mobileOpen);
    else setOpen(!open);
  };

  var PageTitle = GetPageTitleFromPathname(props.CurrentPathname);

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ display: 'flex' }}>
        <CssBaseline />
        <AppBar position="absolute" open={!isMobile && open}>
          <Toolbar
            sx={{
              pr: { xs: 2, sm: '24px' }, // keep right padding when drawer closed
            }}
          >
            <IconButton
              edge="start"
              color="inherit"
              aria-label="open drawer"
              onClick={toggleDrawer}
              sx={{
                marginRight: { xs: 2, sm: '36px' },
                ...(!isMobile && open && { display: 'none' }),
              }}
            >
              <MenuIcon />
            </IconButton>
            <Typography
              component="h1"
              variant="h6"
              color="inherit"
              noWrap
              sx={{ flexGrow: 1 }}
            >
              {PageTitle}
            </Typography>
          </Toolbar>
        </AppBar>
        {isMobile ? (
          <MuiDrawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' } }}
          >
            <Toolbar />
            <Divider />
            {/* Close the drawer after picking a page */}
            <List component="nav" onClick={() => setMobileOpen(false)}>
              <MainListItems pathname={props.CurrentPathname} />
            </List>
          </MuiDrawer>
        ) : (
        <Drawer variant="permanent" open={open}>
          <Toolbar
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              px: [1],
            }}
          >
            <IconButton onClick={toggleDrawer}>
              <ChevronLeftIcon />
            </IconButton>
          </Toolbar>
          <Divider />
          <List component="nav">
            <MainListItems pathname={props.CurrentPathname} />
          </List>
        </Drawer>
        )}
        <Box
          component="main"
          sx={{
            backgroundColor: (theme) =>
              theme.palette.mode === 'light'
                ? theme.palette.grey[100]
                : theme.palette.grey[900],
            flexGrow: 1,
            minWidth: 0,
            height: '100vh',
            overflow: 'auto',
          }}
        >
          <Toolbar />
          <Container maxWidth="lg" sx={{ mt: { xs: 2, sm: 4 }, mb: 4, px: { xs: 1.5, sm: 3 } }}>
            {props.children}
          </Container>
        </Box>
      </Box>
    </ThemeProvider>
  );
}