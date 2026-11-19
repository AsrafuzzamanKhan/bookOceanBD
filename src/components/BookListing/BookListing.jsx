import { useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { Helmet } from "react-helmet-async";
import { FiChevronRight, FiHome, FiSearch } from "react-icons/fi";
import useBookData from "../../hooks/useBookData";
import BookCard from "../BookCard/BookCard";
import CategoryNav from "../CategoryNav/CategoryNav";
import Pagination from "../Pagination/Pagination";
import Button from "../Shared/Button/Button";
import { normalizeCategory } from "../../utils/category";

// Shared listing page for /books (everything), /books/:category and
// /authorbooks/:author. Page, sort and "in stock only" live in the URL
// (?page=2&sort=price-asc&stock=1) so the Back button, shared links and
// search engines all land on the same page of results.

const BOOKS_PER_PAGE = 20;

const discountPriceOf = (book) => {
    const price = Number(book.price) || 0;
    return parseInt(price - (price * (book.discount ?? 5)) / 100);
};
// MongoDB ids start with their creation time, so they sort oldest -> newest
const createdOf = (book) => parseInt(String(book._id || '').slice(0, 8), 16) || 0;
// purchasable = in stock AND has a price (unpriced books can't be ordered)
const inStock = (book) => book.available !== 'false' && Number(book.price) > 0;

const SORTS = {
    recommended: { label: 'Recommended', fn: (a, b) => Number(inStock(b)) - Number(inStock(a)) },
    newest: { label: 'Newest first', fn: (a, b) => createdOf(b) - createdOf(a) },
    'price-asc': { label: 'Price: low to high', fn: (a, b) => discountPriceOf(a) - discountPriceOf(b) },
    'price-desc': { label: 'Price: high to low', fn: (a, b) => discountPriceOf(b) - discountPriceOf(a) },
    discount: { label: 'Biggest discount', fn: (a, b) => (b.discount ?? 5) - (a.discount ?? 5) },
};

const BookListing = ({ category, author, title, description, canonicalPath, headingLabel }) => {
    const [booksData, loading] = useBookData();
    const [params, setParams] = useSearchParams();

    const sort = SORTS[params.get('sort')] ? params.get('sort') : 'recommended';
    const stockOnly = params.get('stock') === '1';
    const page = Math.max(1, parseInt(params.get('page'), 10) || 1);

    const updateParams = (changes) => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([key, value]) => {
            if (value === null || value === undefined || value === '' || value === false) next.delete(key);
            else next.set(key, String(value));
        });
        setParams(next);
    };

    const matching = useMemo(() => {
        let list = booksData;
        if (category) list = list.filter((b) => normalizeCategory(b.category) === normalizeCategory(category));
        if (author) list = list.filter((b) => b.author === author);
        return list;
    }, [booksData, category, author]);

    const visible = useMemo(() => {
        const list = stockOnly ? matching.filter(inStock) : matching.slice();
        // stable sort: in-stock books first, then the chosen order
        return list.sort((a, b) => {
            if (sort !== 'recommended') {
                const stockDiff = Number(inStock(b)) - Number(inStock(a));
                if (stockDiff) return stockDiff;
            }
            return SORTS[sort].fn(a, b);
        });
    }, [matching, sort, stockOnly]);

    const totalPages = Math.max(1, Math.ceil(visible.length / BOOKS_PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const currentBooks = visible.slice((currentPage - 1) * BOOKS_PER_PAGE, currentPage * BOOKS_PER_PAGE);
    const inStockCount = matching.filter(inStock).length;

    // categories for the mobile chip row (the sidebar is desktop-only)
    const categories = useMemo(() => {
        const counts = {};
        booksData.forEach((b) => {
            const c = normalizeCategory(b.category);
            if (c) counts[c] = (counts[c] || 0) + 1;
        });
        return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([c]) => c);
    }, [booksData]);

    // switching to a different category/author starts on page 1 - but not on
    // the first load, so a shared "?page=3" link still opens page 3
    const lastListing = useRef(`${category}|${author}`);
    useEffect(() => {
        const key = `${category}|${author}`;
        if (lastListing.current === key) return;
        lastListing.current = key;
        if (params.get('page')) updateParams({ page: null });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [category, author]);

    const chip = (active) =>
        `shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border capitalize ${active
            ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'}`;

    return (
        <section className="mb-4 pt-header min-h-screen">
            <Helmet>
                <title>{title}</title>
                <meta name="description" content={description} />
                <link rel="canonical" href={`https://bookoceanbd.com${canonicalPath}`} />
            </Helmet>

            <div className="container mx-auto">
                <div className="flex gap-x-[30px]">
                    <CategoryNav sticky />

                    <div className="w-full min-w-0 px-4 lg:px-0">
                        {/* breadcrumb */}
                        <nav aria-label="Breadcrumb">
                            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                                <li><Link to="/" aria-label="Home" className="flex hover:text-gray-900 dark:hover:text-white"><FiHome size={15} /></Link></li>
                                <li aria-hidden="true"><FiChevronRight size={14} /></li>
                                {category || author ? (
                                    <>
                                        <li><Link to="/books" className="hover:text-gray-900 dark:hover:text-white hover:underline">Books</Link></li>
                                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                                        <li className="text-gray-900 dark:text-gray-200 font-medium capitalize" aria-current="page">{headingLabel}</li>
                                    </>
                                ) : (
                                    <li className="text-gray-900 dark:text-gray-200 font-medium" aria-current="page">Books</li>
                                )}
                            </ol>
                        </nav>

                        {/* heading + count */}
                        <div className="mt-3 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-white capitalize">
                                    {author ? <>Books by {author}</> : category ? <>{headingLabel} books</> : 'All books'}
                                </h1>
                                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                    {loading ? 'Loading books...' : `${matching.length.toLocaleString()} ${matching.length === 1 ? 'book' : 'books'} · ${inStockCount.toLocaleString()} in stock`}
                                </p>
                            </div>

                            {/* toolbar */}
                            <div className="flex items-center gap-2">
                                <label className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        className="checkbox checkbox-sm"
                                        checked={stockOnly}
                                        onChange={(e) => updateParams({ stock: e.target.checked ? 1 : null, page: null })}
                                    />
                                    In stock only
                                </label>
                                <label className="sr-only" htmlFor="sort-books">Sort books</label>
                                <select
                                    id="sort-books"
                                    value={sort}
                                    onChange={(e) => updateParams({ sort: e.target.value === 'recommended' ? null : e.target.value, page: null })}
                                    className="h-10 pl-3 pr-8 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300"
                                >
                                    {Object.entries(SORTS).map(([key, { label }]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* mobile category chips */}
                        {!author && categories.length > 0 && (
                            <div className="lg:hidden mt-4 -mx-4 px-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                <Link to="/books" className={chip(!category)}>All</Link>
                                {categories.map((c) => (
                                    <Link key={c} to={`/books/${c}`} className={chip(normalizeCategory(category) === c)}>{c}</Link>
                                ))}
                            </div>
                        )}

                        {/* grid */}
                        <div className="mt-5">
                            <h2 className="sr-only">Book list</h2>
                            {loading ? (
                                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 md:gap-5" aria-hidden="true">
                                    {Array.from({ length: 8 }).map((_, i) => (
                                        <div key={i} className="h-[380px] rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
                                    ))}
                                </div>
                            ) : currentBooks.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 py-16 px-6 text-center">
                                    <FiSearch className="mx-auto text-3xl text-gray-400" aria-hidden="true" />
                                    <p className="mt-3 font-semibold text-gray-900 dark:text-white">
                                        {stockOnly && matching.length > 0 ? 'Nothing in stock here right now' : 'No books found'}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                        {stockOnly && matching.length > 0 ? 'Turn off "In stock only", or message us to pre-order.' : 'Try another category, or message us and we\'ll find it for you.'}
                                    </p>
                                    <div className="mt-5 flex justify-center gap-3">
                                        {stockOnly && matching.length > 0
                                            ? <Button variant="secondary" onClick={() => updateParams({ stock: null, page: null })}>Show all books</Button>
                                            : <Button to="/books" variant="secondary">Browse all books</Button>}
                                        <Button href="https://m.me/bookoceanbd" target="_blank" rel="noreferrer">Request a book</Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 md:gap-5">
                                    {currentBooks.map((book) => (
                                        <BookCard key={book._id} book={book} />
                                    ))}
                                </div>
                            )}
                        </div>

                        {!loading && visible.length > 0 && (
                            <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                Showing {((currentPage - 1) * BOOKS_PER_PAGE + 1).toLocaleString()}–{Math.min(currentPage * BOOKS_PER_PAGE, visible.length).toLocaleString()} of {visible.length.toLocaleString()}
                            </p>
                        )}
                        <Pagination
                            totalPosts={visible.length}
                            postsPerPage={BOOKS_PER_PAGE}
                            currentPage={currentPage}
                            setCurrentPage={(p) => updateParams({ page: p === 1 ? null : p })}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
};

BookListing.propTypes = {
    category: PropTypes.string,
    author: PropTypes.string,
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    canonicalPath: PropTypes.string.isRequired,
    headingLabel: PropTypes.string,
};

export default BookListing;
