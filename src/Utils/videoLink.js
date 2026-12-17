// Works out which site a match video link points to, for its label and icon.
// Unknown sites still work: they show as the site's own host name.
const PROVIDERS = [
    { id: 'veo', name: 'Veo', color: '#16233f', hosts: [ 'veo.co', 'veo.com' ] },
    { id: 'hudl', name: 'Hudl', color: '#ff6300', hosts: [ 'hudl.com' ] },
    { id: 'youtube', name: 'YouTube', color: '#e62117', hosts: [ 'youtube.com', 'youtu.be' ] },
    { id: 'vimeo', name: 'Vimeo', color: '#1ab7ea', hosts: [ 'vimeo.com' ] },
    { id: 'drive', name: 'Google Drive', color: '#1a73e8', hosts: [ 'drive.google.com' ] },
    { id: 'dropbox', name: 'Dropbox', color: '#0061ff', hosts: [ 'dropbox.com' ] },
    { id: 'trace', name: 'Trace', color: '#00a37a', hosts: [ 'traceup.com' ] },
    { id: 'pixellot', name: 'Pixellot', color: '#5b2be0', hosts: [ 'pixellot.tv' ] }
];

const OTHER_COLOR = '#455a64';

const hostOf = url => {
    try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
};

export function videoProvider(url) {
    const host = hostOf(url);
    const match = PROVIDERS.find(({ hosts }) => hosts.some(h => host === h || host.endsWith(`.${h}`)));
    return match ? { id: match.id, name: match.name, color: match.color, host } : { id: 'other', name: host || 'Link', color: OTHER_COLOR, host };
}

// The video id of a YouTube link (watch, youtu.be, shorts, embed, live), or null
export function youTubeId(url) {
    let parsed;
    try { parsed = new URL(url); } catch { return null; }
    const host = parsed.hostname.toLowerCase().replace(/^(www|m)\./, '');
    const valid = id => (/^[\w-]{11}$/.test(id || '') ? id : null);

    if (host === 'youtu.be') return valid(parsed.pathname.split('/')[1]);
    if (host !== 'youtube.com' && host !== 'music.youtube.com') return null;
    if (parsed.pathname === '/watch') return valid(parsed.searchParams.get('v'));

    const [ , kind, id ] = parsed.pathname.split('/');
    return [ 'shorts', 'embed', 'live' ].includes(kind) ? valid(id) : null;
}

// A preview image for the tile, when the site offers one without signing in
export function videoThumbnail(url) {
    const id = youTubeId(url);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

// Title for each tile: its label, else "Match video" - or "Part 1", "Part 2"... when several links
// have no label (a game recorded as many clips).
// The site name is shown on the tile itself, so it isn't repeated in the title.
export function videoTitles(videos) {
    const unlabelled = videos.filter(({ Label }) => !Label).length;
    let n = 0;

    return videos.map(({ Label }) => {
        if (Label) return Label;
        n++;
        return unlabelled > 1 ? `Part ${n}` : 'Match video';
    });
}
