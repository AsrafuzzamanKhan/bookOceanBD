import { useEffect, useId, useMemo, useRef, useState } from "react";
import { FiSearch, FiUser } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import useBookData from "../../hooks/useBookData";
import { optimizedImage } from "../../utils/imageUrl";

const MAX_BOOKS = 6;
const MAX_AUTHORS = 3;
const bookPath = (b) => `/book/${String(b.name || '').replace(/\s/g, "_")}/${b._id}`;

// how well a text matches: 0 starts with it, 1 a word starts with it,
// 2 contains it, -1 no match
const matchRank = (text, term) => {
    const t = String(text || '').toLowerCase();
    if (!t) return -1;
    if (t.startsWith(term)) return 0;
    if (t.split(/[\s\-–:,.()'"/]+/).some((w) => w.startsWith(term))) return 1;
    return t.includes(term) ? 2 : -1;
};

// suggested books (title or author) and authors for what's typed so far
const buildSuggestions = (books, raw, fuse) => {
    const term = raw.trim().toLowerCase();
    if (term.length < 2 || !books.length) return { books: [], authors: [] };
    const scored = [];
    const authors = new Map();
    for (const b of books) {
        if (!b?.name) continue;
        const n = matchRank(b.name, term);
        const a = matchRank(b.author, term);
        if (n >= 0 || a >= 0) scored.push({ b, score: n >= 0 ? n : 3 + a });
        if (a >= 0 && b.author) {
            const key = b.author.trim().toLowerCase();
            const cur = authors.get(key) || { name: b.author.trim(), count: 0, rank: a };
            cur.count += 1;
            authors.set(key, cur);
        }
    }
    scored.sort((x, y) => x.score - y.score
        || Number(y.b.available === 'true') - Number(x.b.available === 'true')
        || x.b.name.length - y.b.name.length);
    const seen = new Set();
    let bookList = [];
    for (const { b } of scored) {
        const key = `${b.name}|${b.author}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        bookList.push(b);
        if (bookList.length === MAX_BOOKS) break;
    }
    // nothing found: allow small typos ("Colen Hoover" -> "Colleen Hoover")
    if (!bookList.length && fuse) bookList = fuse.search(term, { limit: MAX_BOOKS }).map((r) => r.item);
    const authorList = [...authors.values()].sort((x, y) => x.rank - y.rank || y.count - x.count).slice(0, MAX_AUTHORS);
    return { books: bookList, authors: authorList };
};

// bold the typed part of a suggestion
const Highlight = ({ text, term }) => {
    const t = String(text || '');
    const i = term ? t.toLowerCase().indexOf(term.trim().toLowerCase()) : -1;
    if (i < 0) return t;
    const len = term.trim().length;
    return <>{t.slice(0, i)}<strong className="font-bold">{t.slice(i, i + len)}</strong>{t.slice(i + len)}</>;
};
Highlight.propTypes = { text: PropTypes.string, term: PropTypes.string };

// variant "bar": the header's joined white field + search button
const SearchForm = ({ variant = 'default' }) => {
    const bar = variant === 'bar';
    const uid = useId().replace(/:/g, '');
    const listId = `search-list-${uid}`;
    const navigate = useNavigate();
    const inputRef = useRef(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAnimating, setIsAnimating] = useState(false);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    // the catalogue (already cached for most visitors) and the typo matcher
    // are loaded only once someone clicks into the box
    const [wanted, setWanted] = useState(false);
    const [booksData] = useBookData({ enabled: wanted });
    const [Fuse, setFuse] = useState(null);

    useEffect(() => {
        const timeout = setTimeout(() => setIsAnimating(false), 1000);
        return () => clearTimeout(timeout);
    }, [isAnimating]);

    const wake = () => {
        if (wanted) return;
        setWanted(true);
        import("fuse.js").then((m) => setFuse(() => m.default)).catch(() => { /* typo matching is optional */ });
    };

    const fuse = useMemo(() => (Fuse && booksData.length
        ? new Fuse(booksData, { keys: [{ name: 'name', weight: 0.7 }, { name: 'author', weight: 0.3 }], threshold: 0.35, ignoreLocation: true, minMatchCharLength: 2 })
        : null), [Fuse, booksData]);

    const suggestions = useMemo(() => buildSuggestions(booksData, searchTerm, fuse), [booksData, searchTerm, fuse]);
    const term = searchTerm.trim();
    // one flat list for the keyboard: books, authors, then "search for ..."
    const options = useMemo(() => (term.length < 2 ? [] : [
        ...suggestions.books.map((b) => ({ kind: 'book', b, id: `${listId}-b-${b._id}` })),
        ...suggestions.authors.map((a) => ({ kind: 'author', a, id: `${listId}-a-${a.name}`.replace(/[^\w-]/g, '_') })),
        { kind: 'all', id: `${listId}-all` },
    ]), [suggestions, term, listId]);
    const showList = open && options.length > 0;

    const goSearch = (q) => {
        const query = q.trim();
        if (!query) { setIsAnimating(true); return; }
        setOpen(false);
        setSearchTerm('');
        inputRef.current?.blur();
        navigate(`/search?query=${encodeURIComponent(query)}`);
    };
    const choose = (opt) => {
        if (opt.kind === 'book') {
            setOpen(false);
            setSearchTerm('');
            inputRef.current?.blur();
            navigate(bookPath(opt.b));
        } else if (opt.kind === 'author') {
            goSearch(opt.a.name);
        } else {
            goSearch(searchTerm);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (showList && active >= 0 && options[active]) choose(options[active]);
        else goSearch(searchTerm);
    };

    const onKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) { setOpen(true); return; }
            setActive((i) => (options.length ? (i + 1) % options.length : -1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => (options.length ? (i <= 0 ? options.length - 1 : i - 1) : -1));
        } else if (e.key === 'Escape') {
            if (showList) { e.preventDefault(); setOpen(false); setActive(-1); }
        }
    };

    // keep the highlighted suggestion in view
    useEffect(() => {
        if (active < 0 || !options[active]) return;
        document.getElementById(options[active].id)?.scrollIntoView({ block: 'nearest' });
    }, [active, options]);

    const optClass = (i) => `flex items-center gap-3 min-h-[44px] px-3 py-1.5 cursor-pointer text-left text-sm text-gray-900 dark:text-gray-100 ${i === active ? 'bg-sky-50 dark:bg-gray-700' : 'hover:bg-gray-50 dark:hover:bg-gray-700/60'}`;
    const bookCount = suggestions.books.length;

    return (
        <form
            onSubmit={handleSubmit}
            action="/search"
            method="get"
            role="search"
            // WebMCP: lets an in-browser AI agent use this form as a tool
            toolname="search_books_form"
            tooldescription="Search Book Ocean BD's catalogue of original print books by title or author and open the results page."
            className={`${isAnimating ? 'animate-shake' : 'animate-none'} w-full relative `} >
            <input
                ref={inputRef}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setOpen(true); setActive(-1); wake(); }}
                onFocus={() => { wake(); setOpen(true); }}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
                type="text"
                name="query"
                autoComplete="off"
                role="combobox"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={showList && active >= 0 && options[active] ? options[active].id : undefined}
                toolparamdescription="Book title or author name to search for"
                placeholder="Search by book name or author..."
                aria-label="Search books by name or author"
                className={bar
                    ? "w-full h-11 rounded-md bg-white text-gray-900 text-base lg:text-sm placeholder:text-gray-500 pl-4 pr-14 outline-none ring-0 focus:ring-[3px] focus:ring-brand-logo"
                    : "w-full h-11 rounded-full bg-white/10 focus:bg-white text-white focus:text-gray-900 placeholder:text-white/50 focus:placeholder:text-gray-400 pl-5 pr-12 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-brand-logo transition-all duration-200"}
            />
            <button
                type="submit"
                aria-label="Search"
                className={bar
                    ? "absolute right-0 top-0 h-11 w-12 flex items-center justify-center rounded-r-md bg-brand hover:bg-brand-hover text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-logo"
                    : "absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-brand hover:bg-brand-hover text-white transition-colors"}
            >
                <FiSearch size={bar ? 20 : 16} />
            </button>

            {/* suggestions: books, authors, then "search for ..." */}
            <div
                id={listId}
                role="listbox"
                aria-label="Search suggestions"
                hidden={!showList}
                // keep focus in the input while clicking a suggestion
                onMouseDown={(e) => e.preventDefault()}
                className="absolute left-0 right-0 top-full mt-1 z-50 max-h-[min(70vh,520px)] overflow-y-auto overscroll-contain rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl py-1"
            >
                {bookCount > 0 && (
                    <div role="group" aria-labelledby={`${listId}-h-books`}>
                        <div id={`${listId}-h-books`} role="presentation" className="px-3 pt-1.5 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Books</div>
                        {options.slice(0, bookCount).map((o, i) => (
                            <div key={o.id} id={o.id} role="option" aria-selected={i === active} onClick={() => choose(o)} className={optClass(i)}>
                                {o.b.thumbnail || o.b.image
                                    ? <img src={optimizedImage(o.b.thumbnail || o.b.image, 80)} alt="" width="28" height="40" loading="lazy" className="w-7 h-10 shrink-0 rounded-sm object-cover bg-gray-100 dark:bg-gray-700" />
                                    : <span className="w-7 h-10 shrink-0 rounded-sm bg-gray-100 dark:bg-gray-700" aria-hidden="true" />}
                                <span className="min-w-0">
                                    <span className="block truncate"><Highlight text={o.b.name} term={term} /></span>
                                    {o.b.author && <span className="block truncate text-xs text-gray-600 dark:text-gray-400">by <Highlight text={o.b.author} term={term} /></span>}
                                </span>
                                {o.b.available !== 'true' && <span className="ml-auto shrink-0 text-xs text-gray-600 dark:text-gray-400">Pre-order</span>}
                            </div>
                        ))}
                    </div>
                )}
                {suggestions.authors.length > 0 && (
                    <div role="group" aria-labelledby={`${listId}-h-authors`} className={bookCount ? 'border-t border-gray-100 dark:border-gray-700 mt-1 pt-1' : ''}>
                        <div id={`${listId}-h-authors`} role="presentation" className="px-3 pt-1.5 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Authors</div>
                        {options.slice(bookCount, bookCount + suggestions.authors.length).map((o, j) => {
                            const i = bookCount + j;
                            return (
                                <div key={o.id} id={o.id} role="option" aria-selected={i === active} onClick={() => choose(o)} className={optClass(i)}>
                                    <span className="w-7 h-7 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300" aria-hidden="true"><FiUser size={14} /></span>
                                    <span className="min-w-0 truncate"><Highlight text={o.a.name} term={term} /></span>
                                    <span className="ml-auto shrink-0 text-xs text-gray-600 dark:text-gray-400">{o.a.count} book{o.a.count === 1 ? '' : 's'}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
                {options.length > 0 && (() => {
                    const i = options.length - 1;
                    return (
                        <div id={options[i].id} role="option" aria-selected={i === active} onClick={() => choose(options[i])} className={`${optClass(i)} border-t border-gray-100 dark:border-gray-700 mt-1`}>
                            <FiSearch className="shrink-0 text-gray-600 dark:text-gray-400" aria-hidden="true" />
                            <span className="min-w-0 truncate">{bookCount || suggestions.authors.length ? 'See all results for' : 'Search for'} <strong>&ldquo;{term}&rdquo;</strong></span>
                        </div>
                    );
                })()}
            </div>
            <span className="sr-only" aria-live="polite">
                {showList ? (bookCount + suggestions.authors.length ? `${bookCount + suggestions.authors.length} suggestions. Use the up and down arrows to choose.` : 'No suggestions.') : ''}
            </span>
        </form>
    );
};

SearchForm.propTypes = { variant: PropTypes.oneOf(['default', 'bar']) };

export default SearchForm;
