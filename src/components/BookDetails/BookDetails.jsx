import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { optimizedImage } from "../../utils/imageUrl";
import RelatedBooks from "../RelatedBooks/RelatedBooks";
import { showSuccessToast, showErrorToast, showConfirm } from "../../utils/toast";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import { useContext, useEffect, useRef, useState } from "react";
import { CartContext } from "../../providers/CartProvider/CartProvider";
import {
    FiBookOpen, FiChevronRight, FiCreditCard, FiEdit2, FiGlobe, FiHome, FiLayers, FiRotateCcw,
    FiShare2, FiShield, FiShoppingCart, FiTruck, FiX, FiZoomIn,
} from "react-icons/fi";
import { FaAmazon } from "react-icons/fa";
import Button from "../Shared/Button/Button";
import { categoryPath } from "../../utils/category";

import useAdmin from "../../hooks/useAdmin";
import BookDescription from "../BookDescription/BookDescription";
import { Helmet } from "react-helmet-async";
import { trackPixelEvent } from "../../utils/fbPixel";

const coverLabels = {
    hardcover: 'Hardcover',
    paperback: 'Paperback',
    'leather bound': 'Leather Bound',
};

// shown under the price - same facts as the home page FAQ
const SERVICE_INFO = [
    { icon: FiTruck, title: 'Delivery across Bangladesh', text: 'About 72 hours inside Dhaka, 3-4 days outside Dhaka.' },
    { icon: FiCreditCard, title: 'Cash on delivery', text: 'Pay when your book arrives - no advance payment.' },
    { icon: FiShield, title: '100% original print', text: 'Imported original editions, never photocopies.' },
    { icon: FiRotateCcw, title: '5-day easy return', text: 'Damaged or wrong book? Return it within 5 days.' },
];

const BookDetails = () => {

    const { id } = useParams()
    const { user } = useAuth()
    const [isAdmin] = useAdmin()
    const navigate = useNavigate()
    const [, refetch] = useCart()
    const [axiosSecure] = useAxiosSecure()
    const { setIsOpen, isOpen } = useContext(CartContext)

    // click-to-zoom lightbox for the cover image
    const [fullImg, setFullImg] = useState(false);
    // full-size cover finished downloading - reset per book so moving to a
    // related book shows its thumbnail first, not the previous book's cover
    const [loadedCoverId, setLoadedCoverId] = useState(null);
    const coverLoaded = loadedCoverId === id;
    const lightboxRef = useRef(null);
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (lightboxRef.current && !lightboxRef.current.contains(event.target)) {
                setFullImg(false)
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    // Esc closes the lightbox too
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === 'Escape') setFullImg(false)
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, []);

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
    const discountPercent = productDetails?.discount ?? 5;
    const discountPrice = parseInt(productDetails?.price - (productDetails?.price * discountPercent) / 100);

    // sticky mobile add-to-cart bar - only shows once the main card (with
    // its own, already-visible Add to Cart button) has scrolled out of view,
    // so it's never showing two of the same button on screen at once
    const [showStickyBar, setShowStickyBar] = useState(false);
    const mainCardRef = useRef(null);
    useEffect(() => {
        const node = mainCardRef.current;
        if (!node) return;
        const observer = new IntersectionObserver(
            ([entry]) => setShowStickyBar(!entry.isIntersecting),
            { rootMargin: '-64px 0px 0px 0px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
        // productDetails is the real dependency: this component returns an
        // early "Loading..." placeholder (see below) until it arrives, so
        // mainCardRef.current is still null on the very first mount - an
        // empty dependency array here would attach to nothing and never
        // run again once the real, ref'd card actually exists
    }, [productDetails]);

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
            <div className="pt-header container mx-auto px-4 lg:px-0 min-h-screen" role="status" aria-label="Loading book">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 animate-pulse">
                    <div className="lg:col-span-5 h-[420px] rounded-2xl bg-gray-200 dark:bg-gray-800" />
                    <div className="lg:col-span-7 space-y-4">
                        <div className="h-6 w-24 rounded-full bg-gray-200 dark:bg-gray-800" />
                        <div className="h-10 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-5 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-800" />
                        <div className="h-48 rounded-2xl bg-gray-200 dark:bg-gray-800" />
                    </div>
                </div>
            </div>
        )
    }

    // buyNow: add to the cart, then go straight to checkout instead of
    // opening the cart drawer
    const handleAddToCart = (item, { buyNow = false } = {}) => {

        const { category, name, image, _id, author } = item;

        const cartItem = { bookId: _id, category, name, author, image, discountPrice, email: user?.email, quantity: 1 }

        if (user) {
            // was a bare fetch() with no auth header; the server route now
            // requires login and always files the item under the caller's
            // own email (the `email` sent here is now ignored server-side)
            axiosSecure.post('/carts', cartItem)
                .then(res => {
                    const data = res.data
                    if (data.insertedId || data.modifiedCount > 0 || data.matchedCount > 0) {
                        trackPixelEvent('AddToCart', {
                            content_ids: [_id],
                            content_name: name,
                            content_type: 'product',
                            contents: [{ id: _id, quantity: 1 }],
                            value: discountPrice,
                            currency: 'BDT',
                        })
                        refetch()
                        if (buyNow) {
                            navigate('/checkout')
                            return
                        }
                        setIsOpen(!isOpen)
                        // quantity is capped at current stock (see POST /carts) - let
                        // the customer know if adding another copy didn't actually
                        // do anything because they're already at the stock limit
                        if (data.existed && data.quantity >= data.maxQty) {
                            showSuccessToast(`Already ${data.quantity} in your cart`, "That's all we have in stock right now.")
                        } else if (data.existed) {
                            showSuccessToast('Added another copy', `${data.quantity} in your cart now.`)
                        } else {
                            showSuccessToast("Add to the cart")
                        }
                    }
                })
                .catch(err => showErrorToast('Could not add to cart', err.response?.data?.message || err.message))
        } else {
            showConfirm({
                title: "Please Login",
                text: "You won't be able to Add to cart!",
                confirmText: "Login now",
            }).then((confirmed) => {
                if (confirmed) {
                    navigate('/login')
                }
            });
        }
    }

    // share THIS book specifically - distinct from the static Facebook/
    // Instagram icons further down, which link to the store's own pages
    const handleShare = async () => {
        // trailing slash matters here: the static per-book HTML file that
        // gives this page its real Open Graph tags for crawlers lives at
        // dist/book/<name>/<id>/index.html (see generate-og-pages.cjs) - a
        // literal directory. Hostinger 301-redirects the no-slash form to
        // this one, but WhatsApp/iMessage/Facebook/Twitter's link-preview
        // crawlers generally don't follow redirects when fetching a share
        // preview, so a shared link without the slash showed no preview at
        // all (or a stale/generic one) despite this page's own meta tags
        // being correct.
        const url = `https://bookoceanbd.com/book/${productDetails.name.replace(/\s/g, "_")}/${productDetails._id}/`;
        const shareData = { title: productDetails.name, text: `${productDetails.name} by ${productDetails.author} - Book Ocean BD`, url };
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

    // no price set yet = can't be ordered online (it would go through at ৳0)
    const hasPrice = Number(productDetails?.price) > 0;
    const isAvailable = productDetails?.available === 'true' && hasPrice;

    // SEO: one canonical URL per book (with the trailing slash the static
    // pre-built page uses), a short plain description, and Product data
    const canonicalUrl = `https://bookoceanbd.com/book/${productDetails?.name?.replace(/\s/g, "_")}/${productDetails?._id}/`;
    const plainDescription = (productDetails?.description || '').replace(/\s+/g, ' ').trim();
    const metaDescription = plainDescription
        ? (plainDescription.length > 160 ? `${plainDescription.slice(0, 157).trimEnd()}...` : plainDescription)
        : `Buy ${productDetails?.name || 'this book'}${productDetails?.author ? ` by ${productDetails.author}` : ''} - original print, cash on delivery across Bangladesh.`;
    const productJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: productDetails?.name,
        image: productDetails?.image,
        description: plainDescription || undefined,
        category: productDetails?.category,
        ...(productDetails?.isbn13 ? { gtin13: String(productDetails.isbn13).replace(/[^0-9]/g, '') } : {}),
        brand: productDetails?.publisher ? { '@type': 'Brand', name: productDetails.publisher } : undefined,
        author: productDetails?.author ? { '@type': 'Person', name: productDetails.author } : undefined,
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

    const savings = Math.max(0, Math.round((Number(productDetails?.price) || 0) - (discountPrice || 0)));
    const quickFacts = [
        coverLabels[productDetails?.cover] && { icon: FiLayers, label: coverLabels[productDetails.cover] },
        productDetails?.page && { icon: FiBookOpen, label: `${String(productDetails.page).replace(/\s*pages?/i, '')} pages` },
        productDetails?.language && { icon: FiGlobe, label: productDetails.language },
    ].filter(Boolean);
    const lowStock = isAvailable && typeof productDetails?.quantity === 'number' && productDetails.quantity <= 5;
    const preorderLink = (
        <Button
            href="https://m.me/bookoceanbd"
            target="_blank"
            rel="noreferrer"
            size="lg"
            className="w-full sm:w-auto"
            variant="accent"
            onClick={() => trackPixelEvent('Lead', { content_name: productDetails.name, content_category: 'pre-order' })}
        >
            <FaAmazon aria-hidden="true" /> Pre-order on request
        </Button>
    );

    return (
        <section className="mb-4 pt-header bg-gray-50 dark:bg-gray-950/40 min-h-screen">
            <div className="container mx-auto px-4 lg:px-0 pb-10">
                <Helmet>
                    <title>Buy {productDetails?.name} by {productDetails?.author} | Book Ocean BD</title>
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
                    <meta property="og:title" content={`${productDetails?.name} by ${productDetails?.author}`} />
                    <meta property="og:description" content={metaDescription} />
                    <meta property="og:image" content={productDetails?.image || 'https://i.ibb.co/yhDbPYf/logo2.jpg'} />
                    <meta property="og:url" content={canonicalUrl} />

                    <meta name="twitter:card" content="summary_large_image" />
                    <meta name="twitter:title" content={`${productDetails?.name} by ${productDetails?.author}`} />
                    <meta name="twitter:description" content={metaDescription} />
                    <meta name="twitter:image" content={productDetails?.image || 'https://i.ibb.co/yhDbPYf/logo2.jpg'} />
                </Helmet>

                {/* breadcrumb */}
                <nav aria-label="Breadcrumb" className="py-3 md:py-4">
                    <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                        <li>
                            <Link to='/' className="flex items-center hover:text-gray-900 dark:hover:text-white" aria-label="Home">
                                <FiHome size={15} />
                            </Link>
                        </li>
                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                        <li>
                            <Link to={categoryPath(productDetails?.category)} className="capitalize hover:text-gray-900 dark:hover:text-white hover:underline">
                                {productDetails?.category}
                            </Link>
                        </li>
                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                        <li>
                            <Link to={`/authorbooks/${productDetails?.author}`} className="hover:text-gray-900 dark:hover:text-white hover:underline">
                                {productDetails?.author}
                            </Link>
                        </li>
                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                        <li className="text-gray-900 dark:text-gray-200 font-medium line-clamp-1 capitalize" aria-current="page">
                            {productDetails?.name}
                        </li>
                    </ol>
                </nav>

                {/* product */}
                <div ref={mainCardRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">

                    {/* cover - stays in view while the details scroll on large screens */}
                    <div className="lg:col-span-5">
                        <div className="lg:sticky lg:top-24">
                            <div className="relative rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 md:p-12 flex items-center justify-center">
                                <div className="absolute top-4 left-4 flex flex-col items-start gap-1.5 z-10">
                                    {isAvailable && discountPercent > 0 && (
                                        <span className="bg-red-600 text-white text-xs font-bold rounded-md px-2 py-1">-{discountPercent}%</span>
                                    )}
                                    {productDetails?.newBook === 'true' && (
                                        <span className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-bold uppercase rounded-md px-2 py-1">New</span>
                                    )}
                                </div>
                                <button
                                    onClick={() => setFullImg(true)}
                                    className="group relative cursor-zoom-in rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
                                    aria-label="Zoom into cover image">
                                    {/* The small thumbnail is already in the browser cache
                                        from the book card, so it shows instantly; the full
                                        cover downloads behind it and fades in once ready,
                                        instead of an empty box until the big file arrives. */}
                                    <div className={`relative w-52 md:w-64 lg:w-72 aspect-[2/3] rounded overflow-hidden shadow-[0_20px_40px_-12px_rgba(0,0,0,0.35)] bg-gray-100 dark:bg-gray-700 ${!isAvailable ? 'grayscale-[40%]' : ''}`}>
                                        {!coverLoaded && (productDetails?.thumbnail || productDetails?.image) && (
                                            <img
                                                src={optimizedImage(productDetails?.thumbnail || productDetails?.image, 320)}
                                                alt=""
                                                aria-hidden="true"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        )}
                                        {!coverLoaded && !productDetails?.thumbnail && (
                                            <div className="absolute inset-0 animate-pulse bg-gray-200 dark:bg-gray-700" />
                                        )}
                                        <img
                                            key={productDetails?._id}
                                            className={`relative w-full h-full object-contain transition-opacity duration-300 ${coverLoaded ? 'opacity-100' : 'opacity-0'}`}
                                            src={optimizedImage(productDetails?.image, 640)}
                                            width="288"
                                            height="432"
                                            alt={`${productDetails?.name} by ${productDetails?.author} - cover`}
                                            loading="eager"
                                            fetchpriority="high"
                                            decoding="async"
                                            onLoad={() => setLoadedCoverId(id)}
                                            onError={() => setLoadedCoverId(id)}
                                        />
                                    </div>
                                </button>
                                <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 pointer-events-none">
                                    <FiZoomIn size={13} /> Click to zoom
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* details */}
                    <div className="lg:col-span-7 flex flex-col gap-5">
                        <div>
                            <div className="flex items-center justify-between gap-3">
                                <Link
                                    to={categoryPath(productDetails?.category)}
                                    className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold capitalize hover:bg-blue-100 dark:hover:bg-blue-900/50"
                                >
                                    {productDetails?.category}
                                </Link>
                                <div className="flex items-center gap-1">
                                    {isAdmin && (
                                        <Link
                                            to={`/dashboard/updateBook/${productDetails?._id}`}
                                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                                        >
                                            <FiEdit2 size={14} /> Edit
                                        </Link>
                                    )}
                                    <button
                                        onClick={handleShare}
                                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                                        aria-label="Share this book"
                                    >
                                        <FiShare2 size={14} /> Share
                                    </button>
                                </div>
                            </div>

                            <h1 className="mt-3 text-2xl md:text-3xl lg:text-4xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white capitalize">
                                {productDetails?.name}
                            </h1>
                            <p className="mt-2 text-base text-gray-600 dark:text-gray-300">
                                by <Link to={`/authorbooks/${productDetails?.author}`} className="font-semibold text-gray-900 dark:text-white underline decoration-gray-300 dark:decoration-gray-600 underline-offset-4 hover:decoration-blue-600">{productDetails?.author}</Link>
                            </p>

                            {quickFacts.length > 0 && (
                                <ul className="mt-4 flex flex-wrap gap-2">
                                    {quickFacts.map(({ icon: Icon, label }) => (
                                        <li key={label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 capitalize">
                                            <Icon size={14} className="text-gray-400" aria-hidden="true" /> {label}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* price + actions */}
                        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-5 md:p-6">
                            {isAvailable ? (
                                <>
                                    <div className="flex items-end gap-3 flex-wrap">
                                        <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white tabular-nums">৳{discountPrice?.toLocaleString('en-US')}</span>
                                        {discountPercent > 0 && (
                                            <span className="text-lg text-gray-500 dark:text-gray-400 line-through tabular-nums mb-0.5">৳{Number(productDetails?.price).toLocaleString('en-US')}</span>
                                        )}
                                        {savings > 0 && (
                                            <span className="mb-1 inline-flex items-center px-2 py-0.5 rounded-md bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm font-semibold">
                                                You save ৳{savings.toLocaleString('en-US')}
                                            </span>
                                        )}
                                    </div>
                                    <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${lowStock ? 'text-orange-700 dark:text-orange-400' : 'text-green-700 dark:text-green-400'}`}>
                                        <span className={`w-2 h-2 rounded-full ${lowStock ? 'bg-orange-500' : 'bg-green-500'}`} aria-hidden="true" />
                                        {typeof productDetails?.quantity === 'number'
                                            ? (lowStock ? `Only ${productDetails.quantity} left - order soon` : `In stock (${productDetails.quantity} available)`)
                                            : 'In stock'}
                                    </p>
                                    <div className="mt-5 flex flex-col sm:flex-row gap-3">
                                        <Button size="lg" className="w-full sm:flex-1" onClick={() => handleAddToCart(productDetails)}>
                                            <FiShoppingCart aria-hidden="true" /> Add to cart
                                        </Button>
                                        <Button size="lg" variant="secondary" className="w-full sm:flex-1" onClick={() => handleAddToCart(productDetails, { buyNow: true })}>
                                            Buy now
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p className="flex items-center gap-2 text-lg font-bold text-red-600 dark:text-red-400">
                                        <span className="w-2 h-2 rounded-full bg-red-500" aria-hidden="true" /> {hasPrice ? 'Currently out of stock' : 'Price on request'}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                                        {hasPrice
                                            ? <>Message us and we&apos;ll pre-order an original copy for you from Amazon.</>
                                            : <>Message us for the current price and availability of this book.</>}
                                    </p>
                                    <div className="mt-5 flex">{preorderLink}</div>
                                </>
                            )}
                        </div>

                        {/* delivery & guarantees */}
                        <ul className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                            {SERVICE_INFO.map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex items-start gap-4 px-5 py-4">
                                    <span className="w-10 h-10 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center justify-center">
                                        <Icon size={18} aria-hidden="true" />
                                    </span>
                                    <div>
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

                {/* related products */}
                <section>
                    <RelatedBooks
                        categoryTitle={productDetails?.category}
                    ></RelatedBooks>
                </section>
            </div>

            {/* sticky mobile add-to-cart bar - appears once the main card
                (which already has its own Add to Cart button) scrolls out
                of view, so the CTA stays reachable while reading the
                description/related books further down */}
            {showStickyBar && (
                <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center gap-3">
                    <img src={optimizedImage(productDetails?.thumbnail || productDetails?.image, 320)} alt="" className="w-10 h-14 object-contain rounded shrink-0" />
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-900 dark:text-white truncate capitalize">{productDetails?.name}</p>
                        {isAvailable ? (
                            <p className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">৳{discountPrice?.toLocaleString('en-US')}</p>
                        ) : (
                            <p className="text-sm font-bold text-red-600 dark:text-red-400">Out of stock</p>
                        )}
                    </div>
                    {isAvailable ? (
                        <Button onClick={() => handleAddToCart(productDetails)} className="shrink-0">
                            <FiShoppingCart size={15} aria-hidden="true" /> Add to cart
                        </Button>
                    ) : (
                        <Button
                            href="https://m.me/bookoceanbd"
                            target="_blank"
                            rel="noreferrer"
                            variant="accent"
                            className="shrink-0"
                            onClick={() => trackPixelEvent('Lead', { content_name: productDetails.name, content_category: 'pre-order' })}
                        >
                            Pre-order
                        </Button>
                    )}
                </div>
            )}

            {/* zoomed cover lightbox */}
            {fullImg && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-center justify-center p-6" role="dialog" aria-modal="true" aria-label="Cover image">
                    <div ref={lightboxRef} className="relative max-w-[90vw] max-h-[85vh]">
                        <button
                            onClick={() => setFullImg(false)}
                            aria-label="Close"
                            className="absolute -top-12 right-0 md:-right-12 md:top-0 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                            <FiX size={22} />
                        </button>
                        <img
                            src={optimizedImage(productDetails?.image, 1400)}
                            alt={productDetails?.name}
                            className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl"
                        />
                    </div>
                </div>
            )}
        </section>
    );
};

export default BookDetails;
