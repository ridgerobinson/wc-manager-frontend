import React from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';

const isBlank = value => value === '' || value === null || value === undefined;

// Shapes the value like an input change event so existing onChange handlers keep working
const emit = (onChange, value) => onChange({ target: { value: isBlank(value) ? '' : `${value}` } });

function ScoreStepper({ id, label, value, onChange }) {
    const current = isBlank(value) ? null : +value;

    return (
        // Phones: one row per team (name left, stepper right). Larger screens: two columns side by side.
        <Box sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'column' }, alignItems: 'center', justifyContent: 'space-between', gap: 1, flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" color="text.secondary" noWrap sx={{ minWidth: 0, flex: { xs: 1, sm: 'none' }, maxWidth: '100%' }}>{label}</Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
                <IconButton
                    aria-label={`Decrease ${label}`}
                    color="primary"
                    disabled={!current}
                    onClick={() => emit(onChange, Math.max(0, (current || 0) - 1))}
                    sx={{ border: 1, borderColor: 'divider', width: 44, height: 44 }}
                >
                    <RemoveIcon />
                </IconButton>

                <TextField
                    id={id}
                    name={id}
                    type="number"
                    value={isBlank(value) ? '' : value}
                    onChange={event => emit(onChange, event.target.value)}
                    inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', min: 0, 'aria-label': label, style: { textAlign: 'center', fontSize: 28, fontWeight: 500, padding: '6px 0' } }}
                    sx={{ width: 64 }}
                />

                <IconButton
                    aria-label={`Increase ${label}`}
                    color="primary"
                    onClick={() => emit(onChange, (current || 0) + 1)}
                    sx={{ border: 1, borderColor: 'divider', width: 44, height: 44 }}
                >
                    <AddIcon />
                </IconButton>
            </Box>
        </Box>
    );
}

// Side-by-side team/opponent score entry with large tap targets and a live result
export default function ScoreInput({ teamScore, opponentScore, onChangeTeamScore, onChangeOpponentScore, teamLabel = 'Team', opponentLabel = 'Opponent' }) {
    const hasResult = !isBlank(teamScore) && !isBlank(opponentScore);
    const result = !hasResult ? null : +teamScore > +opponentScore ? 'WIN' : +teamScore === +opponentScore ? 'TIE' : 'LOSS';
    const resultColor = result === 'WIN' ? 'success.main' : result === 'LOSS' ? 'error.main' : 'text.secondary';

    return (
        <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>
            <Typography variant="overline" color="text.secondary">Score</Typography>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'flex-end' }, gap: { xs: 1.5, sm: 1 } }}>
                <ScoreStepper id="teamscore" label={teamLabel} value={teamScore} onChange={onChangeTeamScore} />
                <Typography variant="h5" color="text.secondary" sx={{ pb: 1, display: { xs: 'none', sm: 'block' } }}>–</Typography>
                <ScoreStepper id="opponentscore" label={opponentLabel} value={opponentScore} onChange={onChangeOpponentScore} />
            </Box>

            {
                hasResult &&
                <Typography align="center" sx={{ mt: 1.5, fontWeight: 600, color: resultColor }}>
                    Match result: {result}
                </Typography>
            }
        </Box>
    );
}
