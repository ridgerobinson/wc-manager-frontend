import React from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';

import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';

import history from '../../history';
import { getMilestones } from '../../Services/insightsApi';

const COLLAPSED_COUNT = 6;

const describe = ({ remaining, target, label }) => `${remaining} away from ${target} ${label}`;

// Career milestones (all matches) that active players and the club are close to
export default function MilestonesPanel() {
    const [ milestones, setMilestones ] = React.useState(null);
    const [ showAll, setShowAll ] = React.useState(false);

    React.useEffect(() => {
        getMilestones().then(setMilestones).catch(() => setMilestones([]));
    }, []);

    if (milestones && milestones.length === 0) return null;

    const visible = milestones ? (showAll ? milestones : milestones.slice(0, COLLAPSED_COUNT)) : [];

    return (
        <Paper variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <FlagOutlinedIcon color="primary" fontSize="small" />
                <Typography variant="h6" component="h2" sx={{ flex: 1, fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>Milestones coming up</Typography>
                {milestones && <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>Career, all matches</Typography>}
            </Box>

            {!milestones && [ 0, 1, 2 ].map(key => <Skeleton key={key} height={36} />)}

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr' }, columnGap: 3, rowGap: 1.5 }}>
                {visible.map(milestone => (
                    <Box key={`${milestone.type}-${milestone.playerid || 'club'}-${milestone.stat}`}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                            {milestone.type === 'player'
                                ? <Link component="button" type="button" variant="body2" sx={{ fontWeight: 500, textAlign: 'left' }} onClick={() => history.push(`/players/${milestone.playerid}`)}>{milestone.playername}</Link>
                                : <Typography variant="body2" sx={{ fontWeight: 500 }}>Club</Typography>}
                            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>{milestone.value} / {milestone.target}</Typography>
                        </Box>
                        <LinearProgress variant="determinate" value={Math.min(100, (milestone.value / milestone.target) * 100)} sx={{ my: 0.5, height: 6, borderRadius: 3 }} />
                        <Typography variant="caption" color="text.secondary">{describe(milestone)}</Typography>
                    </Box>
                ))}
            </Box>

            {milestones && milestones.length > COLLAPSED_COUNT && (
                <Button size="small" sx={{ mt: 1 }} onClick={() => setShowAll(!showAll)}>
                    {showAll ? 'Show fewer' : `Show all ${milestones.length}`}
                </Button>
            )}
        </Paper>
    );
}
