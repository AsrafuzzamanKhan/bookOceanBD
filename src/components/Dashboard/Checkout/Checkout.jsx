import { useNavigate } from "react-router-dom";
// import CartItem from "../../CartItem/CartItem";
import useCart from "../../../hooks/useCart";
import useAuth from "../../../hooks/useAuth";
import useBookData from "../../../hooks/useBookData";
import { useForm } from "react-hook-form";
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import { format } from 'date-fns';
import { Helmet } from "react-helmet-async";
import { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiShoppingBag } from "react-icons/fi";
import PropTypes from "prop-types";
import { trackPixelEvent } from "../../../utils/fbPixel";
import Button from "../../Shared/Button/Button";
import { formatTaka } from "../../../utils/price";
import { NORMAL_DELIVERY_CHARGE, HEAVY_DELIVERY_CHARGE, HEAVY_ORDER_THRESHOLD_GRAMS } from "../../../utils/delivery";
import { optimizedImage } from "../../../utils/imageUrl";
import { normalizeBdPhone, BD_MOBILE } from '../../../utils/phone';

// ~37% of the catalog has no itemWeight on file - used for those (and for
// anything unparseable) so a handful of missing weights can't silently
// zero out the whole order's weight. 350g is a typical single paperback.
const FALLBACK_BOOK_WEIGHT_GRAMS = 350;

// Book weight is admin-typed free text ("310 g", "1 kg 70 g", "1.8 pounds",
// occasionally "N/A" or even dimensions pasted in by mistake) - not a
// normalized number+unit. Sums every kg/g/pound/ounce amount found in the
// string; a bare number with no unit is treated as grams (the dominant
// format in the data). Verified against all 563 distinct values actually in
// the catalog before shipping this - see conversation for the audit.
function parseWeightToGrams(raw) {
    if (!raw) return 0;
    const text = raw.toString().replace(/[‎‏‪-‮]/g, '').trim();
    if (!text) return 0;
    // a few entries have dimensions pasted into this field by mistake
    // (e.g. "13.97 x 3.07 x 21.59 cm") - don't misread those as a weight
    if (/\bcm\b|\bmm\b|\bx\b/i.test(text)) return 0;

    let grams = 0;
    let matched = false;
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*kg\b/gi)) { grams += parseFloat(m[1]) * 1000; matched = true; }
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*g\b/gi)) { grams += parseFloat(m[1]); matched = true; }
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*pounds?\b/gi)) { grams += parseFloat(m[1]) * 453.592; matched = true; }
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*ounces?\b/gi)) { grams += parseFloat(m[1]) * 28.3495; matched = true; }

    if (!matched) {
        const bare = text.match(/(\d+(?:\.\d+)?)/);
        if (bare) grams = parseFloat(bare[1]);
    }
    return grams;
}

const HELP_PHONE = '01568175528';
const HELP_PHONE_HREF = 'tel:+8801568175528';

const AREAS = [
    { value: 'dhaka', label: 'Inside Dhaka' },
    { value: 'outside', label: 'Outside Dhaka' },
];

// shared look for every section card on the page
const card = 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl';
const labelClass = 'block text-sm font-medium text-gray-800 dark:text-gray-200 mb-1.5';
const errorClass = 'mt-1.5 text-sm font-medium text-red-700 dark:text-red-400';

const FieldError = ({ id, message }) => (
    message ? <p id={id} className={errorClass}>{message}</p> : null
);

const Required = () => (
    <span className="text-red-700 dark:text-red-400" aria-hidden="true"> *</span>
);

const Checkout = () => {

    const [cart, refetch] = useCart()
    const [booksData] = useBookData()
    const [axiosSecure] = useAxiosSecure()
    const { user } = useAuth()
    const [isSubmitting, setIsSubmitting] = useState(false)
    // per-line total, not just unit price - a cart line can be more than one
    // copy of the same book (see CartItem's quantity stepper)
    const total = cart.reduce((sum, item) => sum + parseInt(item.discountPrice) * (item.quantity || 1), 0);
    const totalItemCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

    // total order weight, looked up live from each book's current
    // itemWeight (not stored on the cart item) - used to decide whether the
    // heavier delivery rate applies
    const totalWeightGrams = cart.reduce((sum, item) => {
        const book = booksData?.find(b => b._id === item.bookId);
        const perCopy = parseWeightToGrams(book?.itemWeight) || FALLBACK_BOOK_WEIGHT_GRAMS;
        return sum + perCopy * (item.quantity || 1);
    }, 0);
    const isHeavyOrder = totalWeightGrams > HEAVY_ORDER_THRESHOLD_GRAMS;
    const DELIVERY_CHARGE = isHeavyOrder ? HEAVY_DELIVERY_CHARGE : NORMAL_DELIVERY_CHARGE;


    // react-hook-form keeps every typed value through failed submits and
    // focuses the first invalid field on its own (shouldFocusError)
    const { register, handleSubmit, reset, watch, formState: { errors } } = useForm({
        reValidateMode: 'onChange',
    });

    // No delivery charge until the customer picks an area - the summary
    // says "Select delivery area" and the total excludes delivery until then.
    // Submit is blocked until an area is chosen.
    const selectedArea = watch('area');
    const selectedCharge = selectedArea
        ? (selectedArea === 'outside' ? DELIVERY_CHARGE.outside : DELIVERY_CHARGE.dhaka)
        : null;
    const displayTotal = total + (selectedCharge ?? 0);
    // shown on its own line in the summary: the heavy rate minus the normal
    // rate (display only - the total and the server's charge are unchanged)
    const baseCharge = selectedArea ? NORMAL_DELIVERY_CHARGE[selectedArea === 'outside' ? 'outside' : 'dhaka'] : null;
    const extraWeightCharge = selectedCharge !== null && baseCharge !== null ? Math.max(0, selectedCharge - baseCharge) : 0;
    const navigate = useNavigate()



    // isSubmitting (state) only updates on the next render, so a fast double
    // click / double Enter could still send two orders. A ref updates
    // immediately and blocks the second submit.
    const submittingRef = useRef(false)
    // one id per checkout - the server uses it to ignore a repeat of the same
    // order (e.g. a retry after a slow network), so it's only placed and
    // emailed once
    const clientOrderIdRef = useRef(
        (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    )

    // InitiateCheckout - once per visit to checkout, as soon as the cart is known
    const checkoutTrackedRef = useRef(false)
    useEffect(() => {
        if (checkoutTrackedRef.current || cart.length === 0) return
        checkoutTrackedRef.current = true
        trackPixelEvent('InitiateCheckout', {
            content_ids: cart.map(item => item?.bookId),
            contents: cart.map(item => ({ id: item?.bookId, quantity: item?.quantity || 1 })),
            content_type: 'product',
            num_items: totalItemCount,
            value: total,
            currency: 'BDT',
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cart.length])

    const onSubmit = data => {
        if (submittingRef.current) return
        submittingRef.current = true
        setIsSubmitting(true)

        // worked out from the submitted area (always set - it's required),
        // same rates as the summary shows
        const deliveryCharge = data.area === 'outside' ? DELIVERY_CHARGE.outside : DELIVERY_CHARGE.dhaka;
        const totalAmount = (total + deliveryCharge);

        // save payment insformation to database
        const currentDate = new Date();
        const date = format(currentDate, 'yyyy-MM-dd HH:mm:ss');

        const order = {
            cart, orderQuantity: cart.reduce((sum, item) => sum + (item.quantity || 1), 0), total, deliveryCharge, totalAmount, data, date, email: user?.email,
            totalWeightGrams, isHeavyOrder,
            cartItems: cart.map(item => item?._id),
            itemNames: cart.map(item => item?.name),
            bookItems: cart.map(item => item?.bookId),
            status: 'pending',
            clientOrderId: clientOrderIdRef.current,
        }
        axiosSecure.post('/orders', order)
            .then(res => {
                if (res.data.insertResult.insertedId) {
                    // real Purchase event - the single most valuable signal
                    // for Meta ad optimization, fired only on an actually
                    // confirmed order (see src/utils/fbPixel.js). Skipped when
                    // the server says this order already existed (a retry), so
                    // one order is never counted twice. IDs are BOOK ids (same
                    // as ViewContent/AddToCart), not cart-line ids, so Meta can
                    // match the purchase to the books that were viewed.
                    if (!res.data.duplicate) {
                        trackPixelEvent('Purchase', {
                            value: totalAmount,
                            currency: 'BDT',
                            content_ids: cart.map(item => item?.bookId),
                            contents: cart.map(item => ({ id: item?.bookId, quantity: item?.quantity || 1 })),
                            content_type: 'product',
                            num_items: totalItemCount,
                        });
                    }

                    reset();
                    refetch();
                    navigate('/dashboard/orderHistory')
                    // dipslay confimr

                    showSuccessToast(`${cart.length} books order has confirmed.`)
                }
            })
            .catch(err => {
                console.error(err);
                // 409 = this cart was already turned into an order (e.g. by a
                // request that was already on its way) - don't place it again
                if (err.response?.status === 409) {
                    refetch();
                    navigate('/dashboard/orderHistory')
                    return
                }
                submittingRef.current = false
                setIsSubmitting(false)
                showErrorToast('Could not place order', err.response?.data?.message || 'Please check your connection and try again.')
            })

    };

    const confirmLabel = selectedArea
        ? `Confirm order · ${formatTaka(displayTotal)}`
        : 'Confirm order';

    return (
        <div className="pt-header pb-16 bg-gray-50 dark:bg-gray-900 min-h-screen">
            <Helmet>
                <title>Book Ocean BD | Checkout</title>
            </Helmet>
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="mb-6">
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Checkout</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Cash on delivery across Bangladesh.</p>
                </div>

                {cart.length === 0 ? (
                    <div className={`${card} max-w-md mx-auto text-center py-14 px-6`}>
                        <FiShoppingBag className="text-5xl text-gray-300 dark:text-gray-600 mx-auto mb-4" aria-hidden="true" />
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Your cart is empty</h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Add a few books before checking out.</p>
                        <Button to="/">
                            Browse books <FiArrowRight size={16} aria-hidden="true" />
                        </Button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        noValidate
                        className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start"
                    >
                        {/* left: the form (about 60%) */}
                        <div className="lg:col-span-3 flex flex-col gap-6 min-w-0">

                            {/* delivery details */}
                            <section className={`${card} p-5 sm:p-6`} aria-labelledby="details-heading">
                                <h2 id="details-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-5">Delivery details</h2>
                                <div className="flex flex-col gap-5">
                                    <div>
                                        <label htmlFor="checkout-name" className={labelClass}>Full name<Required /></label>
                                        <input
                                            id="checkout-name"
                                            type="text"
                                            autoComplete="name"
                                            placeholder="Your full name"
                                            aria-required="true"
                                            aria-invalid={errors.name ? 'true' : 'false'}
                                            aria-describedby={errors.name ? 'checkout-name-error' : undefined}
                                            className={`input input-bordered w-full text-base ${errors.name ? 'input-error' : ''}`}
                                            {...register('name', {
                                                validate: (v) => (v || '').trim().length > 0 || 'Enter your full name.',
                                            })}
                                        />
                                        <FieldError id="checkout-name-error" message={errors.name?.message} />
                                    </div>

                                    <div>
                                        <label htmlFor="checkout-phone" className={labelClass}>Mobile number<Required /></label>
                                        <input
                                            id="checkout-phone"
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="tel"
                                            placeholder="01XXXXXXXXX"
                                            aria-required="true"
                                            aria-invalid={errors.phone ? 'true' : 'false'}
                                            aria-describedby={errors.phone ? 'checkout-phone-error' : 'checkout-phone-hint'}
                                            className={`input input-bordered w-full text-base ${errors.phone ? 'input-error' : ''}`}
                                            {...register('phone', {
                                                setValueAs: normalizeBdPhone,
                                                required: 'Enter your mobile number.',
                                                pattern: { value: BD_MOBILE, message: 'Enter a valid Bangladeshi mobile number, e.g. 01712345678.' },
                                            })}
                                        />
                                        {errors.phone
                                            ? <FieldError id="checkout-phone-error" message={errors.phone.message} />
                                            : <p id="checkout-phone-hint" className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">The courier will call this number before delivery.</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="checkout-address" className={labelClass}>Full address<Required /></label>
                                        <textarea
                                            id="checkout-address"
                                            rows={3}
                                            autoComplete="street-address"
                                            placeholder="House, road, area, thana, district"
                                            aria-required="true"
                                            aria-invalid={errors.address ? 'true' : 'false'}
                                            aria-describedby={errors.address ? 'checkout-address-error' : undefined}
                                            className={`textarea textarea-bordered w-full text-base leading-normal ${errors.address ? 'textarea-error' : ''}`}
                                            {...register('address', {
                                                validate: (v) => (v || '').trim().length > 0 || 'Enter your delivery address.',
                                            })}
                                        />
                                        <FieldError id="checkout-address-error" message={errors.address?.message} />
                                    </div>
                                </div>
                            </section>

                            {/* delivery area */}
                            <section className={`${card} p-5 sm:p-6`}>
                                <fieldset aria-describedby={errors.area ? 'checkout-area-error' : undefined}>
                                    <legend className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                                        Delivery area<Required />
                                    </legend>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {AREAS.map(({ value, label }) => {
                                            const checked = selectedArea === value;
                                            return (
                                                <label
                                                    key={value}
                                                    className={`flex items-center gap-3 min-h-[56px] px-4 py-3 rounded-lg border cursor-pointer transition-colors ${checked
                                                        ? 'border-brand bg-brand-soft ring-1 ring-brand dark:bg-blue-900/30 dark:border-blue-400 dark:ring-blue-400'
                                                        : errors.area
                                                            ? 'border-red-600 dark:border-red-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                                                            : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        value={value}
                                                        className="w-5 h-5 shrink-0 accent-blue-600 dark:accent-blue-400 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                                                        aria-invalid={errors.area ? 'true' : 'false'}
                                                        {...register('area', { required: 'Choose a delivery area.' })}
                                                    />
                                                    <span className="flex-1 font-medium text-gray-900 dark:text-white">{label}</span>
                                                    <span className="font-semibold text-gray-900 dark:text-white tabular-nums">{formatTaka(DELIVERY_CHARGE[value])}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <FieldError id="checkout-area-error" message={errors.area?.message} />
                                    {isHeavyOrder && (
                                        <p className="mt-3 text-sm text-orange-700 dark:text-orange-300">
                                            Heavier delivery rate applies - this order weighs over 2 kg.
                                        </p>
                                    )}
                                </fieldset>
                            </section>

                            {/* payment method */}
                            <section className={`${card} p-5 sm:p-6`} aria-labelledby="payment-heading">
                                <h2 id="payment-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Payment method</h2>
                                <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-brand ring-1 ring-brand bg-brand-soft dark:bg-blue-900/30 dark:border-blue-400 dark:ring-blue-400">
                                    {/* the only option, shown as already chosen */}
                                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 border-brand dark:border-blue-400 flex items-center justify-center" aria-hidden="true">
                                        <span className="w-2.5 h-2.5 rounded-full bg-brand dark:bg-blue-400" />
                                    </span>
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">Cash on delivery</p>
                                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">Pay in cash when your books arrive.</p>
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* right: order summary (about 40%) - sticky on desktop,
                            starting below the fixed header */}
                        <aside
                            className="lg:col-span-2 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] min-w-0"
                            aria-labelledby="summary-heading"
                        >
                            <div className={`${card} overflow-hidden`}>
                                <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
                                    <h2 id="summary-heading" className="text-lg font-semibold text-gray-900 dark:text-white">
                                        Order summary <span className="text-sm font-normal text-gray-600 dark:text-gray-400">({totalItemCount} {totalItemCount === 1 ? 'item' : 'items'})</span>
                                    </h2>
                                </div>

                                <ul className="max-h-72 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-700 scrollbar-thin scrollbar-webkit">
                                    {cart.map((book, i) => (
                                        <li key={book._id || i} className="flex items-start gap-3 px-5 py-4">
                                            <img
                                                className="w-12 h-16 shrink-0 rounded-md object-cover bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700"
                                                src={optimizedImage(book.image, 160)}
                                                alt=""
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 capitalize">{book.name}</p>
                                                <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">Qty {book.quantity || 1}</p>
                                            </div>
                                            <span className="text-sm font-medium text-gray-900 dark:text-white tabular-nums text-right shrink-0">
                                                {formatTaka(book.discountPrice * (book.quantity || 1))}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                <dl className="px-5 py-4 space-y-3 border-t border-gray-200 dark:border-gray-700 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-gray-700 dark:text-gray-300">Subtotal</dt>
                                        <dd className="font-medium text-gray-900 dark:text-white tabular-nums">{formatTaka(total)}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-gray-700 dark:text-gray-300">
                                            Delivery{selectedArea && <span className="text-gray-600 dark:text-gray-400"> ({selectedArea === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka'})</span>}
                                        </dt>
                                        <dd className={selectedCharge === null ? 'text-gray-600 dark:text-gray-400 text-right' : 'font-medium text-gray-900 dark:text-white tabular-nums'}>
                                            {selectedCharge === null ? 'Select delivery area' : formatTaka(selectedCharge - extraWeightCharge)}
                                        </dd>
                                    </div>
                                    {extraWeightCharge > 0 && (
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-gray-700 dark:text-gray-300">
                                                Extra weight charge<span className="text-gray-600 dark:text-gray-400"> (over 2 kg)</span>
                                            </dt>
                                            <dd className="font-medium text-gray-900 dark:text-white tabular-nums">{formatTaka(extraWeightCharge)}</dd>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-baseline gap-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                                        <dt className="text-base font-semibold text-gray-900 dark:text-white">
                                            {selectedCharge === null ? 'Total (excluding delivery)' : 'Total'}
                                        </dt>
                                        <dd className="text-xl font-bold text-gray-900 dark:text-white tabular-nums">{formatTaka(displayTotal)}</dd>
                                    </div>
                                </dl>

                                <div className="px-5 pb-5">
                                    <Button type="submit" size="lg" fullWidth loading={isSubmitting} aria-live="polite">
                                        {isSubmitting ? 'Placing order...' : confirmLabel}
                                    </Button>
                                    <p className="mt-3 text-sm text-center text-gray-600 dark:text-gray-400">
                                        100% authentic books. Need help? Call{' '}
                                        <a href={HELP_PHONE_HREF} className="font-medium text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:no-underline">{HELP_PHONE}</a>
                                    </p>
                                </div>
                            </div>
                        </aside>
                    </form>
                )}
            </div>
        </div>
    );
};

FieldError.propTypes = {
    id: PropTypes.string.isRequired,
    message: PropTypes.string,
};

export default Checkout;
