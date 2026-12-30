// Three things, all driven by the same book list fetched once:
//
// 1. A static HTML snapshot per book at dist/book/<name>/<id>/index.html
//    with that book's real Open Graph / Twitter Card meta tags baked
//    directly into the initial HTML.
//
//    Why this exists: this app is a client-rendered SPA. Link-preview
//    crawlers (Facebook, WhatsApp, Messenger) do NOT execute JavaScript, so
//    they only ever see whatever raw HTML Firebase Hosting returns for a
//    given URL - the per-page <title>/meta tags react-helmet injects in
//    BookDetails.jsx are invisible to them. Firebase Hosting serves an
//    exact static file match before falling back to the SPA rewrite, so
//    placing a real file at the exact book URL path fixes this without
//    needing Cloud Functions (which would require upgrading off the free
//    Spark plan).
//
//    Each generated file is the real built dist/index.html with only the
//    <title>/meta tags swapped - same JS/CSS bundle references - so human
//    visitors get the exact same working SPA; React Router boots normally
//    and renders the actual BookDetails page. Only what a crawler sees
//    differs.
//
// 2. A plain, unmodified copy of dist/index.html at every other client-side
//    route the SPA defines (dist/books/index.html, dist/dashboard/allOrders/
//    index.html, etc) - see buildShellPages() below for exactly why.
//
// 3. dist/sitemap.xml, overwriting the stale ~24-URL one that was manually
//    generated once (Sept 2024) and never touched again - it had zero of
//    the actual book pages in it, so search engines could only discover
//    them by crawling links, which doesn't work here either: book listing
//    pages paginate via React state, not the URL, so a crawler can only
//    ever see page 1 of any category. Listing every book URL directly in
//    the sitemap sidesteps that entirely.
//
// Runs automatically after `npm run build` via the "postbuild" script in
// package.json - do not run it standalone before building, it needs the
// freshly-built dist/index.html to know the current hashed asset filenames.

const fs = require("fs");
const path = require("path");

const DIST_DIR = path.join(__dirname, "..", "dist");
const INDEX_HTML_PATH = path.join(DIST_DIR, "index.html");
const API_URL = "https://book-ocean-bd-server.vercel.app/books";
const SITE_URL = "https://bookoceanbd.com";
const FALLBACK_IMAGE = "https://i.ibb.co/yhDbPYf/logo2.jpg";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// matches the same slug pattern used everywhere else in the app
// (Link to={`/book/${name.replace(/\s/g, "_")}/${_id}`})
function slugifyName(name) {
  return (name || "").replace(/\s/g, "_");
}

// Every non-root page this script generates - book pages, /books,
// /books/<category>, /search, /login, /signup - is physically a directory
// with an index.html inside (see buildShellPages/the per-book loop below),
// because that's what lets Hostinger's hcdn edge layer serve it as a real
// static file instead of 404ing (see SHELL_ROUTES' comment). hcdn then
// 301-redirects the no-slash form of any such URL to the slash form.
// Link-preview crawlers (WhatsApp, iMessage, Facebook, Twitter) generally
// don't follow redirects when fetching a share preview, and search engines
// treat a redirecting URL as non-canonical - so every URL this script
// hands out (og:url, sitemap <loc>) needs the trailing slash itself,
// or it's pointing at a redirect instead of the real page.
function withTrailingSlash(url) {
  return url.endsWith("/") ? url : `${url}/`;
}

// matches a whole <meta ...> tag by its property/name attribute, regardless
// of attribute order or whitespace/newlines inside the tag (the source
// index.html spans these across multiple lines, which literal-space regexes
// don't match)
function metaTagRegex(attr, value) {
  return new RegExp(`<meta[^>]*${attr}=["']${value}["'][^>]*>`);
}

function replaceMeta(html, regex, replacement) {
  if (!regex.test(html)) {
    console.warn(`[generate-og-pages] pattern not found in index.html, skipping one replacement: ${regex}`);
    return html;
  }
  return html.replace(regex, replacement);
}

// trims to a search-result-sized description (~160 chars) on a word boundary
function shortDescription(text, fallback) {
  const plain = (text || "").replace(/\s+/g, " ").trim();
  if (!plain) return fallback;
  if (plain.length <= 160) return plain;
  return `${plain.slice(0, 157).replace(/\s+\S*$/, "")}...`;
}

// same as src/utils/imageUrl.js: a right-sized WebP/AVIF from Cloudinary
function optimizedImage(url, width = 640) {
  if (typeof url !== "string" || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  const [base, rest] = url.split("/image/upload/");
  if (/^[a-z]{1,3}_[^/]+\//.test(rest) && !/^v\d+\//.test(rest)) return url;
  return `${base}/image/upload/f_auto,q_auto,c_limit,w_${width}/${rest}`;
}

function bookDiscountPrice(book) {
  const price = Number(book.price) || 0;
  const discountPercent = book.discount ?? 5;
  return parseInt(price - (price * discountPercent) / 100);
}

// <script type="application/ld+json"> - "<" escaped so a book description
// can never close the script tag early
function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

// Puts this page's own <title>, description, canonical URL and Open Graph
// tags into a copy of index.html (search engines and link previews read
// these straight from the HTML, before any JavaScript runs). `extraHead`
// is inserted just before </head>.
function withPageMeta(baseHtml, { title, description, url, image, extraHead = "" }) {
  let html = baseHtml;
  html = replaceMeta(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = replaceMeta(html, metaTagRegex("name", "title"), `<meta name="title" content="${escapeHtml(title)}" />`);
  html = replaceMeta(html, metaTagRegex("name", "description"), `<meta name="description" content="${escapeHtml(description)}" data-rh="true" />`);
  html = replaceMeta(html, metaTagRegex("property", "og:title"), `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = replaceMeta(html, metaTagRegex("property", "og:description"), `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = replaceMeta(html, metaTagRegex("property", "og:url"), `<meta property="og:url" content="${escapeHtml(url)}" />`);
  html = replaceMeta(html, metaTagRegex("name", "twitter:title"), `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  if (image) {
    html = replaceMeta(html, metaTagRegex("property", "og:image"), `<meta property="og:image" content="${escapeHtml(image)}" />`);
    html = replaceMeta(html, metaTagRegex("name", "twitter:image"), `<meta name="twitter:image" content="${escapeHtml(image)}" />`);
  }
  return html.replace("</head>", `    <link rel="canonical" href="${escapeHtml(url)}" />\n    ${extraHead}\n  </head>`);
}

function buildPageFor(book, baseHtml) {
  const title = `Buy ${book.name}${book.author ? ` by ${book.author}` : ""} | Book Ocean BD`;
  const description = shortDescription(
    book.description,
    `Buy ${book.name}${book.author ? ` by ${book.author}` : ""} - original print book, cash on delivery anywhere in Bangladesh.`
  );
  const image = book.image || FALLBACK_IMAGE;
  const url = withTrailingSlash(`${SITE_URL}/book/${slugifyName(book.name)}/${book._id}`);

  const available = book.available !== "false";
  // vite.config.js uses base: "/" (root-relative), so every asset reference
  // in the built index.html already resolves correctly regardless of how
  // deep these generated pages live (/book/<name>/<id>/index.html) - no
  // <base> tag shim needed here.
  const productData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: book.name,
    image: book.image || undefined,
    description,
    category: book.category || undefined,
    ...(book.author ? { author: { "@type": "Person", name: book.author } } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BDT",
      price: bookDiscountPrice(book),
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "Book Ocean BD" },
    },
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      ...(book.category
        ? [{ "@type": "ListItem", position: 2, name: book.category, item: withTrailingSlash(`${SITE_URL}/books/${encodeURIComponent(book.category)}`) }]
        : []),
      { "@type": "ListItem", position: book.category ? 3 : 2, name: book.name, item: url },
    ],
  };
  // start downloading the cover before any JavaScript runs
  const preload = book.image ? `<link rel="preload" as="image" href="${escapeHtml(optimizedImage(book.image, 640))}" fetchpriority="high" />\n    ` : "";
  return withPageMeta(baseHtml, {
    title,
    description,
    url,
    image,
    extraHead: `${preload}${jsonLdScript(productData)}\n    ${jsonLdScript(breadcrumbs)}`,
  });
}

// /books/<category>/ - its own title, description and canonical URL
function buildCategoryPage(category, count, baseHtml) {
  const label = category.replace(/\b\w/g, (c) => c.toUpperCase());
  return withPageMeta(baseHtml, {
    title: `Buy ${label} Books Online in Bangladesh | Book Ocean BD`,
    description: `Shop ${count} original ${category} books at Book Ocean BD. Authentic print editions, best prices and cash on delivery anywhere in Bangladesh.`,
    url: withTrailingSlash(`${SITE_URL}/books/${encodeURIComponent(category)}`),
  });
}

// pages that should never appear in search results
function withNoIndex(baseHtml) {
  return baseHtml.replace("</head>", `    <meta name="robots" content="noindex, follow" />\n  </head>`);
}

const STATIC_ROUTES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/books", priority: "0.9", changefreq: "daily" },
  { path: "/about", priority: "0.4", changefreq: "monthly" },
  { path: "/contact", priority: "0.4", changefreq: "monthly" },
  { path: "/terms", priority: "0.2", changefreq: "yearly" },
  { path: "/privacy", priority: "0.2", changefreq: "yearly" },
  // /search, /login and /signup were listed here - they have no content of
  // their own worth ranking, so they're kept out of the sitemap (and marked
  // noindex - see NOINDEX_ROUTES)
];

// Routes that need a physical index.html on disk purely so a hard
// reload/deep link/bookmark doesn't 404 - NOT meant for search engines
// (dashboard pages are behind client-side auth, checkout has no content
// worth indexing), so these are deliberately kept out of the sitemap.
//
// Why this is needed at all: the site's .htaccess has a standard SPA
// catch-all rewrite (any unmatched path -> /index.html), which is correct
// and is exactly what makes /book/<name>/<id>/ work when that literal file
// doesn't exist. But Hostinger's "hcdn" edge layer in front of this hosting
// account was found to serve its own canned 404 for any path that isn't a
// literal file on disk, WITHOUT ever invoking Apache/.htaccess to run that
// rewrite - confirmed by every non-root, non-pre-generated route 404ing on
// direct load (e.g. reloading /dashboard/allOrders) while a literal file
// path like /book/women/<id>/ works fine. Since hcdn only serves what
// physically exists, the fix is the same one already used for book pages:
// put a real file at each of these URLs. It's the exact same built SPA
// shell - React Router boots normally and renders whatever route matches
// the current URL, same as if index.html rewrite had worked.
const SHELL_ROUTES = [
  "/books",
  "/search",
  "/login",
  "/signup",
  "/checkout",
  "/dashboard/adminhome",
  "/dashboard/addBook",
  "/dashboard/addBanner",
  "/dashboard/manageBanner",
  "/dashboard/manageBooks",
  "/dashboard/allUsers",
  "/dashboard/allOrders",
  "/dashboard/userhome",
  "/dashboard/orderHistory",
  "/dashboard/myProfile",
  "/dashboard/updateBook", // the book comes after "?": /dashboard/updateBook/?id=...
  // pre-orders (pages that differ per pre-order take the number/id after
  // "?", e.g. /pre-order/status/?n=PO-ABC, so one shell serves them all)
  "/pre-order",
  "/pre-order/status",
  "/dashboard/myPreorders",
  "/dashboard/preorders",
  "/dashboard/preorder",
  "/dashboard/preorderSettings",
  "/dashboard/preorderPayments",
  "/dashboard/preorderGroups",
  "/dashboard/backInStock",
  "/dashboard/bookDrafts",
];

const NOINDEX_PREFIXES = ["/search", "/login", "/signup", "/checkout", "/dashboard"];

function buildShellPages(baseHtml, books) {
  let count = 0;
  const write = (route, html) => {
    const dir = path.join(DIST_DIR, ...route.split("/").filter(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), html);
    count++;
  };

  for (const route of SHELL_ROUTES) {
    if (route === "/books") {
      write(route, withPageMeta(baseHtml, {
        title: "All Books - Buy Original Books Online in Bangladesh | Book Ocean BD",
        description: `Browse ${books.length} original print books - fiction, classics, manga, Islamic and more. Cash on delivery anywhere in Bangladesh.`,
        url: `${SITE_URL}/books/`,
      }));
    } else if (NOINDEX_PREFIXES.some((p) => route.startsWith(p))) {
      write(route, withNoIndex(baseHtml));
    } else {
      write(route, baseHtml);
    }
  }

  // /books/:category is also dynamic but fully enumerable from the live
  // category list, same idea as the per-book pages above
  const counts = books.reduce((acc, b) => {
    if (b.category) acc[b.category] = (acc[b.category] || 0) + 1;
    return acc;
  }, {});
  for (const [category, n] of Object.entries(counts)) {
    write(`/books/${category}`, buildCategoryPage(category, n, baseHtml));
  }
  return count;
}

function xmlEscape(str = "") {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildSitemap(books) {
  const today = new Date().toISOString().slice(0, 10);
  const categories = [...new Set(books.map((b) => b.category).filter(Boolean))];

  const urlEntries = [
    ...STATIC_ROUTES.map(({ path: p, priority, changefreq }) => ({
      loc: withTrailingSlash(`${SITE_URL}${p}`),
      priority,
      changefreq,
    })),
    ...categories.map((category) => ({
      loc: withTrailingSlash(`${SITE_URL}/books/${encodeURIComponent(category)}`),
      priority: "0.7",
      changefreq: "weekly",
    })),
    ...books
      .filter((b) => b._id && b.name)
      .map((book) => ({
        loc: withTrailingSlash(`${SITE_URL}/book/${slugifyName(book.name)}/${book._id}`),
        priority: "0.8",
        changefreq: "weekly",
      })),
  ];

  const body = urlEntries
    .map(
      ({ loc, priority, changefreq }) => `<url>
<loc>${xmlEscape(loc)}</loc>
<lastmod>${today}</lastmod>
<changefreq>${changefreq}</changefreq>
<priority>${priority}</priority>
</url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

async function main() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    console.error(`[generate-og-pages] ${INDEX_HTML_PATH} not found - run "npm run build" first.`);
    process.exit(1);
  }
  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, "utf8");

  console.log("[generate-og-pages] fetching book list...");
  const res = await fetch(API_URL);
  if (!res.ok) {
    console.error(`[generate-og-pages] failed to fetch books: HTTP ${res.status} - skipping (build output is still valid, just without per-book preview pages)`);
    return;
  }
  const books = await res.json();
  console.log(`[generate-og-pages] generating preview pages for ${books.length} books...`);

  let ok = 0;
  let skipped = 0;
  for (const book of books) {
    if (!book._id || !book.name) {
      skipped++;
      continue;
    }
    const dir = path.join(DIST_DIR, "book", slugifyName(book.name), String(book._id));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), buildPageFor(book, baseHtml));
    ok++;
  }
  console.log(`[generate-og-pages] done - ${ok} pages generated${skipped ? `, ${skipped} skipped (missing id/name)` : ""}.`);

  const shellCount = buildShellPages(baseHtml, books);

  // /authorbooks/<author>/ - a real page file per author with its own title,
  // so direct visits, refreshes and link previews never depend on the host's
  // catch-all fallback (and never show the home page's title)
  const authorCounts = books.reduce((acc, b) => {
    const a = (b.author || "").trim();
    // skip names that can't be a single folder name
    if (a && !/[\/\\?%*:|"<>]/.test(a) && a !== "." && a !== "..") acc[a] = (acc[a] || 0) + 1;
    return acc;
  }, {});
  let authorPages = 0;
  for (const [author, n] of Object.entries(authorCounts)) {
    const dir = path.join(DIST_DIR, "authorbooks", author);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), withPageMeta(baseHtml, {
      title: `Books by ${author} - Buy Online in Bangladesh | Book Ocean BD`,
      description: `Shop ${n} original book${n === 1 ? "" : "s"} by ${author} at Book Ocean BD. Authentic print editions with cash on delivery across Bangladesh.`,
      url: withTrailingSlash(`${SITE_URL}/authorbooks/${encodeURIComponent(author)}`),
    }));
    authorPages++;
  }
  console.log(`[generate-og-pages] wrote ${authorPages} author pages.`);
  console.log(`[generate-og-pages] wrote ${shellCount} SPA shell pages (fixes hard-reload 404s on routes with no matching literal file).`);

  const sitemapPath = path.join(DIST_DIR, "sitemap.xml");
  fs.writeFileSync(sitemapPath, buildSitemap(books));

  // agent-readable files: llms.txt, index.md per page, no-JS page snapshots,
  // homepage product data, about/contact/terms/privacy pages
  const agent = require("./agent-files.cjs")({
    books, baseHtml, DIST_DIR, SITE_URL, withPageMeta, escapeHtml, slugifyName, bookDiscountPrice, withTrailingSlash, jsonLdScript,
  });
  console.log(`[generate-og-pages] wrote llms.txt, ${agent.mdCount} Markdown pages, ${agent.featured} featured products on the homepage.`);
  console.log(`[generate-og-pages] wrote sitemap.xml with ${STATIC_ROUTES.length} static + ${new Set(books.map((b) => b.category)).size} category + ${ok} book URLs.`);
}

// Every file the web server must read has to be readable by "others":
// files 644, folders 755. A file copied from public/ keeps its permissions,
// and the upload keeps them too - robots.txt, sitemap.xml, ads.txt and
// .htaccess once went up as owner-only (700) and Hostinger answered 403.
function makeReadable(dir) {
  let fixed = 0;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      const want = entry.isDirectory() ? 0o755 : 0o644;
      if ((fs.statSync(full).mode & 0o777) !== want) { fs.chmodSync(full, want); fixed++; }
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(dir);
  return fixed;
}

main()
  .catch((err) => {
    // never fail the build over this - a missing preview page is much better
    // than a broken deploy
    console.error("[generate-og-pages] failed, continuing anyway:", err.message);
  })
  .finally(() => {
    try {
      const fixed = makeReadable(DIST_DIR);
      console.log(`[generate-og-pages] file permissions: ${fixed ? `${fixed} made readable` : "all readable"}.`);
    } catch (err) {
      console.error("[generate-og-pages] could not set file permissions:", err.message);
    }
  });
