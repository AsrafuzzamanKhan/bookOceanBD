import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { optimizedImage } from "../../utils/imageUrl";
import RelatedBooks from "../RelatedBooks/RelatedBooks";
import { showSuccessToast, showErrorToast } from "../../utils/toast";
import { useEffect, useRef, useState } from "react";
import {
    FiBookOpen, FiChevronRight, FiCreditCard, FiEdit2, FiGlobe, FiHome, FiLayers, FiMinus, FiPlus, FiRotateCcw,
    FiShare2, FiShield, FiShoppingCart, FiTruck, FiX, FiZoomIn,
} from "react-icons/fi";
import { FaAmazon } from "react-icons/fa";
import Button from "../Shared/Button/Button";
import NotifyMe from "./NotifyMe";
import { categoryPath } from "../../utils/category";

import useAdmin from "../../hooks/useAdmin";
import useAddToCart from "../../hooks/useAddToCart";
import BookDescription from "../BookDescription/BookDescription";
import { Helmet } from "react-helmet-async";
import { trackPixelEvent } from "../../utils/fbPixel";
import { formatTaka } from "../../utils/price";
import { NORMAL_DELIVERY_CHARGE } from "../../utils/delivery";
import {
    cleanField, coverLabel, discountPercentOf, shownField, shownMeasure, hasPriceOf, parsePublisher, salePriceOf, stripMarks, titleWithAuthor,
} from "../../utils/bookFields";

// shown under the buy box - same facts as the home page FAQ
const SERVICE_INFO = [
    { icon: FiTruck, title: 'Delivery across Bangladesh', text: 'About 72 hours inside Dhaka, 3-4 days outside Dhaka.' },
    { icon: FiCreditCard, title: 'Cash on delivery', text: 'Pay when your book arrives - no advance payment.' },
    { icon: FiShield, title: '100% original print', text: 'Imported original editions, never photocopies.' },
    { icon: FiRotateCcw, title: '5-day easy return', text: 'Damaged or wrong book? Return it within 5 days.' },
];
// out of stock = a pre-order, which has its own terms (same as the pre-order rules)
const PREORDER_SERVICE_INFO = [
    { icon: FiTruck, title: 'Imported for you', text: 'We give you the estimated arrival date with your quote.' },
    { icon: FiCreditCard, title: 'Advance for pre-orders', text: 'Pay 20-50% of the book price by bKash or Nagad after you accept the quote. The rest is cash on delivery.' },
    { icon: FiShield, title: '100% original print', text: 'Imported original editions, never photocopies.' },
    { icon: FiRotateCcw, title: 'Damaged or wrong book', text: 'Tell us within 3 days of delivery, with photos, and we will take it back.' },
];

// "Only X left" shows at or below this many copies (real stock count only)
const LOW_STOCK = 5;

const smallBtn = 'inline-flex items-center gap-1.5 h-11 px-3 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600';
const stepBtn = 'w-11 h-11 inline-flex items-center justify-center text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600';

const BookDetails = () => {

    const { id } = useParams()
    const [isAdmin] = useAdmin()
    const { addToCart } = useAddToCart()
    const [busy, setBusy] = useState(null) // 'cart' | 'buy' while a request runs

    // click-to-zoom lightbox for the cover image
    const [fullImg, setFullImg] = useState(false);
    const zoomButtonRef = useRef(null);
    const closeButtonRef = useRef(null);
    // full-size cover finished downloading - reset per book so moving to a
    // related book shows its thumbnail first, not the previous book's cover
    const [loadedCoverId, setLoadedCoverId] = useState(null);
    const coverLoaded = loadedCoverId === id;

    // lightbox: Escape closes it, focus moves into it and back to the cover
    // button afterwards, and the page behind doesn't scroll while it's open
    useEffect(() => {
        if (!fullImg) return;
        const opener = zoomButtonRef.current;
        closeButtonRef.current?.focus();
        const onKey = (event) => {
            if (event.key === 'Escape') setFullImg(false);
            // keep Tab on the close button - it's the only control inside
            if (event.key === 'Tab') { event.preventDefault(); closeButtonRef.current?.focus(); }
        };
        document.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            opener?.focus();
        };
    }, [fullImg]);

    // Fetched by id directly (full document, description included) rather
    // than filtered out of the shared all-books list - that list deliberately
    // excludes description now (see GET /books on the server) since it's
    // the single largest field on every book and isn't used anywhere else
    // that list feeds; only this page needs it.
    // While the full record (with description) loads, start from the same
    // book in the already-loaded/cached book list - so the cover, title and
    // price show instantly instead of after the request finishes.
    const queryClient = useQueryClient()
    const { data: productDetails, isPlaceholderData } = useQuery({
        queryKey: ['book', id],
        queryFn: async () => {
            const res = await fetch(`https://book-ocean-bd-server.vercel.app/books/${id}`)
            if (!res.ok) return null
            return res.json()
        },
        enabled: !!id,
        placeholderData: () => queryClient.getQueryData(['booksData'])?.find((b) => b._id === id),
    })
    // per-book discount, replacing the old site-wide fixed 5% - falls back
    // to 5 for any book that predates this field
    const discountPercent = discountPercentOf(productDetails);
    const discountPrice = salePriceOf(productDetails);

    // how many copies to add - reset whenever another book is opened
    const [qty, setQty] = useState(1);
    useEffect(() => setQty(1), [id]);

    // sticky add-to-cart bar - only shows once the buy box's own buttons
    // have scrolled out of view, so the same button is never on screen twice
    const [showStickyBar, setShowStickyBar] = useState(false);
    const buyBoxRef = useRef(null);
    const stickyBarRef = useRef(null);
    useEffect(() => {
        const node = buyBoxRef.current;
        if (!node) { setShowStickyBar(false); return; }
        const observer = new IntersectionObserver(
            ([entry]) => setShowStickyBar(!entry.isIntersecting),
            { rootMargin: '-64px 0px 0px 0px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
        // productDetails is the real dependency: this component returns an
        // early "Loading..." placeholder (see below) until it arrives, so
        // buyBoxRef.current is still null on the very first mount
    }, [productDetails]);
    // while the bar is up, reserve its height at the bottom of the page so it
    // never covers the last of the content or the footer
    useEffect(() => {
        if (!showStickyBar) return;
        const bar = stickyBarRef.current;
        const apply = () => { document.body.style.paddingBottom = `${bar?.offsetHeight || 0}px`; };
        apply();
        const ro = bar ? new ResizeObserver(apply) : null;
        ro?.observe(bar);
        return () => { ro?.disconnect(); document.body.style.paddingBottom = ''; };
    }, [showStickyBar]);

    // real ViewContent - fired once per book actually viewed, not on every
    // page load site-wide (see src/utils/fbPixel.js)
    useEffect(() => {
        if (!productDetails) return;
        trackPixelEvent('ViewContent', {
            content_ids: [productDetails._id],
            content_name: productDetails.name,
            content_type: 'product',
            content_category: productDetails.category,
            // the price the customer actually pays, not the list price
            value: parseInt(productDetails.price - (productDetails.price * (productDetails.discount ?? 5)) / 100) || 0,
            currency: 'BDT',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [productDetails?._id]);

    if (!productDetails) {
        return (
            <div className="pt-header container mx-auto px-4 2xl:px-0 min-h-screen" role="status" aria-label="Loading book">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 lg:gap-10 animate-pulse mt-12">
                    <div className="md:col-span-2 h-72 md:h-[440px] rounded-2xl bg-gray-200 dark:bg-gray-800" />
                    <div className="md:col-span-3 space-y-4">
                        <div className="h-6 w-24 rounded-full bg-gray-200 dark:bg-gray-800" />
                        <div className="h-10 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-5 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-56 rounded-2xl bg-gray-200 dark:bg-gray-800" />
                    </div>
                </div>
            </div>
        )
    }

    const author = cleanField(productDetails.author);
    const category = cleanField(productDetails.category);
    const authorPath = author ? `/authorbooks/${productDetails.author}` : null;
    const { publisher } = parsePublisher(productDetails.publisher);
    const isbn13 = cleanField(productDetails.isbn13);
    const pages = cleanField(productDetails.page);
    const language = cleanField(productDetails.language);
    const format = coverLabel(productDetails.cover);

    // no price set yet = can't be ordered online (it would go through at ৳0)
    const hasPrice = hasPriceOf(productDetails);
    const isAvailable = productDetails.available === 'true' && hasPrice;
    // real stock count, when the book has one; without it the server only
    // lets one copy into the cart, so the picker stops at 1 too
    const stock = typeof productDetails.quantity === 'number' ? productDetails.quantity : null;
    const maxQty = stock && stock > 0 ? stock : 1;
    const lowStock = isAvailable && stock !== null && stock > 0 && stock <= LOW_STOCK;

    const handleAdd = async (buyNow = false) => {
        if (busy) return;
        setBusy(buyNow ? 'buy' : 'cart');
        await addToCart(productDetails, { buyNow, quantity: qty });
        setBusy(null);
    };

    // share THIS book specifically - distinct from the static Facebook/
    // Instagram icons further down, which link to the store's own pages
    const handleShare = async () => {
        // trailing slash matters here: the static per-book HTML file that
        // gives this page its real Open Graph tags for crawlers lives at
        // dist/book/<name>/<id>/index.html (see generate-og-pages.cjs) - a
        // literal directory. Link-preview crawlers generally don't follow
        // redirects, so a shared link without the slash showed no preview.
        const url = `https://bookoceanbd.com/book/${productDetails.name.replace(/\s/g, "_")}/${productDetails._id}/`;
        const shareData = { title: productDetails.name, text: `${titleWithAuthor(productDetails)} - Book Ocean BD`, url };
        if (navigator.share) {
            try { await navigator.share(shareData); } catch { /* user canceled the share sheet - not an error */ }
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            showSuccessToast('Link copied', 'Paste it anywhere to share this book.');
        } catch {
            showErrorToast('Could not copy link', 'Please copy the page URL manually.');
        }
    }

    // SEO: one canonical URL per book (with the trailing slash the static
    // pre-built page uses), a short plain description, and Product data.
    // Missing values ("", "-", "N/A") are left out everywhere.
    const canonicalUrl = `https://bookoceanbd.com/book/${productDetails.name?.replace(/\s/g, "_")}/${productDetails._id}/`;
    const plainDescription = stripMarks(cleanField(productDetails.description)).replace(/\s+/g, ' ').trim();
    const metaDescription = plainDescription
        ? (plainDescription.length > 160 ? `${plainDescription.slice(0, 157).trimEnd()}...` : plainDescription)
        : `Buy ${productDetails.name || 'this book'}${author ? ` by ${author}` : ''} - original print, cash on delivery across Bangladesh.`;
    const pageTitle = `Buy ${titleWithAuthor(productDetails)} | Book Ocean BD`;
    const shareTitle = titleWithAuthor(productDetails);
    const productJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: productDetails.name,
        image: productDetails.image,
        description: plainDescription || undefined,
        category: category || undefined,
        ...(isbn13 ? { gtin13: isbn13.replace(/[^0-9]/g, '') } : {}),
        brand: publisher ? { '@type': 'Brand', name: publisher } : undefined,
        author: author ? { '@type': 'Person', name: author } : undefined,
        offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'BDT',
            price: Number.isFinite(discountPrice) ? discountPrice : undefined,
            availability: isAvailable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@type': 'Organization', name: 'Book Ocean BD' },
        },
    };

    const savings = Math.max(0, Math.round((Number(productDetails.price) || 0) - (discountPrice || 0)));
    const quickFacts = [
        format && { icon: FiLayers, label: format },
        shownMeasure(pages) && { icon: FiBookOpen, label: `${String(pages).replace(/\s*pages?/i, '')} pages` },
        shownField(language) && { icon: FiGlobe, label: language },
    ].filter(Boolean);
    const preorderLink = (
        <Button
            to={`/pre-order?book=${productDetails._id}`}
            size="lg"
            className="w-full sm:w-auto"
            variant="accent"
            onClick={() => trackPixelEvent('Lead', { content_name: productDetails.name, content_category: 'pre-order' })}
        >
            <FaAmazon aria-hidden="true" /> Pre-order this book
        </Button>
    );

    return (
        <section className="pt-header bg-gray-50 dark:bg-gray-900 min-h-screen">
            <div className="container mx-auto px-4 2xl:px-0 pb-12">
                <Helmet>
                    <title>{pageTitle}</title>
                    <meta name="description" content={metaDescription} />
                    <link rel="canonical" href={canonicalUrl} />
                    {/* structured data - lets Google show the price and
                        stock status for this book in search results */}
                    <script type="application/ld+json">{JSON.stringify(productJsonLd)}</script>

                    {/* Open Graph - must use `property`, not `name`, or Facebook/
                        WhatsApp/Messenger crawlers ignore these entirely. Note:
                        this is a client-rendered SPA, so crawlers that don't run
                        JS (most of them) never see these - only index.html's
                        static defaults. See index.html for the full explanation. */}
                    <meta property="og:type" content="website" />
                    <meta property="og:site_name" content="Book Ocean BD" />
                    <meta property="og:title" content={shareTitle} />
                    <meta property="og:description" content={metaDescription} />
                    <meta property="og:image" content={productDetails.image || 'https://i.ibb.co/yhDbPYf/logo2.jpg'} />
                    <meta property="og:url" content={canonicalUrl} />

                    <meta name="twitter:card" content="summary_large_image" />
                    <meta name="twitter:title" content={shareTitle} />
                    <meta name="twitter:description" content={metaDescription} />
                    <meta name="twitter:image" content={productDetails.image || 'https://i.ibb.co/yhDbPYf/logo2.jpg'} />
                </Helmet>

                {/* breadcrumb - missing category/author steps are left out */}
                <nav aria-label="Breadcrumb" className="py-1.5 md:py-2">
                    <ol className="flex flex-wrap items-center gap-x-1 text-sm text-gray-600 dark:text-gray-400">
                        <li>
                            <Link to='/' className="h-11 w-8 flex items-center hover:text-gray-900 dark:hover:text-white rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600" aria-label="Home">
                                <FiHome size={15} aria-hidden="true" />
                            </Link>
                        </li>
                        {category && <>
                            <li aria-hidden="true"><FiChevronRight size={14} /></li>
                            <li>
                                <Link to={categoryPath(category)} className="h-11 inline-flex items-center px-1 capitalize hover:text-gray-900 dark:hover:text-white hover:underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                                    {category}
                                </Link>
                            </li>
                        </>}
                        {author && <>
                            <li aria-hidden="true"><FiChevronRight size={14} /></li>
                            <li className="min-w-0">
                                <Link to={authorPath} className="h-11 inline-flex items-center px-1 hover:text-gray-900 dark:hover:text-white hover:underline rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
                                    {author}
                                </Link>
                            </li>
                        </>}
                        <li aria-hidden="true" className="hidden sm:block"><FiChevronRight size={14} /></li>
                        <li className="hidden sm:block text-gray-900 dark:text-gray-200 font-medium line-clamp-1 capitalize max-w-md" aria-current="page">
                            {productDetails.name}
                        </li>
                    </ol>
                </nav>

                {/* product: cover ~40% | details ~60% from 768px */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-5 md:gap-8 lg:gap-10 items-start">

                    {/* cover - stays in view while the details scroll on large screens */}
                    <div className="md:col-span-2 md:sticky md:top-[calc(var(--header-h-now,var(--header-h))+1rem)]">
                        <div className="relative rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 pb-4 pt-3 md:px-6 md:pb-6">
                            {/* badges sit in their own strip, never over the cover */}
                            <div className="h-7 flex items-start gap-1.5">
                                {isAvailable && discountPercent > 0 && (
                                    <span className="bg-red-700 text-white text-[11px] font-bold uppercase rounded px-1.5 py-0.5 leading-none">{discountPercent}% off</span>
                                )}
                                {productDetails.newBook === 'true' && (
                                    <span className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] font-bold uppercase rounded px-1.5 py-0.5 leading-none">New</span>
                                )}
                            </div>
                            <button
                                ref={zoomButtonRef}
                                type="button"
                                onClick={() => setFullImg(true)}
                                className="group relative w-full h-60 sm:h-72 md:h-[360px] lg:h-[400px] flex items-center justify-center rounded-lg cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                aria-label={`Zoom into the cover of ${productDetails.name}`}
                                aria-haspopup="dialog"
                            >
                                {/* The small thumbnail is already in the browser cache
                                    from the book card, so it shows instantly; the full
                                    cover downloads behind it and fades in once ready. */}
                                {!coverLoaded && (productDetails.thumbnail || productDetails.image) && (
                                    <img
                                        src={optimizedImage(productDetails.thumbnail || productDetails.image, 320)}
                                        alt=""
                                        aria-hidden="true"
                                        className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
                                    />
                                )}
                                <img
                                    key={productDetails._id}
                                    className={`relative max-h-full max-w-full object-contain rounded-sm drop-shadow-[0_10px_18px_rgba(0,0,0,0.16)] transition-opacity duration-300 ${coverLoaded ? 'opacity-100' : 'opacity-0'} ${!isAvailable ? 'grayscale-[40%]' : ''}`}
                                    src={optimizedImage(productDetails.image, 640)}
                                    width="288"
                                    height="432"
                                    alt={`${shareTitle} - cover`}
                                    loading="eager"
                                    // React 18 doesn't know fetchPriority yet - pass the plain HTML attribute
                                    {...{ fetchpriority: 'high' }}
                                    decoding="async"
                                    onLoad={() => setLoadedCoverId(id)}
                                    onError={() => setLoadedCoverId(id)}
                                />
                                <span className="absolute bottom-0 right-0 inline-flex items-center gap-1 text-xs text-gray-700 dark:text-gray-300 bg-white/90 dark:bg-gray-800/90 rounded px-1.5 py-0.5 pointer-events-none">
                                    <FiZoomIn size={13} aria-hidden="true" /> Zoom
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* details */}
                    <div className="md:col-span-3 flex flex-col gap-4 min-w-0">
                        <div>
                            <div className="flex items-center justify-between gap-3">
                                {category ? (
                                    <Link
                                        to={categoryPath(category)}
                                        className="h-11 inline-flex items-center"
                                    >
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 text-xs font-semibold capitalize hover:bg-blue-100 dark:hover:bg-blue-900/60">
                                            {category}
                                        </span>
                                    </Link>
                                ) : <span />}
                                <div className="flex items-center gap-1">
                                    {/* admins only - the server also rejects edits from anyone else */}
                                    {isAdmin && (
                                        <Link to={`/dashboard/updateBook/?id=${productDetails._id}`} className={smallBtn}>
                                            <FiEdit2 size={14} aria-hidden="true" /> Edit
                                        </Link>
                                    )}
                                    <button type="button" onClick={handleShare} className={smallBtn} aria-label="Share this book">
                                        <FiShare2 size={14} aria-hidden="true" /> Share
                                    </button>
                                </div>
                            </div>

                            <h1 className="mt-1 text-2xl md:text-[1.75rem] lg:text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white capitalize break-words">
                                {productDetails.name}
                            </h1>
                            {author && (
                                <p className="mt-1.5 text-base text-gray-700 dark:text-gray-300">
                                    by <Link to={authorPath} className="font-semibold text-gray-900 dark:text-white underline decoration-gray-400 dark:decoration-gray-500 underline-offset-4 hover:decoration-blue-600">{author}</Link>
                                </p>
                            )}

                            {quickFacts.length > 0 && (
                                <ul className="mt-3 flex flex-wrap gap-2">
                                    {quickFacts.map(({ icon: Icon, label }) => (
                                        <li key={label} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 capitalize">
                                            <Icon size={14} className="text-gray-500 dark:text-gray-400" aria-hidden="true" /> {label}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* price + actions */}
                        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 md:p-5">
                            {isAvailable ? (
                                <>
                                    <div className="flex items-end gap-x-3 gap-y-1 flex-wrap">
                                        <span className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">{formatTaka(discountPrice)}</span>
                                        {discountPercent > 0 && (
                                            <span className="text-lg text-gray-600 dark:text-gray-400 line-through tabular-nums mb-0.5"><span className="sr-only">Regular price </span>{formatTaka(productDetails.price)}</span>
                                        )}
                                        {savings > 0 && (
                                            <span className="mb-1 inline-flex items-center px-2 py-0.5 rounded-md bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 text-sm font-semibold">
                                                You save {formatTaka(savings)}
                                            </span>
                                        )}
                                    </div>
                                    <p className={`mt-2 flex items-center gap-2 text-sm font-medium ${lowStock ? 'text-orange-800 dark:text-orange-300' : 'text-green-800 dark:text-green-300'}`}>
                                        <span className={`w-2 h-2 rounded-full ${lowStock ? 'bg-orange-500' : 'bg-green-500'}`} aria-hidden="true" />
                                        {lowStock ? `Only ${stock} left` : 'In stock'}
                                    </p>

                                    <div ref={buyBoxRef} className="mt-4 flex flex-col sm:flex-row sm:flex-wrap gap-3">
                                        <div className="flex items-center gap-3">
                                            <span id="qty-label" className="text-sm font-medium text-gray-800 dark:text-gray-200 sm:sr-only">Quantity</span>
                                            <div role="group" aria-labelledby="qty-label" className="inline-flex items-center rounded-lg border border-gray-300 dark:border-gray-600 overflow-hidden shrink-0">
                                                <button type="button" className={stepBtn} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
                                                    <FiMinus size={16} aria-hidden="true" />
                                                </button>
                                                <output aria-live="polite" className="w-10 text-center font-semibold tabular-nums text-gray-900 dark:text-white">{qty}</output>
                                                <button type="button" className={stepBtn} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} aria-label="Increase quantity">
                                                    <FiPlus size={16} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                        <Button size="lg" className="w-full sm:w-auto sm:flex-1 sm:min-w-[10rem] whitespace-nowrap" onClick={() => handleAdd(false)} loading={busy === 'cart'}>
                                            {busy !== 'cart' && <FiShoppingCart aria-hidden="true" />} Add to cart
                                        </Button>
                                        <Button size="lg" variant="secondary" className="w-full sm:w-auto sm:flex-1 sm:min-w-[8rem] whitespace-nowrap" onClick={() => handleAdd(true)} loading={busy === 'buy'}>
                                            Buy now
                                        </Button>
                                    </div>
                                    <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
                                        Delivery: {formatTaka(NORMAL_DELIVERY_CHARGE.dhaka)} inside Dhaka, {formatTaka(NORMAL_DELIVERY_CHARGE.outside)} outside Dhaka
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="flex items-center gap-2 text-lg font-bold text-red-700 dark:text-red-400">
                                        <span className="w-2 h-2 rounded-full bg-red-500" aria-hidden="true" /> {hasPrice ? 'Currently out of stock' : 'Price on request'}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                                        {hasPrice
                                            ? <>Send a free request and we&apos;ll check if we can get an original copy for you.</>
                                            : <>Send a free request and we&apos;ll check the price and availability for you.</>}
                                    </p>
                                    <div className="mt-4 flex">{preorderLink}</div>
                                    {hasPrice && <NotifyMe key={productDetails._id} bookId={productDetails._id} bookName={productDetails.name} />}
                                </>
                            )}
                        </div>

                        {/* delivery & guarantees: simple list on phones, 2x2 from 768px */}
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4">
                            {(isAvailable ? SERVICE_INFO : PREORDER_SERVICE_INFO).map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex items-start gap-3">
                                    <span className="w-8 h-8 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center justify-center">
                                        <Icon size={15} aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">{text}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* description + specs */}
                <BookDescription book={productDetails} loading={isPlaceholderData} />

                {/* related books */}
                <div className="mt-12">
                    <RelatedBooks book={productDetails} />
                </div>
            </div>

            {/* sticky add-to-cart bar - appears once the buy box's buttons
                scroll out of view; sits above the iPhone home indicator */}
            {showStickyBar && isAvailable && (
                <div
                    ref={stickyBarRef}
                    className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-700 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                >
                    <div className="container mx-auto px-4 2xl:px-0 flex items-center gap-3">
                        <img src={optimizedImage(productDetails.thumbnail || productDetails.image, 320)} alt="" className="w-10 h-14 object-contain rounded shrink-0" />
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate capitalize">{productDetails.name}</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">
                                {formatTaka(discountPrice)}{qty > 1 && <span className="font-normal text-gray-600 dark:text-gray-400"> × {qty}</span>}
                            </p>
                        </div>
                        <Button onClick={() => handleAdd(false)} loading={busy === 'cart'} className="shrink-0">
                            {busy !== 'cart' && <FiShoppingCart size={15} aria-hidden="true" />} Add to cart
                        </Button>
                    </div>
                </div>
            )}

            {/* zoomed cover lightbox - tap/click outside, the X or Escape closes it */}
            {fullImg && (
                <div
                    className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Cover of ${productDetails.name}`}
                    onClick={(e) => { if (e.target === e.currentTarget) setFullImg(false); }}
                >
                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={() => setFullImg(false)}
                        aria-label="Close"
                        className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                    >
                        <FiX size={22} aria-hidden="true" />
                    </button>
                    <img
                        src={optimizedImage(productDetails.image, 1400)}
                        alt={`${shareTitle} - cover`}
                        onClick={() => setFullImg(false)}
                        className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl"
                    />
                </div>
            )}
        </section>
    );
};

export default BookDetails;
