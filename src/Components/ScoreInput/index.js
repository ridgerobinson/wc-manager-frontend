import React from 'react';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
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

export const resultLabel = ({ result, pkTeamScore, pkOpponentScore }) => {
    if (result !== 'TIE' || isBlank(pkTeamScore) || isBlank(pkOpponentScore) || +pkTeamScore === +pkOpponentScore) return result;
    return `TIE, ${+pkTeamScore > +pkOpponentScore ? 'won' : 'lost'} ${pkTeamScore}–${pkOpponentScore} on penalties`;
};

// Side-by-side team/opponent score entry with large tap targets and a live result.
// Pass the pk* props to allow a penalty shootout after a tied score: the shootout is kept apart from the score,
// so its goals never count as goals.
export default function ScoreInput({ teamScore, opponentScore, onChangeTeamScore, onChangeOpponentScore, teamLabel = 'Team', opponentLabel = 'Opponent', pkTeamScore, pkOpponentScore, onChangePkTeamScore, onChangePkOpponentScore }) {
    const hasResult = !isBlank(teamScore) && !isBlank(opponentScore);
    const result = !hasResult ? null : +teamScore > +opponentScore ? 'WIN' : +teamScore === +opponentScore ? 'TIE' : 'LOSS';

    const allowsShootout = !!onChangePkTeamScore && result === 'TIE';
    const hasShootoutValues = !isBlank(pkTeamScore) || !isBlank(pkOpponentScore);
    const [ shootoutOpen, setShootoutOpen ] = React.useState(hasShootoutValues);
    const showShootout = allowsShootout && (shootoutOpen || hasShootoutValues);

    const shootoutResult = showShootout && !isBlank(pkTeamScore) && !isBlank(pkOpponentScore) && +pkTeamScore !== +pkOpponentScore
        ? (+pkTeamScore > +pkOpponentScore ? 'WIN' : 'LOSS') : null;
    const shootoutLevel = showShootout && !isBlank(pkTeamScore) && !isBlank(pkOpponentScore) && +pkTeamScore === +pkOpponentScore;

    const colorFor = value => value === 'WIN' ? 'success.main' : value === 'LOSS' ? 'error.main' : 'text.secondary';

    const toggleShootout = event => {
        setShootoutOpen(event.target.checked);
        if (!event.target.checked) {
            emit(onChangePkTeamScore, '');
            emit(onChangePkOpponentScore, '');
        }
    };

    return (
        <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 2 }}>
            <Typography variant="overline" color="text.secondary">Score{onChangePkTeamScore ? ' (after extra time, without penalties)' : ''}</Typography>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'flex-end' }, gap: { xs: 1.5, sm: 1 } }}>
                <ScoreStepper id="teamscore" label={teamLabel} value={teamScore} onChange={onChangeTeamScore} />
                <Typography variant="h5" color="text.secondary" sx={{ pb: 1, display: { xs: 'none', sm: 'block' } }}>–</Typography>
                <ScoreStepper id="opponentscore" label={opponentLabel} value={opponentScore} onChange={onChangeOpponentScore} />
            </Box>

            {
                allowsShootout &&
                <FormControlLabel sx={{ mt: 1.5 }} control={<Switch checked={showShootout} onChange={toggleShootout} />} label="Went to a penalty shootout" />
            }

            {
                showShootout &&
                <Box sx={{ mt: 1, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                    <Typography variant="overline" color="text.secondary">Penalty shootout</Typography>
                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'flex-end' }, gap: { xs: 1.5, sm: 1 } }}>
                        <ScoreStepper id="pkteamscore" label={`${teamLabel} penalties`} value={pkTeamScore} onChange={onChangePkTeamScore} />
                        <Typography variant="h5" color="text.secondary" sx={{ pb: 1, display: { xs: 'none', sm: 'block' } }}>–</Typography>
                        <ScoreStepper id="pkopponentscore" label={`${opponentLabel} penalties`} value={pkOpponentScore} onChange={onChangePkOpponentScore} />
                    </Box>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                        Shootout goals aren't goals: don't log them as goal events.
                    </Typography>
                    {shootoutLevel && <Typography variant="caption" color="error.main" display="block">A shootout can't end level.</Typography>}
                </Box>
            }

            {
                hasResult &&
                <Typography align="center" sx={{ mt: 1.5, fontWeight: 600, color: colorFor(shootoutResult || result) }}>
                    Match result: {showShootout ? resultLabel({ result, pkTeamScore, pkOpponentScore }) : result}
                </Typography>
            }
        </Box>
    );
}
