// Agent-readable output, written after the normal build (called from
// generate-og-pages.cjs once every page file exists):
//
//   - /llms.txt                       site summary + key links (llmstxt.org)
//   - index.md next to every page      Markdown version of the page; .htaccess
//                                     serves it to agents that send
//                                     "Accept: text/markdown"
//   - a static snapshot inside <div id="root"> of each page: the real headings,
//     books, prices and links in plain HTML, for agents and visitors without
//     JavaScript. Hidden as soon as JavaScript runs (html.js #prerender in
//     index.html) and replaced by React, so shoppers never see it.
//   - homepage: canonical link, Markdown alternate link, ItemList/Offer data
//   - /about /contact /terms /privacy page files (text: src/content/sitePages.json)

const fs = require("fs");
const path = require("path");

const pages = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "content", "sitePages.json"), "utf8"));

const STORE_FACTS = [
  "Original print books imported from abroad - never photocopies.",
  "Cash on delivery anywhere in Bangladesh.",
  "Delivery in about 72 hours inside Dhaka and 3-4 days outside Dhaka.",
  "5-day return if a book arrives damaged or you receive the wrong item.",
  "Out-of-stock or unlisted books can be pre-ordered from Amazon via Messenger (https://m.me/bookoceanbd).",
];
const CONTACT = { address: "Ullon Bazar, Rampura, Dhaka, Bangladesh", phone: "+88 01568175528", email: "info@bookoceanbd.com", messenger: "https://m.me/bookoceanbd" };

module.exports = function writeAgentFiles({ books, baseHtml, DIST_DIR, SITE_URL, withPageMeta, escapeHtml, slugifyName, bookDiscountPrice, withTrailingSlash, jsonLdScript }) {
  const esc = escapeHtml;
  const titleCase = (s = "") => s.replace(/\b\w/g, (c) => c.toUpperCase());
  const priced = (b) => Number(b.price) > 0;
  const inStock = (b) => b.available !== "false" && priced(b);
  const bookUrl = (b) => withTrailingSlash(`${SITE_URL}/book/${slugifyName(b.name)}/${b._id}`);
  const catUrl = (c) => withTrailingSlash(`${SITE_URL}/books/${encodeURIComponent(c)}`);
  const priceText = (b) => (priced(b) ? `৳${bookDiscountPrice(b).toLocaleString("en-US")}` : "price on request");
  const stockText = (b) => (inStock(b) ? "in stock" : priced(b) ? "out of stock (pre-order available)" : "price on request");
  const mdEsc = (s = "") => String(s).replace(/([\[\]\\`*_])/g, "\\$1");

  // categories by size
  const counts = {};
  books.forEach((b) => { const c = String(b.category || "").toLowerCase().trim(); if (c) counts[c] = (counts[c] || 0) + 1; });
  const categories = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  // shared snapshot chrome (plain HTML, no styling needed)
  const navHtml = `<nav aria-label="Site"><a href="/">Book Ocean BD</a> | <a href="/books/">All books</a> | <a href="/about/">About</a> | <a href="/contact/">Contact</a> | <a href="/terms/">Terms</a> | <a href="/privacy/">Privacy</a></nav>`;
  const footerHtml = `<footer><p>Book Ocean BD - original books in Bangladesh. ${CONTACT.address}. Phone: <a href="tel:+8801568175528">${CONTACT.phone}</a> · Email: <a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · <a href="${CONTACT.messenger}">Messenger</a></p><p><a href="/about/">About us</a> · <a href="/contact/">Contact</a> · <a href="/terms/">Terms &amp; Conditions</a> · <a href="/privacy/">Privacy Policy</a></p></footer>`;
  const mdFooter = `\n---\n\nBook Ocean BD · ${CONTACT.address} · Phone ${CONTACT.phone} · ${CONTACT.email} · ${CONTACT.messenger}\n[About](${SITE_URL}/about/) · [Contact](${SITE_URL}/contact/) · [Terms](${SITE_URL}/terms/) · [Privacy](${SITE_URL}/privacy/)\n`;
  const bookLi = (b) => `<li><a href="${esc(bookUrl(b))}">${esc(b.name)}</a>${b.author ? ` by ${esc(b.author)}` : ""} - ${esc(priceText(b))} (${stockText(b)})</li>`;
  const bookMd = (b) => `- [${mdEsc(b.name)}](${bookUrl(b)})${b.author ? ` by ${mdEsc(b.author)}` : ""} - ${priceText(b)} (${stockText(b)})`;

  const injectSnapshot = (html, innerHtml, mdHref) => {
    let out = html.replace(/<div id="root">\s*<\/div>/, `<div id="root"><div id="prerender">${navHtml}<main>${innerHtml}</main>${footerHtml}</div></div>`);
    if (mdHref && !out.includes('type="text/markdown"')) {
      out = out.replace("</head>", `    <link rel="alternate" type="text/markdown" href="${mdHref}" />\n    <link rel="describedby" type="text/plain" href="/llms.txt" />\n  </head>`);
    }
    return out;
  };
  const writePage = (relDir, html, md) => {
    const dir = path.join(DIST_DIR, ...relDir.split("/").filter(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    if (html !== null) fs.writeFileSync(path.join(dir, "index.html"), html);
    if (md) fs.writeFileSync(path.join(dir, "index.md"), md);
  };
  const readPage = (relDir) => {
    const f = path.join(DIST_DIR, ...relDir.split("/").filter(Boolean), "index.html");
    return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  };

  let mdCount = 0;

  // ---------- book pages ----------
  for (const b of books) {
    if (!b._id || !b.name) continue;
    const rel = `/book/${slugifyName(b.name)}/${b._id}`;
    const html = readPage(rel);
    if (!html) continue;
    const details = [b.cover && `Format: ${b.cover}`, b.category && `Category: ${b.category}`].filter(Boolean);
    const inner = `<p><a href="/">Home</a> › <a href="${esc(catUrl(b.category || ""))}">${esc(titleCase(b.category || "Books"))}</a></p>`
      + `<h1>${esc(b.name)}</h1>`
      + (b.author ? `<p>by <a href="/authorbooks/${encodeURIComponent(b.author)}/">${esc(b.author)}</a></p>` : "")
      + `<p><strong>Price: ${esc(priceText(b))}</strong>${priced(b) && Number(b.price) > bookDiscountPrice(b) ? ` (list price ৳${Number(b.price).toLocaleString("en-US")})` : ""} - ${stockText(b)}</p>`
      + (details.length ? `<p>${esc(details.join(" · "))}</p>` : "")
      + `<p>${STORE_FACTS.slice(0, 3).map(esc).join(" ")}</p>`;
    const md = `# ${b.name}\n\n${b.author ? `by ${b.author}\n\n` : ""}- Price: ${priceText(b)}${priced(b) ? " (BDT)" : ""}\n- Availability: ${stockText(b)}\n${b.cover ? `- Format: ${b.cover}\n` : ""}${b.category ? `- Category: [${titleCase(b.category)}](${catUrl(b.category)})\n` : ""}- Page: ${bookUrl(b)}\n\n## Ordering\n\n${STORE_FACTS.map((f) => `- ${f}`).join("\n")}\n${mdFooter}`;
    writePage(rel, injectSnapshot(html, inner, "index.md"), md);
    mdCount++;
  }

  // ---------- category pages + all books ----------
  const listingPage = (rel, heading, intro, list) => {
    const html = readPage(rel);
    if (!html) return;
    const shown = list.slice().sort((a, b) => Number(inStock(b)) - Number(inStock(a))).slice(0, 200);
    const inner = `<h1>${esc(heading)}</h1><p>${esc(intro)}</p><ul>${shown.map(bookLi).join("")}</ul>`
      + (list.length > shown.length ? `<p>Showing ${shown.length} of ${list.length} books.</p>` : "")
      + `<h2>Categories</h2><ul>${categories.map(([c, n]) => `<li><a href="${esc(catUrl(c))}">${esc(titleCase(c))}</a> (${n})</li>`).join("")}</ul>`;
    const md = `# ${heading}\n\n${intro}\n\n${shown.map(bookMd).join("\n")}\n${list.length > shown.length ? `\nShowing ${shown.length} of ${list.length} books.\n` : ""}\n## Categories\n\n${categories.map(([c, n]) => `- [${titleCase(c)}](${catUrl(c)}) (${n})`).join("\n")}\n${mdFooter}`;
    writePage(rel, injectSnapshot(html, inner, "index.md"), md);
    mdCount++;
  };
  listingPage("/books", "All books", `${books.length} original print books at Book Ocean BD. Prices in BDT, cash on delivery across Bangladesh.`, books);
  for (const [c, n] of categories) {
    listingPage(`/books/${c}`, `${titleCase(c)} books`, `${n} original ${c} books at Book Ocean BD. Prices in BDT, cash on delivery across Bangladesh.`, books.filter((b) => String(b.category || "").toLowerCase().trim() === c));
  }

  // ---------- about / contact / terms / privacy ----------
  for (const [, p] of Object.entries(pages)) {
    const url = withTrailingSlash(`${SITE_URL}${p.path}`);
    const sectionsHtml = p.sections.map((s) => `<h2>${esc(s.heading)}</h2>${s.paragraphs.map((t) => `<p>${s.link ? `<a href="${esc(s.link)}">${esc(t)}</a>` : esc(t)}</p>`).join("")}`).join("");
    const html = injectSnapshot(withPageMeta(baseHtml, { title: p.metaTitle, description: p.description, url }), `<h1>${esc(p.title)}</h1><p>${esc(p.intro)}</p>${sectionsHtml}`, "index.md");
    const md = `# ${p.title}\n\n${p.intro}\n\n${p.sections.map((s) => `## ${s.heading}\n\n${s.paragraphs.map((t) => (s.link ? `[${t}](${s.link})` : t)).join("\n\n")}`).join("\n\n")}\n${mdFooter}`;
    writePage(p.path, html, md);
    mdCount++;
  }

  // ---------- homepage ----------
  const best = books.filter((b) => b.best === "true" && inStock(b)).slice(0, 12);
  const fresh = books.filter((b) => b.newBook === "true" && inStock(b) && !best.includes(b)).slice(0, 12);
  const featured = [...best, ...fresh];
  const homeIntro = "Book Ocean BD is an online book shop in Bangladesh selling original print books - fiction, classics, manga, comics, fantasy, Islamic books and more - with cash on delivery nationwide.";
  const homeInner = `<h1>Online Book Shop in Bangladesh – Buy Original Books</h1><p>${esc(homeIntro)}</p>`
    + `<h2>Best sellers</h2><ul>${best.map(bookLi).join("")}</ul>`
    + `<h2>New arrivals</h2><ul>${fresh.map(bookLi).join("")}</ul>`
    + `<p><a href="/books/">Browse all ${books.length} books</a></p>`
    + `<h2>Shop by category</h2><ul>${categories.map(([c, n]) => `<li><a href="${esc(catUrl(c))}">${esc(titleCase(c))}</a> (${n} books)</li>`).join("")}</ul>`
    + `<h2>Delivery, payment and returns</h2><ul>${STORE_FACTS.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`;
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Featured books at Book Ocean BD",
    itemListElement: featured.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: bookUrl(b),
      item: {
        "@type": "Product",
        name: b.name,
        image: b.image || undefined,
        url: bookUrl(b),
        ...(b.author ? { author: { "@type": "Person", name: b.author } } : {}),
        offers: {
          "@type": "Offer",
          price: bookDiscountPrice(b),
          priceCurrency: "BDT",
          availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          url: bookUrl(b),
        },
      },
    })),
  };
  let home = fs.readFileSync(path.join(DIST_DIR, "index.html"), "utf8");
  home = home.replace("</head>", `    <link rel="canonical" href="${SITE_URL}/" />\n    ${jsonLdScript(itemList)}\n  </head>`);
  home = injectSnapshot(home, homeInner, "/index.md");
  fs.writeFileSync(path.join(DIST_DIR, "index.html"), home);
  const homeMd = `# Book Ocean BD - Online Book Shop in Bangladesh\n\n> ${homeIntro}\n\n## Best sellers\n\n${best.map(bookMd).join("\n")}\n\n## New arrivals\n\n${fresh.map(bookMd).join("\n")}\n\n[Browse all ${books.length} books](${SITE_URL}/books/)\n\n## Shop by category\n\n${categories.map(([c, n]) => `- [${titleCase(c)}](${catUrl(c)}) (${n} books)`).join("\n")}\n\n## Delivery, payment and returns\n\n${STORE_FACTS.map((f) => `- ${f}`).join("\n")}\n${mdFooter}`;
  fs.writeFileSync(path.join(DIST_DIR, "index.md"), homeMd);
  mdCount++;

  // ---------- llms.txt ----------
  const llms = `# Book Ocean BD

> ${homeIntro}

Book Ocean BD (${SITE_URL}), based at ${CONTACT.address}, sells ${books.length} original print books across ${categories.length} categories. Prices are in Bangladeshi Taka (BDT). Customers order on the website and pay cash on delivery.

${STORE_FACTS.map((f) => `- ${f}`).join("\n")}

Every page has a Markdown version: request it with \`Accept: text/markdown\`, or add \`index.md\` to the page URL (for example ${SITE_URL}/index.md).

## Shop

- [All books](${SITE_URL}/books/): the full catalogue with prices and stock
${categories.map(([c, n]) => `- [${titleCase(c)} books](${catUrl(c)}): ${n} books`).join("\n")}

## Store information

${Object.values(pages).map((p) => `- [${p.title}](${withTrailingSlash(`${SITE_URL}${p.path}`)}): ${p.description}`).join("\n")}

## For AI agents

- [MCP server card](${SITE_URL}/.well-known/mcp/server-card.json): read-only MCP server (search books, book details, categories, store info) at https://book-ocean-bd-server.vercel.app/mcp
- The website also registers the same read-only tools for in-browser agents (WebMCP).

## Optional

- [Sitemap](${SITE_URL}/sitemap.xml): every book, category and page
- [Facebook](https://www.facebook.com/bookoceanbd/) · [Instagram](https://www.instagram.com/bookoceanbd/) · [Messenger](${CONTACT.messenger})
`;
  fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), llms);

  return { mdCount, featured: featured.length };
};
