// Tiny localStorage cache for PUBLIC shop data only (book list, banners), so
// a returning visitor sees books instantly instead of waiting for the server.
// React Query still refreshes in the background when the saved copy is older
// than its staleTime, and saves the fresh copy here.
//
// Never put personal data here (cart, orders, profile, admin): localStorage
// stays on the device after logout, and computers are often shared.
//
// Every access is wrapped in try/catch: storage can be full, disabled, or
// blocked (private browsing), and the site must work exactly the same then.

const PREFIX = 'boc-cache-v1:'; // bump v1 if the shape of the saved data changes
const MAX_AGE = 7 * 24 * 60 * 60 * 1000; // ignore copies older than 7 days

export const readCache = (key) => {
    try {
        const raw = localStorage.getItem(PREFIX + key);
        if (!raw) return undefined;
        const { savedAt, data } = JSON.parse(raw);
        if (!savedAt || Date.now() - savedAt > MAX_AGE) {
            localStorage.removeItem(PREFIX + key);
            return undefined;
        }
        return { data, savedAt };
    } catch {
        return undefined;
    }
};

export const writeCache = (key, data) => {
    try {
        localStorage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), data }));
    } catch {
        // quota full or storage blocked: drop our copy and carry on without it
        try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
    }
};

// React Query options that start a query from the saved copy (if any) and
// tell it how old that copy is, so it refetches only when it is stale.
// Passed as functions: React Query calls them once, when the query is first
// created - not on every render (the book list is ~750 KB of JSON to parse).
const firstRead = {};
const readOnce = (key) => {
    if (!(key in firstRead)) firstRead[key] = readCache(key);
    return firstRead[key];
};
export const cachedQueryOptions = (key) => ({
    initialData: () => readOnce(key)?.data,
    initialDataUpdatedAt: () => readOnce(key)?.savedAt,
});
