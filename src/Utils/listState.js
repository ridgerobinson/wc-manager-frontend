import history from '../history';

// Keeps a list page's filters and paging in the address bar, so Back, Forward and refresh bring them back,
// and puts the scroll position back when returning with Back.

// --- Query string ---

// Current query string as a plain object of strings
export const readQuery = () => Object.fromEntries(new URLSearchParams(history.location.search));

// Comma-separated ids ("3,7") to numbers; missing or empty gives []
export const readIds = value => (value ? String(value).split(',').map(Number).filter(id => !Number.isNaN(id)) : []);

// Whole number with a fallback for a missing or bad value
export const readInt = (value, fallback) => {
    const number = parseInt(value, 10);
    return Number.isNaN(number) ? fallback : number;
};

// Replaces the query string (no new history entry). Empty values and values equal to their default are left
// out so the plain page keeps a clean address. Arrays become comma-separated lists.
export const writeQuery = (params, defaults = {}) => {
    const search = new URLSearchParams();

    Object.keys(params).forEach(key => {
        let value = params[key];
        if (Array.isArray(value)) value = value.join(',');
        if (value === undefined || value === null || value === '') return;
        if (defaults[key] !== undefined && String(defaults[key]) === String(value)) return;
        search.set(key, value);
    });

    const next = search.toString() ? `?${search.toString()}` : '';
    if (next === history.location.search) return;

    history.replace({ pathname: history.location.pathname, search: next, hash: history.location.hash }, history.location.state);
};

// --- Scroll position ---

// The page scrolls inside the layout's <main>, not the window
const scroller = () => document.querySelector('main');
const scrollKey = pathname => `ListScroll:${pathname}`;

// Call when a list page mounts. Remembers how far down the page is scrolled while it is open; restore()
// (call it once the data has loaded) scrolls back there if this visit came from Back/Forward or a refresh,
// and stop() goes in the page's unmount.
export const scrollMemory = () => {
    const element = scroller();
    const key = scrollKey(history.location.pathname);

    // Read now: the list is still empty, so the box may report a smaller scroll while it loads
    const returning = history.action === 'POP';
    const savedTop = returning ? +sessionStorage.getItem(key) || 0 : 0;
    if (!returning) sessionStorage.removeItem(key);

    if (!element) return { restore: () => {}, stop: () => {} };

    let stopped = false;
    let restored = !savedTop;
    let restoring = false;
    // Scroll events come at most once a frame, so saving each one is cheap
    const save = () => {
        if (!restored) return; // don't overwrite the saved spot before we've scrolled back to it
        sessionStorage.setItem(key, String(element.scrollTop));
    };
    element.addEventListener('scroll', save, { passive: true });

    // Tables can still be growing to full height, so retry for a moment until the spot is reachable
    const restore = () => {
        if (restored || restoring) return;
        restoring = true;
        let tries = 0;
        const attempt = () => {
            if (stopped) return;
            element.scrollTop = savedTop;
            if (Math.abs(element.scrollTop - savedTop) > 2 && ++tries < 30) setTimeout(attempt, 50);
            else restored = true;
        };
        requestAnimationFrame(attempt);
    };

    const stop = () => {
        stopped = true;
        element.removeEventListener('scroll', save);
    };

    return { restore, stop };
};
