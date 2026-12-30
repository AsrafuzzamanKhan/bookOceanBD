// WebMCP: tools that AI agents running in the visitor's browser can call
// (navigator.modelContext - an experimental browser API). All of them are
// read-only: they look things up, they never order, add to cart or log in.
// Browsers without WebMCP skip this file entirely.
import sitePages from '../content/sitePages.json';

const API = 'https://book-ocean-bd-server.vercel.app';
const SITE = 'https://bookoceanbd.com';

const slug = (name) => String(name || '').replace(/\s/g, '_');
const finalPrice = (b) => {
    const price = Number(b.price) || 0;
    return parseInt(price - (price * (b.discount ?? 5)) / 100);
};
const toResult = (b) => ({
    id: b._id,
    title: b.name,
    author: b.author,
    category: b.category,
    price_bdt: finalPrice(b),
    list_price_bdt: Number(b.price) || 0,
    in_stock: b.available !== 'false' && Number(b.price) > 0,
    url: `${SITE}/book/${slug(b.name)}/${b._id}/`,
});
const cleanPublisher = (value) => {
    const raw = String(value || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/^\s*publisher\s*:\s*/i, '');
    const [publisher, published] = raw.split(/\s*publication date\s*:\s*/i);
    return { publisher: publisher?.trim() || undefined, published: published?.trim() || undefined };
};
const text = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });

let booksCache;
const allBooks = async () => {
    if (!booksCache) booksCache = fetch(`${API}/books`).then((r) => r.json());
    return booksCache;
};

const TOOLS = [
    {
        name: 'search_books',
        description: 'Search the Book Ocean BD catalogue (original print books sold in Bangladesh) by title, author or category. Returns matching books with price in BDT, stock status and page URL.',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Words from the book title or author name, e.g. "harry potter" or "colleen hoover".' },
                category: { type: 'string', description: 'Optional category, e.g. "fantasy", "manga", "islamic".' },
                in_stock_only: { type: 'boolean', description: 'Only return books that can be ordered now.' },
                limit: { type: 'number', description: 'Maximum results (1-50, default 10).' },
            },
            required: ['query'],
        },
        annotations: { readOnlyHint: true },
        async execute({ query = '', category, in_stock_only = false, limit = 10 } = {}) {
            const words = String(query).toLowerCase().split(/\s+/).filter(Boolean);
            const cat = category ? String(category).toLowerCase().trim() : null;
            const results = (await allBooks())
                .filter((b) => !cat || String(b.category || '').toLowerCase() === cat)
                .filter((b) => { const hay = `${b.name} ${b.author}`.toLowerCase(); return words.every((w) => hay.includes(w)); })
                .map(toResult)
                .filter((b) => !in_stock_only || b.in_stock)
                .sort((a, b) => Number(b.in_stock) - Number(a.in_stock))
                .slice(0, Math.min(Math.max(Number(limit) || 10, 1), 50));
            return text({ count: results.length, results });
        },
    },
    {
        name: 'get_book_details',
        description: 'Get full details of one book by its id (from search_books): description, publisher, pages, language, ISBN, price and stock.',
        inputSchema: {
            type: 'object',
            properties: { id: { type: 'string', description: 'The book id, e.g. "668d5a22a5cdc6095196eff5".' } },
            required: ['id'],
        },
        annotations: { readOnlyHint: true },
        async execute({ id } = {}) {
            const res = await fetch(`${API}/books/${encodeURIComponent(id)}`);
            if (!res.ok) return text({ error: 'Book not found' });
            const b = await res.json();
            return text({
                ...toResult(b),
                description: String(b.description || '').replace(/\s+/g, ' ').trim().slice(0, 2000),
                format: b.cover, pages: b.page, language: b.language, ...cleanPublisher(b.publisher),
                isbn10: b.isbn10, isbn13: b.isbn13, quantity_available: b.quantity,
            });
        },
    },
    {
        name: 'list_categories',
        description: 'List all book categories at Book Ocean BD with how many books each has and the category page URL.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
        async execute() {
            const counts = {};
            (await allBooks()).forEach((b) => { const c = String(b.category || '').toLowerCase(); if (c) counts[c] = (counts[c] || 0) + 1; });
            return text(Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, books]) => ({ name, books, url: `${SITE}/books/${encodeURIComponent(name)}/` })));
        },
    },
    {
        name: 'get_store_info',
        description: 'Book Ocean BD store information: delivery areas and times, payment method, returns, pre-orders and contact details.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
        async execute() {
            return text({
                name: 'Book Ocean BD', website: SITE, country: 'Bangladesh', currency: 'BDT',
                payment: 'Cash on delivery',
                delivery: 'Nationwide. About 72 hours inside Dhaka, 3-4 days outside Dhaka.',
                returns: 'Within 5 days if a book arrives damaged or the wrong item is received.',
                preorders: "Can't find a book? Send a free request at https://bookoceanbd.com/pre-order and we'll check the price and availability.",
                address: 'Ullon Bazar, Rampura, Dhaka, Bangladesh',
                contact: { phone: '+8801568175528', email: 'info@bookoceanbd.com', messenger: 'https://m.me/bookoceanbd' },
                pages: Object.values(sitePages).map((p) => ({ title: p.title, url: `${SITE}${p.path}/` })),
            });
        },
    },
];

export const registerWebMcpTools = () => {
    const mc = typeof navigator !== 'undefined' ? navigator.modelContext : undefined;
    if (!mc) return;
    try {
        if (typeof mc.registerTool === 'function') TOOLS.forEach((tool) => mc.registerTool(tool));
        else if (typeof mc.provideContext === 'function') mc.provideContext({ tools: TOOLS });
    } catch (err) {
        // never let an experimental browser API break the shop
        console.warn('WebMCP registration failed', err);
    }
};
