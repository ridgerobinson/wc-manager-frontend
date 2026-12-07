import * as React from 'react';

import history from '../../history';

import { alpha } from '@mui/material/styles';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

import CompetitionsIcon from '@mui/icons-material/EmojiEvents';
import ClubsIcon from '@mui/icons-material/Shield';
import DataHealthIcon from '@mui/icons-material/FactCheck';
import EventsIcon from '@mui/icons-material/Event';
import InsightsIcon from '@mui/icons-material/Insights';
import LocationsIcon from '@mui/icons-material/Stadium';
import LogoutIcon from '@mui/icons-material/Logout';
import MatchesIcon from '@mui/icons-material/SportsSoccer';
import PlayersIcon from '@mui/icons-material/People';
import SeasonsIcon from '@mui/icons-material/DateRange';
import StatisticsIcon from '@mui/icons-material/BarChart';
import TeamsIcon from '@mui/icons-material/Groups';

const MENU_ITEMS = [
  { path: '/competitions', label: 'Competitions', Icon: CompetitionsIcon },
  { path: '/clubs', label: 'Clubs', Icon: ClubsIcon },
  { path: '/events', label: 'Events', Icon: EventsIcon },
  { path: '/locations', label: 'Locations', Icon: LocationsIcon },
  { path: '/matches', label: 'Matches', Icon: MatchesIcon },
  { path: '/players', label: 'Players', Icon: PlayersIcon },
  { path: '/seasons', label: 'Seasons', Icon: SeasonsIcon },
  { path: '/statistics', label: 'Statistics', Icon: StatisticsIcon },
  { path: '/insights', label: 'Insights', Icon: InsightsIcon },
  { path: '/teams', label: 'Teams', Icon: TeamsIcon },
  { path: '/data-health', label: 'Data health', Icon: DataHealthIcon },
  { path: '/logout', label: 'Logout', Icon: LogoutIcon }
];

// Statistics is the home page. A detail page (/players/12) counts as its list page.
const isActive = (path, pathname = '') => {
  if (path === '/statistics' && (pathname === '/' || pathname === '')) return true;
  return pathname === path || pathname.startsWith(`${path}/`);
};

// The current page: tinted background, a bar on the left edge, and the icon and label in the primary colour.
// The bar and the icon colour still show when the drawer is collapsed to icons only.
const activeSx = {
  position: 'relative',
  '&.Mui-selected': {
    bgcolor: theme => alpha(theme.palette.primary.main, 0.12),
    '&:hover': { bgcolor: theme => alpha(theme.palette.primary.main, 0.18) },
    '&::before': { content: '""', position: 'absolute', left: 0, top: 6, bottom: 6, width: 4, borderRadius: '0 4px 4px 0', bgcolor: 'primary.main' },
    '& .MuiListItemIcon-root': { color: 'primary.main' },
    '& .MuiListItemText-primary': { color: 'primary.main', fontWeight: 600 }
  }
};

export function MainListItems({ pathname }) {
  return (
    <React.Fragment>
      {MENU_ITEMS.map(({ path, label, Icon }) => {
        const selected = isActive(path, pathname);
        return (
          <ListItemButton key={path} selected={selected} aria-current={selected ? 'page' : undefined} onClick={() => history.push(path)} sx={activeSx}>
            <ListItemIcon>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        );
      })}
    </React.Fragment>
  );
}
