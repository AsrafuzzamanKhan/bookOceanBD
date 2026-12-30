// Book fields are typed by hand in the admin form and imported from sheets,
// so "no value" shows up as "", "-", "N/A", "n/a", "none" and so on.
// Use these helpers wherever a book field is shown so a missing value is
// hidden everywhere the same way, instead of printing "by -".

const MISSING_VALUES = new Set(['', '-', '--', '—', 'n/a', 'na', 'none', 'null', 'undefined', 'unknown']);

export const isMissing = (value) => {
    if (value === null || value === undefined) return true;
    return MISSING_VALUES.has(String(value).trim().toLowerCase());
};

// The value trimmed, or '' when it counts as missing.
export const cleanField = (value) => (isMissing(value) ? '' : String(value).trim());

// "paperback" -> "Paperback", "hardcover" -> "Hardcover",
// "leather bound" -> "Leather bound". Anything else (old free-text values)
// is not shown, as before.
const COVER_LABELS = {
    paperback: 'Paperback',
    hardcover: 'Hardcover',
    'leather bound': 'Leather bound',
};
export const coverLabel = (cover) => COVER_LABELS[String(cover || '').trim().toLowerCase()] || '';

// Price after the book's own discount - same rule as everywhere else on
// the site (falls back to 5% for books that predate the discount field).
export const discountPercentOf = (book) => book?.discount ?? 5;
export const salePriceOf = (book) => {
    const price = Number(book?.price) || 0;
    return parseInt(price - (price * discountPercentOf(book)) / 100);
};

// a book can be bought online only if it's marked available AND has a price
export const hasPriceOf = (book) => Number(book?.price) > 0;
export const isBuyable = (book) => book?.available !== 'false' && hasPriceOf(book);

// Amazon copy-pastes carry invisible direction marks (U+200E etc.)
export const stripMarks = (text = '') => String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');

// Publisher is sometimes pasted with its labels, e.g.
// "Publisher : Corsair Publication date : 12 December 2019" or with an
// "ASIN : ..." tail. Returns the clean name and date ('' when missing).
export const parsePublisher = (value = '') => {
    const raw = stripMarks(value).replace(/^\s*publisher\s*:\s*/i, '');
    const [publisher = '', published = ''] = raw.split(/\s*publication date\s*:\s*/i);
    const name = publisher.split(/\s*ASIN\s*:/i)[0];
    return { publisher: cleanField(name), published: cleanField(published.split(/\s*ASIN\s*:/i)[0]) };
};

// "<title> by <author>" when the author is known, else just the title
export const titleWithAuthor = (book) => {
    const author = cleanField(book?.author);
    return author ? `${book?.name} by ${author}` : `${book?.name ?? ''}`;
};

// ---- display checks for the book details page ----
// Imported data also uses "0" and the admin form's "Pick one" as a blank,
// and ISBN/weight/page fields sometimes hold junk ("1", an Amazon ASIN,
// "0 g"). These return '' for anything that isn't a real value so the row
// (or chip) is simply left out.
const PLACEHOLDERS = /^(0|pick one|select|select one)$/i;
export const shownField = (value) => {
    const v = stripMarks(cleanField(value));
    return PLACEHOLDERS.test(v) ? '' : v;
};
// ISBN-10: 9 digits + digit/X. ISBN-13: 13 digits. Hyphens/spaces allowed.
export const shownIsbn = (value, length) => {
    const v = shownField(value);
    const compact = v.replace(/[\s-]/g, '');
    const ok = length === 10 ? /^\d{9}[\dXx]$/.test(compact) : /^\d{13}$/.test(compact);
    return ok ? v : '';
};
// needs at least one non-zero number ("0", "0 g", "N/A" are hidden)
export const shownMeasure = (value) => {
    const v = shownField(value);
    return /[1-9]/.test(v) ? v : '';
};
