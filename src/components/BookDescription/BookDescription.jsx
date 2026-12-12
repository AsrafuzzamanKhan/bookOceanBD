import { useState } from "react";
import PropTypes from "prop-types";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";

const coverLabels = {
    hardcover: 'Hardcover',
    paperback: 'Paperback',
    'leather bound': 'Leather Bound',
};

// Descriptions are pasted from Amazon and often start with leftover section
// labels ("Product description Review ...") - drop those so the text starts
// with the actual description.
// Amazon copy-pastes also carry invisible direction marks (U+200E etc.)
const stripMarks = (text = '') => String(text).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');

const cleanDescription = (text = '') =>
    stripMarks(text)
        .replace(/^\s*product description\s*/i, '')
        .replace(/^\s*(?:[Rr]eview|[Aa]bout the [Aa]uthor)\s+(?=[A-Z"'“])/, '')
        .trim();

const capitalizeFirst = (value) => (typeof value === 'string' && value ? value.charAt(0).toUpperCase() + value.slice(1) : value);

// Publisher is sometimes pasted with its labels, e.g.
// "Publisher : Corsair Publication date : 12 December 2019"
const parsePublisher = (value = '') => {
    const raw = stripMarks(value).replace(/^\s*publisher\s*:\s*/i, '');
    const [publisher, published] = raw.split(/\s*publication date\s*:\s*/i);
    return { publisher: publisher?.trim(), published: published?.trim() };
};

const COLLAPSED_CHARS = 700;

// Takes the book as a prop from BookDetails.jsx (which fetches the full
// record via GET /books/:id) - the shared all-books list doesn't include
// description/specs.
const BookDescription = ({ book, loading = false }) => {
    const [expanded, setExpanded] = useState(false);
    if (!book) return null;

    const description = cleanDescription(book.description);
    const isLong = description.length > COLLAPSED_CHARS;
    const { publisher, published } = parsePublisher(book.publisher);

    const specs = [
        ['Author', book.author],
        ['Publisher', publisher],
        ['Published', published],
        ['Language', capitalizeFirst(book.language)],
        ['Format', coverLabels[book.cover] || book.cover],
        ['Pages', book.page && String(book.page).replace(/\s*pages?/i, '')],
        ['ISBN-10', book.isbn10],
        ['ISBN-13', book.isbn13],
        ['Weight', book.itemWeight],
        ['Dimensions', book.dimensions],
    ].filter(([, value]) => value);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 mt-10">
            {/* description */}
            <section className="lg:col-span-7 lg:order-2 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 md:p-8" aria-labelledby="about-book">
                <h2 id="about-book" className="text-xl font-bold text-gray-900 dark:text-white">About this book</h2>
                {loading ? (
                    <div className="mt-4 space-y-2.5 animate-pulse" aria-label="Loading description">
                        {[100, 95, 98, 90, 60].map((w, i) => <div key={i} className="h-3.5 rounded bg-gray-200 dark:bg-gray-700" style={{ width: `${w}%` }} />)}
                    </div>
                ) : description ? (
                    <>
                        <div className="relative mt-4">
                            <p
                                id="book-description"
                                className={`text-[15px] leading-7 text-gray-700 dark:text-gray-300 whitespace-pre-line max-w-prose ${!expanded && isLong ? 'line-clamp-[9]' : ''}`}
                            >
                                {description}
                            </p>
                            {!expanded && isLong && (
                                <div className="pointer-events-none absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-white dark:from-gray-800" aria-hidden="true" />
                            )}
                        </div>
                        {isLong && (
                            <button
                                onClick={() => setExpanded(!expanded)}
                                aria-expanded={expanded}
                                aria-controls="book-description"
                                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                            >
                                {expanded ? <>Show less <FiChevronUp /></> : <>Read more <FiChevronDown /></>}
                            </button>
                        )}
                    </>
                ) : (
                    <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">No description available for this book yet.</p>
                )}
            </section>

            {/* specs */}
            <section className="lg:col-span-5 lg:order-1 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 md:p-8 self-start" aria-labelledby="book-details">
                <h2 id="book-details" className="text-xl font-bold text-gray-900 dark:text-white">Book details</h2>
                <dl className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
                    {specs.map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-6 py-3">
                            <dt className="text-sm text-gray-500 dark:text-gray-400 shrink-0">{label}</dt>
                            <dd className="text-sm font-medium text-gray-900 dark:text-gray-100 text-right break-words">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>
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
