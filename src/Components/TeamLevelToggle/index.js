import React from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

// Which events to include, based on each event's "first team" setting (set on the Events page).
// '' = all, 'First' = first-team events only, 'Second' = every other event.
export const TEAM_LEVEL_STORAGE_KEY = 'Filters_TeamLevel';

export const getSavedTeamLevel = () => {
    const saved = localStorage.getItem(TEAM_LEVEL_STORAGE_KEY);
    return saved === 'First' || saved === 'Second' ? saved : '';
};

export default function TeamLevelToggle({ value, onChange }) {
    const handleChange = (event, newValue) => {
        if (newValue === null) return; // keep one option selected

        localStorage.setItem(TEAM_LEVEL_STORAGE_KEY, newValue);
        onChange(newValue);
    };

    return (
        <ToggleButtonGroup
            value={value}
            exclusive
            size="small"
            color="primary"
            onChange={handleChange}
            aria-label="Team level"
            sx={{ bgcolor: 'background.paper' }}
        >
            <ToggleButton value="">All teams</ToggleButton>
            <ToggleButton value="First">First team</ToggleButton>
            <ToggleButton value="Second">Second team</ToggleButton>
        </ToggleButtonGroup>
    );
}
