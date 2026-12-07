import React from 'react';
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';

import Box from '@mui/material/Box';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

const WIDTH = 760;
const HEIGHT = 520;
const MAX_DEFAULT_PLAYERS = 25;

const radiusFor = node => 6 + Math.sqrt(node.goals + node.assists) * 2.2;
const firstName = name => (name || '').split(' ')[0];

// Lays out players with a force simulation. Run to completion up front (no animation),
// so the picture is stable and cheap on phones.
function layout(nodes, links) {
    const simNodes = nodes.map(node => ({ ...node }));
    const simLinks = links.map(link => ({ ...link }));

    forceSimulation(simNodes)
        .force('link', forceLink(simLinks).id(node => node.id).distance(link => 120 - Math.min(link.count, 8) * 8).strength(0.35))
        .force('charge', forceManyBody().strength(-260))
        .force('collide', forceCollide().radius(node => radiusFor(node) + 14))
        .force('x', forceX(WIDTH / 2).strength(0.06))
        .force('y', forceY(HEIGHT / 2).strength(0.09))
        .force('center', forceCenter(WIDTH / 2, HEIGHT / 2))
        .stop()
        .tick(300);

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    simNodes.forEach(node => {
        const r = radiusFor(node);
        node.x = clamp(node.x, r + 4, WIDTH - r - 4);
        node.y = clamp(node.y, r + 4, HEIGHT - r - 18);
    });

    return { nodes: simNodes, links: simLinks };
}

export default function AssistNetwork({ data }) {
    const theme = useTheme();
    const [ minCount, setMinCount ] = React.useState(2);
    const [ focusId, setFocusId ] = React.useState(null);

    const maxCount = React.useMemo(() => Math.max(1, ...(data?.links || []).map(link => link.count)), [ data ]);

    // Start at the lowest minimum that keeps the picture readable (about 25 players at most)
    React.useEffect(() => {
        if (!data) return;
        for (let min = 1; min <= 10; min++) {
            const linked = new Set(data.links.filter(link => link.count >= min).flatMap(link => [ link.source, link.target ]));
            if (linked.size <= MAX_DEFAULT_PLAYERS || min === 10) { setMinCount(min); break; }
        }
        setFocusId(null);
    }, [ data ]);

    // A season with few goals may not reach the chosen minimum; fall back to the highest it has
    const effectiveMin = Math.min(minCount, maxCount, 10);

    const graph = React.useMemo(() => {
        if (!data) return { nodes: [], links: [] };

        const links = data.links.filter(link => link.count >= effectiveMin);
        const linked = new Set(links.flatMap(link => [ link.source, link.target ]));
        const nodes = data.nodes.filter(node => linked.has(node.id));

        return layout(nodes, links);
    }, [ data, effectiveMin ]);

    const neighbours = React.useMemo(() => {
        if (focusId === null) return null;
        const ids = new Set([ focusId ]);
        graph.links.forEach(link => {
            if (link.source.id === focusId) ids.add(link.target.id);
            if (link.target.id === focusId) ids.add(link.source.id);
        });
        return ids;
    }, [ focusId, graph ]);

    const partnerships = React.useMemo(() => {
        const names = Object.fromEntries((data?.nodes || []).map(node => [ node.id, node.name ]));
        return [ ...(data?.links || []) ].sort((a, b) => b.count - a.count).slice(0, 8)
            .map(link => ({ ...link, from: names[link.source], to: names[link.target] }));
    }, [ data ]);

    if (!data || !data.links.length) return <Typography color="text.secondary">No assisted goals logged for these filters.</Typography>;

    const accent = theme.palette.primary.main;
    const muted = theme.palette.text.disabled;
    const isDimmed = id => neighbours && !neighbours.has(id);
    const isFocusLink = link => focusId !== null && (link.source.id === focusId || link.target.id === focusId);

    return (
        <Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ mb: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                    Arrows run from the player who assisted to the scorer. Thicker means more goals together; bigger circles mean more goals and assists. Tap a player to highlight their partners.
                </Typography>
                <Box sx={{ minWidth: 200 }}>
                    <Typography variant="caption" color="text.secondary">Show pairs with at least {effectiveMin} goal{effectiveMin === 1 ? '' : 's'}</Typography>
                    <Slider size="small" min={1} max={Math.min(maxCount, 10)} step={1} value={effectiveMin} onChange={(event, value) => { setMinCount(value); setFocusId(null); }} aria-label="Minimum goals per pair" />
                </Box>
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 3fr) minmax(0, 1fr)' }, gap: 2 }}>
                <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', overflow: 'hidden' }}>
                    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" role="img" aria-label="Network of which players assist which scorers" onClick={() => setFocusId(null)} style={{ display: 'block', touchAction: 'manipulation' }}>
                        <defs>
                            <marker id="assist-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                <path d="M 0 0 L 10 5 L 0 10 z" fill={muted} />
                            </marker>
                            <marker id="assist-arrow-focus" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                <path d="M 0 0 L 10 5 L 0 10 z" fill={accent} />
                            </marker>
                        </defs>

                        {graph.links.map(link => {
                            const { source, target } = link;
                            const dx = target.x - source.x, dy = target.y - source.y;
                            const length = Math.hypot(dx, dy) || 1;
                            // Stop the line at the edge of the scorer's circle so the arrowhead shows
                            const endX = target.x - (dx / length) * (radiusFor(target) + 3);
                            const endY = target.y - (dy / length) * (radiusFor(target) + 3);
                            // Bend slightly so A->B and B->A don't overlap
                            const midX = (source.x + endX) / 2 - (dy / length) * 14;
                            const midY = (source.y + endY) / 2 + (dx / length) * 14;
                            const focused = isFocusLink(link);

                            return (
                                <path
                                    key={`${source.id}-${target.id}`}
                                    d={`M ${source.x} ${source.y} Q ${midX} ${midY} ${endX} ${endY}`}
                                    fill="none"
                                    stroke={focused ? accent : muted}
                                    strokeOpacity={focusId === null ? 0.55 : focused ? 0.9 : 0.12}
                                    strokeWidth={1 + Math.min(link.count, 10) * 0.7}
                                    strokeLinecap="round"
                                    markerEnd={`url(#${focused ? 'assist-arrow-focus' : 'assist-arrow'})`}
                                >
                                    <title>{`${source.name} → ${target.name}: ${link.count} goal${link.count === 1 ? '' : 's'}`}</title>
                                </path>
                            );
                        })}

                        {graph.nodes.map(node => (
                            <g
                                key={node.id}
                                transform={`translate(${node.x}, ${node.y})`}
                                opacity={isDimmed(node.id) ? 0.2 : 1}
                                style={{ cursor: 'pointer' }}
                                onClick={event => { event.stopPropagation(); setFocusId(focusId === node.id ? null : node.id); }}
                            >
                                <title>{`${node.name}: ${node.goals} goals, ${node.assists} assists`}</title>
                                <circle r={radiusFor(node) + 10} fill="transparent" />
                                <circle r={radiusFor(node)} fill={accent} fillOpacity={focusId === node.id ? 1 : 0.85} stroke={theme.palette.background.paper} strokeWidth={2} />
                                <text y={radiusFor(node) + 13} textAnchor="middle" fontSize="12" fill={theme.palette.text.primary} style={{ pointerEvents: 'none' }}>{firstName(node.name)}</text>
                            </g>
                        ))}
                    </svg>
                </Box>

                <Box>
                    <Typography variant="subtitle2" gutterBottom>Top partnerships</Typography>
                    {partnerships.map(pair => (
                        <Box key={`${pair.source}-${pair.target}`} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.75, borderBottom: 1, borderColor: 'divider' }}>
                            <Typography variant="body2">{pair.from} → {pair.to}</Typography>
                            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>{pair.count}</Typography>
                        </Box>
                    ))}
                </Box>
            </Box>
        </Box>
    );
}
