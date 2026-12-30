import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { FiArrowRight, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import BookCard from '../BookCard/BookCard';

// A titled, horizontally scrolling row of books.
// - Swipe / trackpad / shift+wheel scroll natively (CSS scroll-snap), and
//   the previous/next buttons move one screenful. It never moves by itself.
// - About 2 cards on phones, 3 on tablets, 4 on small laptops, 5 on desktop.
// - Heading on the left, "View all" + arrows on the right.
const iconBtn = 'w-11 h-11 inline-flex items-center justify-center rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

const BookSlider = ({ data = [], title, subtitle, note, viewAllTo, viewAllLabel = 'View all' }) => {
    const headingId = useId();
    const scrollerRef = useRef(null);
    const [edges, setEdges] = useState({ start: true, end: true });

    const updateEdges = useCallback(() => {
        const el = scrollerRef.current;
        if (!el) return;
        setEdges({
            start: el.scrollLeft <= 2,
            end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        });
    }, []);

    useEffect(() => {
        const el = scrollerRef.current;
        if (!el) return;
        updateEdges();
        el.addEventListener('scroll', updateEdges, { passive: true });
        const ro = new ResizeObserver(updateEdges);
        ro.observe(el);
        return () => {
            el.removeEventListener('scroll', updateEdges);
            ro.disconnect();
        };
    }, [updateEdges, data.length]);

    const scrollByPage = (direction) => {
        const el = scrollerRef.current;
        if (!el) return;
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        el.scrollBy({ left: direction * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    };

    if (!data.length) return null;
    const scrollable = !(edges.start && edges.end);

    return (
        <section aria-labelledby={title ? headingId : undefined}>
            {title && (
                <div className="flex items-end justify-between gap-3 mb-4">
                    <div className="min-w-0">
                        <h2 id={headingId} className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
                        {subtitle && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{subtitle}</p>}
                        {note && <p className="text-sm text-blue-800 dark:text-blue-300 mt-1 font-medium">{note}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        {viewAllTo && (
                            <Link
                                to={viewAllTo}
                                className="h-11 inline-flex items-center gap-1 px-2 rounded-lg text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                            >
                                {viewAllLabel}<span className="sr-only"> {title}</span> <FiArrowRight size={14} aria-hidden="true" />
                            </Link>
                        )}
                        {scrollable && (
                            <>
                                <button type="button" className={`${iconBtn} hidden sm:inline-flex`} onClick={() => scrollByPage(-1)} disabled={edges.start} aria-label={`Previous books${title ? ` in ${title}` : ''}`}>
                                    <FiChevronLeft size={20} aria-hidden="true" />
                                </button>
                                <button type="button" className={`${iconBtn} hidden sm:inline-flex`} onClick={() => scrollByPage(1)} disabled={edges.end} aria-label={`Next books${title ? ` in ${title}` : ''}`}>
                                    <FiChevronRight size={20} aria-hidden="true" />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            <div className="relative">
                <ul
                    ref={scrollerRef}
                    // relative: makes the row the containing block for the cards' visually
                    // hidden (sr-only, absolutely positioned) labels, so they scroll
                    // inside it instead of widening the page
                    className="relative flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar pb-1"
                >
                    {data.map((book) => (
                        <li
                            key={book._id}
                            className="snap-start shrink-0 w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]"
                        >
                            <BookCard book={book} />
                        </li>
                    ))}
                </ul>

                {/* phones: small arrow buttons over the row edges, since the
                    header has no room for them next to "View all" */}
                {scrollable && (
                    <div className="sm:hidden flex justify-end gap-2 mt-3">
                        <button type="button" className={iconBtn} onClick={() => scrollByPage(-1)} disabled={edges.start} aria-label={`Previous books${title ? ` in ${title}` : ''}`}>
                            <FiChevronLeft size={20} aria-hidden="true" />
                        </button>
                        <button type="button" className={iconBtn} onClick={() => scrollByPage(1)} disabled={edges.end} aria-label={`Next books${title ? ` in ${title}` : ''}`}>
                            <FiChevronRight size={20} aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
};

BookSlider.propTypes = {
    data: PropTypes.array,
    title: PropTypes.node,
    subtitle: PropTypes.node,
    note: PropTypes.node,
    viewAllTo: PropTypes.string,
    viewAllLabel: PropTypes.string,
};

export default BookSlider;
