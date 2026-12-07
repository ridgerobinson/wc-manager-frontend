import React from 'react';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FilterListIcon from '@mui/icons-material/FilterList';

// Filters panel that starts collapsed on phones so the data is visible without scrolling past every filter
export default function CollapsibleFilters({ children, activeCount = 0, title = 'Filters' }) {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const [expanded, setExpanded] = React.useState(!isMobile);

    React.useEffect(() => { setExpanded(!isMobile); }, [isMobile]);

    return (
        <Accordion expanded={expanded} onChange={(event, isExpanded) => setExpanded(isExpanded)} disableGutters sx={{ bgcolor: 'transparent' }} elevation={0}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 0 }}>
                <FilterListIcon sx={{ mr: 1 }} />
                <Typography variant="h6">{title}{activeCount > 0 ? ` (${activeCount} active)` : ''}</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 0 }}>
                {children}
            </AccordionDetails>
        </Accordion>
    );
}
