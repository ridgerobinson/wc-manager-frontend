import React, { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import ButtonBase from '@mui/material/ButtonBase';
import CardActionArea from '@mui/material/CardActionArea';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlayArrowIcon from '@mui/icons-material/PlayArrowRounded';

import Dialog from '../ResponsiveDialog';
import { videoProvider, videoThumbnail, videoTitles } from '../../Utils/videoLink';

// Most matches have one video; a few have many short clips. Past DENSE_FROM the tiles shrink, and past
// COLLAPSE_FROM only the first COLLAPSED_COUNT show until "Show all" is pressed (no accordion: that would
// cost the usual one-video match an extra click).
const DENSE_FROM = 5;
const COLLAPSE_FROM = 9;
const COLLAPSED_COUNT = 6;

const tileGrid = dense => ({
    display: 'grid',
    gap: dense ? 1.5 : 2,
    gridTemplateColumns: { xs: dense ? 'repeat(2, minmax(0, 1fr))' : '1fr', sm: `repeat(auto-fill, minmax(${dense ? 200 : 260}px, 1fr))` }
});

// One video: a 16:9 preview in the site's colour (or the YouTube thumbnail) that opens the link in a new tab
function VideoTile({ video, title, onEdit, dense }) {
    const provider = videoProvider(video.Url);
    const thumbnail = videoThumbnail(video.Url);
    const [ thumbnailFailed, setThumbnailFailed ] = useState(false);
    const showThumbnail = thumbnail && !thumbnailFailed;

    return (
        <Paper variant="outlined" sx={{ position: 'relative', borderRadius: 2, overflow: 'hidden', transition: 'box-shadow .2s, transform .2s', '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' }, '&:hover .play': { transform: 'translate(-50%, -50%) scale(1.08)' } }}>
            <CardActionArea component="a" href={video.Url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${title} on ${provider.name} (opens in a new tab)`}>
                <Box
                    sx={{
                        position: 'relative',
                        aspectRatio: '16 / 9',
                        background: `radial-gradient(circle at 30% 20%, ${alpha('#fff', 0.18)}, transparent 55%), linear-gradient(135deg, ${provider.color} 0%, ${alpha(provider.color, 0.75)} 100%)`,
                        backgroundColor: provider.color
                    }}
                >
                    {showThumbnail && <Box component="img" src={thumbnail} alt="" loading="lazy" onError={() => setThumbnailFailed(true)} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}

                    {/* Darkens the bottom edge so the site name stays readable on any thumbnail */}
                    <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,.55), transparent 45%)' }} />

                    {!showThumbnail && (
                        <Typography aria-hidden sx={{ position: 'absolute', right: 14, bottom: 0, lineHeight: 1.1, fontWeight: 800, fontSize: 44, letterSpacing: -1, color: alpha('#fff', 0.12), userSelect: 'none' }}>
                            {provider.name}
                        </Typography>
                    )}

                    <Box className="play" sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', transition: 'transform .2s', width: dense ? 44 : 56, height: dense ? 44 : 56, borderRadius: '50%', bgcolor: alpha('#fff', 0.92), color: provider.color, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,.3)' }}>
                        <PlayArrowIcon sx={{ fontSize: dense ? 30 : 38 }} />
                    </Box>

                    <Typography variant="caption" sx={{ position: 'absolute', left: 12, bottom: 8, color: '#fff', fontWeight: 600, letterSpacing: 0.3, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {provider.name}
                        <OpenInNewIcon sx={{ fontSize: 13 }} />
                    </Typography>
                </Box>

                <Box sx={{ px: 1.5, py: dense ? 1 : 1.25 }}>
                    <Typography variant={dense ? 'subtitle2' : 'subtitle1'} noWrap sx={{ fontWeight: 600, lineHeight: 1.3 }}>{title}</Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>{provider.host}</Typography>
                </Box>
            </CardActionArea>

            <Tooltip title="Edit link">
                <IconButton
                    size="small"
                    aria-label={`Edit ${title}`}
                    onClick={onEdit}
                    sx={{ position: 'absolute', top: 8, right: 8, bgcolor: alpha('#000', 0.35), color: '#fff', backdropFilter: 'blur(4px)', '&:hover': { bgcolor: alpha('#000', 0.55) } }}
                >
                    <EditIcon fontSize="small" />
                </IconButton>
            </Tooltip>
        </Paper>
    );
}

function AddTile({ onClick }) {
    return (
        <ButtonBase
            onClick={onClick}
            sx={theme => ({
                borderRadius: 2,
                border: `2px dashed ${theme.palette.divider}`,
                color: 'text.secondary',
                minHeight: 96,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                transition: 'border-color .2s, color .2s, background-color .2s',
                '&:hover': { borderColor: 'primary.main', color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.04) }
            })}
        >
            <AddIcon />
            <Typography variant="button">Add video link</Typography>
            <Typography variant="caption">Veo, Hudl, YouTube or any other site</Typography>
        </ButtonBase>
    );
}

const EMPTY = { MatchVideoId: 0, Url: '', Label: '', delete_warning: false };

// Video links for one match. A match can have several (halves, full game + highlights) from any site.
// compact: smaller heading and tiles, for use inside another window (the edit match popup)
export default function MatchVideos({ MatchId, Videos, NoVideo, onChangeNoVideo, onSave, onDelete, onChanged, compact = false }) {
    const [ editing, setEditing ] = useState(null);
    const [ saving, setSaving ] = useState(false);
    const [ showAll, setShowAll ] = useState(false);
    const headerRef = useRef(null);

    // "Show fewer" sits below every tile; after collapsing, bring the section back into view if it scrolled away
    const toggleShowAll = () => {
        setShowAll(!showAll);
        if (showAll && headerRef.current && headerRef.current.getBoundingClientRect().top < 0) {
            requestAnimationFrame(() => headerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }));
        }
    };

    const titles = videoTitles(Videos);
    const dense = compact || Videos.length >= DENSE_FROM;
    const collapsible = Videos.length >= COLLAPSE_FROM;
    const shown = collapsible && !showAll ? Videos.slice(0, COLLAPSED_COUNT) : Videos;
    const close = () => { if (!saving) setEditing(null); };

    const run = async action => {
        setSaving(true);
        const { Success } = await action();
        setSaving(false);
        if (Success) { setEditing(null); onChanged(); }
    };

    const onSubmit = event => {
        event.preventDefault();
        // The dialog is portalled, but React still bubbles submit to any form around this section (the edit match popup)
        event.stopPropagation();
        const { MatchVideoId, Url, Label } = editing;
        run(() => onSave({ MatchId: +MatchId, MatchVideoId, Url, Label }));
    };

    const renderDialog = () => {
        if (!editing) return null;
        const IsEditing = !!+editing.MatchVideoId;

        if (editing.delete_warning) {
            return (
                <Dialog maxWidth="sm" fullWidth open onClose={close}>
                    <DialogTitle>Delete video link</DialogTitle>
                    <DialogContent>
                        <DialogContentText>Remove this link from the match? The video itself stays on {videoProvider(editing.Url).name}.</DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={close}>Cancel</Button>
                        <Button variant="outlined" color="error" disabled={saving} onClick={() => run(() => onDelete({ MatchVideoId: editing.MatchVideoId }))}>Delete</Button>
                    </DialogActions>
                </Dialog>
            );
        }

        const typed = editing.Url.trim();
        const provider = typed ? videoProvider(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`) : null;

        return (
            <Dialog maxWidth="sm" fullWidth open onClose={close} PaperProps={{ component: 'form', onSubmit }}>
                <DialogTitle>{IsEditing ? 'Edit' : 'Add'} video link</DialogTitle>

                <DialogContent>
                    <DialogContentText>Paste a link from Veo, Hudl, YouTube or any other site. Add one link per video.</DialogContentText>

                    <Box sx={{ height: 12 }} />

                    <TextField
                        autoFocus
                        required
                        fullWidth
                        margin="dense"
                        label="Link"
                        placeholder="https://"
                        value={editing.Url}
                        onChange={event => setEditing({ ...editing, Url: event.target.value })}
                        helperText={provider ? `Site: ${provider.name}` : ' '}
                        // Plain text, not type="url": links pasted without https:// are fine, the server adds it
                        inputProps={{ inputMode: 'url', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }}
                    />

                    <TextField
                        fullWidth
                        margin="dense"
                        label="Label (optional)"
                        placeholder="e.g. First half, Highlights, Full match"
                        value={editing.Label}
                        onChange={event => setEditing({ ...editing, Label: event.target.value })}
                    />
                </DialogContent>

                <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: 3, py: 1.5 }}>
                    {IsEditing && <Button variant="outlined" color="error" type="button" onClick={() => setEditing({ ...editing, delete_warning: true })} sx={{ mr: 'auto' }}>Delete</Button>}
                    <Button onClick={close}>Cancel</Button>
                    <Button variant="contained" type="submit" disabled={saving || !editing.Url.trim()}>{IsEditing ? 'Save' : 'Add'}</Button>
                </DialogActions>
            </Dialog>
        );
    };

    return (
        <>
            <Box ref={headerRef} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 2 }}>
                <Typography variant={compact ? 'h6' : 'h5'} sx={{ mb: 0 }}>
                    Video ({Videos.length})
                </Typography>

                {Videos.length > 0 && <Button startIcon={<AddIcon />} onClick={() => setEditing({ ...EMPTY })}>Add link</Button>}
            </Box>

            {
                Videos.length === 0
                ? (
                    <>
                        {!NoVideo && <Box sx={{ display: 'grid' }}><AddTile onClick={() => setEditing({ ...EMPTY })} /></Box>}

                        {/* Stops Data health listing this match under missing video; adding a link clears it */}
                        <FormControlLabel
                            sx={{ mt: NoVideo ? 0 : 1 }}
                            control={<Checkbox checked={!!NoVideo} onChange={event => onChangeNoVideo(event.target.checked)} />}
                            label="No video was recorded for this match"
                        />

                        {NoVideo && <Box><Button size="small" startIcon={<AddIcon />} onClick={() => setEditing({ ...EMPTY })}>Add a link anyway</Button></Box>}
                    </>
                )
                : (
                    <Box sx={tileGrid(dense)}>
                        {shown.map(video => {
                            const index = Videos.indexOf(video);
                            return <VideoTile key={video.MatchVideoId} video={video} title={titles[index]} dense={dense} onEdit={() => setEditing({ ...EMPTY, ...video })} />;
                        })}
                    </Box>
                )
            }

            {
                collapsible &&
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                    <Button variant="outlined" onClick={toggleShowAll} endIcon={showAll ? <ExpandLessIcon /> : <ExpandMoreIcon />}>
                        {showAll ? 'Show fewer' : `Show all ${Videos.length} videos`}
                    </Button>
                </Box>
            }

            {renderDialog()}
        </>
    );
}
