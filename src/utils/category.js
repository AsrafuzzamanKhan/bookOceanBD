// Book categories are stored lowercase ("fantasy", "classics") and the
// category page matches the URL exactly - but banners were saved with the
// Add Banner form's own spelling ("Fantasy", "Classic"), so their links led
// to empty /books/Fantasy pages (and duplicate URLs for search engines).
// Always build category links through this.
const CATEGORY_ALIASES = { classic: 'classics', 'non fiction': 'non-fiction', nonfiction: 'non-fiction' };

export const normalizeCategory = (category) => {
    const c = String(category || '').trim().toLowerCase();
    return CATEGORY_ALIASES[c] || c;
};

export const categoryPath = (category) => {
    const c = normalizeCategory(category);
    return c ? `/books/${c}` : '/books';
};
