import { Link } from "react-router-dom";
import PropTypes from 'prop-types';
import { optimizedImage } from "../../utils/imageUrl";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FiShoppingCart } from "react-icons/fi";
import { formatTaka } from "../../utils/price";
import { cleanField, coverLabel, discountPercentOf, hasPriceOf, isBuyable, salePriceOf } from "../../utils/bookFields";
import useAddToCart from "../../hooks/useAddToCart";

// One book in a grid or a row. The cover and title link to the book page;
// "Add to cart" is a separate button (a button can't live inside a link).
// Every part has a fixed height - cover area, 2-line title, 1-line author -
// so prices and buttons line up across a row whatever the data looks like.
const BookCard = ({ book, eager = false }) => {
    const { _id, name, image, thumbnail, newBook, category } = book;
    const author = cleanField(book.author);
    const format = coverLabel(book.cover);

    const [isLoaded, setIsLoaded] = useState(false);
    const [adding, setAdding] = useState(false);
    const { addToCart } = useAddToCart();

    const discountPercent = discountPercentOf(book);
    const salePrice = salePriceOf(book);
    const hasPrice = hasPriceOf(book);
    const buyable = isBuyable(book);
    const href = `/book/${name.replace(/\s/g, "_")}/${_id}`;

    // Start loading the book page's data and full cover as soon as the
    // pointer hovers / a finger touches the card, so by the time the click
    // lands the cover is usually already downloaded.
    const queryClient = useQueryClient();
    const prefetched = useRef(false);
    const prefetchDetails = () => {
        if (prefetched.current) return;
        prefetched.current = true;
        if (image) new Image().src = optimizedImage(image, 640);
        queryClient.prefetchQuery({
            queryKey: ['book', _id],
            queryFn: async () => {
                const res = await fetch(`https://book-ocean-bd-server.vercel.app/books/${_id}`);
                if (!res.ok) return null;
                return res.json();
            },
        });
    };
    const prefetchProps = { onMouseEnter: prefetchDetails, onTouchStart: prefetchDetails, onFocus: prefetchDetails };

    const handleAdd = async () => {
        if (adding) return;
        setAdding(true);
        await addToCart(book);
        setAdding(false);
    };

    return (
        <article className="h-full flex flex-col rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden hover:shadow-md transition-shadow duration-200 group">
            {/* badges sit in their own strip above the cover, never on it */}
            <div className="h-7 px-2.5 pt-2 flex items-start justify-between gap-1">
                {buyable && discountPercent > 0
                    ? <span className="bg-red-700 text-white text-[11px] font-bold uppercase rounded px-1.5 py-0.5 leading-none">{discountPercent}% off</span>
                    : <span />}
                {newBook === 'true' && (
                    <span className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-[11px] font-bold uppercase rounded px-1.5 py-0.5 leading-none">New</span>
                )}
            </div>

            {/* cover - one fixed size, whole cover always visible */}
            <Link to={href} tabIndex={-1} aria-hidden="true" className="block px-3" {...prefetchProps}>
                <div className="relative h-40 sm:h-44 flex items-center justify-center">
                    {!isLoaded && <div className="absolute inset-x-6 inset-y-1 rounded bg-gray-100 dark:bg-gray-700 animate-pulse" />}
                    <img
                        className={`max-h-full max-w-full object-contain drop-shadow-sm transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'} ${!buyable ? 'grayscale-[60%]' : ''}`}
                        src={optimizedImage(thumbnail || image, 320)}
                        alt=""
                        loading={eager ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={() => setIsLoaded(true)}
                        onError={() => setIsLoaded(true)}
                    />
                </div>
            </Link>

            <div className="flex flex-col flex-1 p-3 pt-2.5">
                <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider truncate">{category}</p>
                <h3 className="mt-1 text-sm font-semibold leading-snug text-gray-900 dark:text-white line-clamp-2 min-h-[2.5rem] capitalize" title={name}>
                    <Link
                        to={href}
                        className="rounded hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        {...prefetchProps}
                    >
                        {name}
                    </Link>
                </h3>
                {/* one line, always reserved so prices line up; empty when unknown */}
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400 truncate min-h-[1rem]">
                    {format && <>{format}{author && ' · '}</>}
                    {author && <>by {author}</>}
                </p>

                <div className="mt-auto pt-3">
                    {buyable ? (
                        <div className="flex items-baseline flex-wrap gap-x-2 min-h-[1.75rem]">
                            <span className="text-lg font-bold text-gray-900 dark:text-white tabular-nums">{formatTaka(salePrice)}</span>
                            {discountPercent > 0 && (
                                <span className="text-xs line-through text-gray-600 dark:text-gray-400 tabular-nums">
                                    <span className="sr-only">Regular price </span>{formatTaka(book.price)}
                                </span>
                            )}
                        </div>
                    ) : (
                        <p className="min-h-[1.75rem] flex items-center text-sm font-semibold text-orange-800 dark:text-orange-300">
                            {hasPrice ? 'Out of stock' : 'Price on request'}
                        </p>
                    )}

                    {buyable ? (
                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={adding}
                            aria-label={`Add ${name} to cart`}
                            className="mt-2 w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-semibold transition-colors hover:border-gray-900 hover:bg-gray-50 dark:hover:border-gray-300 dark:hover:bg-gray-700 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        >
                            {adding
                                ? <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                                : <FiShoppingCart size={15} aria-hidden="true" />}
                            Add to cart
                        </button>
                    ) : (
                        <Link
                            to={href}
                            className="mt-2 w-full h-11 inline-flex items-center justify-center rounded-lg text-sm font-semibold text-gray-700 dark:text-gray-300 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            aria-label={`View details for ${name}`}
                            {...prefetchProps}
                        >
                            View details
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
};

BookCard.propTypes = {
    eager: PropTypes.bool,
    book: PropTypes.shape({
        _id: PropTypes.string,
        name: PropTypes.string,
        author: PropTypes.string,
        price: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        discount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        image: PropTypes.string,
        thumbnail: PropTypes.string,
        available: PropTypes.string,
        newBook: PropTypes.string,
        category: PropTypes.string,
        cover: PropTypes.string
    })
};
export default BookCard;
