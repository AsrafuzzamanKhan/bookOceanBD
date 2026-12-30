import { useState } from "react";
import PropTypes from "prop-types";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { cleanField, coverLabel, parsePublisher, shownField, shownIsbn, shownMeasure, stripMarks } from "../../utils/bookFields";

// Descriptions are pasted from Amazon and often start with leftover section
// labels ("Product description Review ...") - drop those so the text starts
// with the actual description.
const cleanDescription = (text = '') =>
    stripMarks(cleanField(text))
        .replace(/^\s*product description\s*/i, '')
        .replace(/^\s*(?:[Rr]eview|[Aa]bout the [Aa]uthor)\s+(?=[A-Z"'“])/, '')
        .trim();

// Some descriptions are only a leftover label, an author name or the book's
// own title ("0", "Various", "Select Guide Rating") - not worth a section.
const MIN_DESCRIPTION_CHARS = 15;
const normalize = (text = '') => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '');
const shownDescription = (text, name) => {
    const d = cleanDescription(text);
    if (d.length < MIN_DESCRIPTION_CHARS || !/[a-z]/i.test(d)) return '';
    if (/^select guide rating$/i.test(d)) return '';
    if (name && normalize(d) === normalize(name)) return '';
    return d;
};

const capitalizeFirst = (value) => (typeof value === 'string' && value ? value.charAt(0).toUpperCase() + value.slice(1) : value);

const COLLAPSED_CHARS = 600;

// Takes the book as a prop from BookDetails.jsx (which fetches the full
// record via GET /books/:id) - the shared all-books list doesn't include
// description/specs. Missing values ("", "-", "N/A", "0", "Pick one", junk
// ISBNs) are never shown, and
// "About this book" is left out entirely when there's no description.
const BookDescription = ({ book, loading = false }) => {
    const [expanded, setExpanded] = useState(false);
    if (!book) return null;

    const description = shownDescription(book.description, book.name);
    const isLong = description.length > COLLAPSED_CHARS;
    const { publisher, published } = parsePublisher(book.publisher);
    const pages = shownMeasure(book.page);
    const showAbout = loading || !!description;

    const specs = [
        ['Author', shownField(book.author)],
        ['Publisher', publisher],
        ['Published', published],
        ['Language', capitalizeFirst(shownField(book.language))],
        ['Format', coverLabel(book.cover) || shownField(book.cover)],
        ['Pages', pages && String(pages).replace(/\s*pages?/i, '')],
        ['ISBN-10', shownIsbn(book.isbn10, 10)],
        ['ISBN-13', shownIsbn(book.isbn13, 13)],
        ['Weight', shownMeasure(book.itemWeight)],
        ['Dimensions', shownMeasure(book.dimensions)],
    ].filter(([, value]) => value);

    if (!showAbout && specs.length === 0) return null;

    return (
        // same 2/5 + 3/5 columns and gap as the cover/buy box above, so both rows share edges
        <div className={`grid grid-cols-1 gap-5 md:gap-8 lg:gap-10 mt-8 ${showAbout ? 'lg:grid-cols-5' : ''}`}>
            {showAbout && (
                <section className="lg:col-span-3 lg:order-2 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-5 md:p-7" aria-labelledby="about-book">
                    <h2 id="about-book" className="text-xl font-bold text-gray-900 dark:text-white">About this book</h2>
                    {loading ? (
                        <div className="mt-4 space-y-2.5 animate-pulse" aria-label="Loading description">
                            {[100, 95, 98, 90, 60].map((w, i) => <div key={i} className="h-3.5 rounded bg-gray-200 dark:bg-gray-700" style={{ width: `${w}%` }} />)}
                        </div>
                    ) : (
                        <>
                            <div className="relative mt-3">
                                <p
                                    id="book-description"
                                    className={`text-[15px] leading-7 text-gray-800 dark:text-gray-200 whitespace-pre-line max-w-prose break-words ${!expanded && isLong ? 'line-clamp-[8]' : ''}`}
                                >
                                    {description}
                                </p>
                                {!expanded && isLong && (
                                    <div className="pointer-events-none absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-white dark:from-gray-800" aria-hidden="true" />
                                )}
                            </div>
                            {isLong && (
                                <button
                                    type="button"
                                    onClick={() => setExpanded(!expanded)}
                                    aria-expanded={expanded}
                                    aria-controls="book-description"
                                    className="mt-1 h-11 inline-flex items-center gap-1 px-1 rounded text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                                >
                                    {expanded ? <>Show less <FiChevronUp aria-hidden="true" /></> : <>Read more <FiChevronDown aria-hidden="true" /></>}
                                </button>
                            )}
                        </>
                    )}
                </section>
            )}

            {specs.length > 0 && (
                <section
                    className={`${showAbout ? 'lg:col-span-2 lg:order-1' : ''} rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-5 md:p-7 self-start`}
                    aria-labelledby="book-details"
                >
                    <h2 id="book-details" className="text-xl font-bold text-gray-900 dark:text-white">Book details</h2>
                    {/* label and value side by side, close together; two columns
                        of rows on wide screens when there's room */}
                    <dl className={`mt-3 grid grid-cols-1 ${showAbout ? '' : 'md:grid-cols-2 md:gap-x-10'}`}>
                        {specs.map(([label, value]) => (
                            <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-2.5 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                                <dt className="text-sm text-gray-600 dark:text-gray-400">{label}</dt>
                                <dd className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words min-w-0">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}
        </div>
    )
}

BookDescription.propTypes = {
    loading: PropTypes.bool,
    book: PropTypes.shape({
        name: PropTypes.string,
        author: PropTypes.string,
        language: PropTypes.string,
        publisher: PropTypes.string,
        cover: PropTypes.string,
        page: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        isbn10: PropTypes.string,
        isbn13: PropTypes.string,
        itemWeight: PropTypes.string,
        dimensions: PropTypes.string,
        description: PropTypes.string,
    }),
};

export default BookDescription
