import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FiCheckCircle, FiCopy } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import useAxiosSecure from '../../hooks/useAxiosSecure';
import { normalizeBdPhone, BD_MOBILE } from '../../utils/phone';
import { isAllowedBookText, savePreorderPass, preorderStatusPath } from '../../utils/preorder';
import {
    card, labelClass, hintClass, inputClass, textareaClass, primaryBtn, secondaryBtn,
    Required, FieldError, ErrorBox, applyServerErrors,
} from './formParts';

const FORMATS = [
    { value: 'any', label: 'Any' },
    { value: 'paperback', label: 'Paperback' },
    { value: 'hardcover', label: 'Hardcover' },
];
const AREAS = [
    { value: 'dhaka', label: 'Inside Dhaka' },
    { value: 'outside', label: 'Outside Dhaka' },
];

const PreOrderRequestForm = ({ initialBookText = '', initialAuthor = '', bookId = '' }) => {
    const { user, loading } = useAuth();
    const [axiosSecure] = useAxiosSecure();
    const [sent, setSent] = useState(null); // { number }
    const [formError, setFormError] = useState('');
    const [copied, setCopied] = useState(false);
    const successRef = useRef(null);

    const {
        register, handleSubmit, setError, reset, getValues, setValue,
        formState: { errors, isSubmitting },
    } = useForm({
        shouldFocusError: true,
        reValidateMode: 'onChange',
        defaultValues: {
            bookText: initialBookText, author: initialAuthor, format: 'any', quantity: 1,
            name: '', phone: '', area: '', address: '', note: '', website: '',
        },
    });

    // book details from a book page or the search box
    useEffect(() => {
        if (initialBookText) setValue('bookText', initialBookText);
        if (initialAuthor) setValue('author', initialAuthor);
    }, [initialBookText, initialAuthor, setValue]);

    // saved details for logged-in customers (only fills empty fields).
    // Waits for `loading`: the login token is stored only after that.
    useEffect(() => {
        if (loading || !user?.email) return;
        let cancelled = false;
        axiosSecure.get('/users/profile').then(({ data }) => {
            if (cancelled || !data) return;
            const fill = (field, value) => { if (value && !getValues(field)) setValue(field, value); };
            fill('name', data.name || user.displayName);
            fill('phone', normalizeBdPhone(data.phone));
            fill('address', data.address);
        }).catch(() => { /* the form still works without saved details */ });
        return () => { cancelled = true; };
    }, [loading, user?.email, user?.displayName, axiosSecure, getValues, setValue]);

    useEffect(() => {
        // the success card is much shorter than the form, so bring its top
        // into view (below the fixed header, see scroll-padding in index.css)
        // before moving focus to it
        if (!sent || !successRef.current) return;
        successRef.current.scrollIntoView({ block: 'start' });
        successRef.current.focus({ preventScroll: true });
    }, [sent]);

    const onSubmit = async (data) => {
        setFormError('');
        try {
            const res = await axiosSecure.post('/preorders', { ...data, quantity: Number(data.quantity), bookId: bookId || undefined });
            savePreorderPass(res.data.number, res.data.pass);
            setSent({ number: res.data.number });
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };

    const copyNumber = async () => {
        try {
            await navigator.clipboard.writeText(sent.number);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard blocked: the number is on screen */ }
    };

    if (sent) {
        return (
            <div ref={successRef} tabIndex={-1} className={`${card} p-6 sm:p-8 text-center outline-none`} role="status">
                <FiCheckCircle className="mx-auto text-green-600 dark:text-green-400" size={40} aria-hidden="true" />
                <h2 className="mt-3 text-xl font-bold text-gray-900 dark:text-white">Request received</h2>
                <p className="mt-2 text-gray-700 dark:text-gray-300">We&apos;ll contact you about the price and availability.</p>
                <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-lg bg-gray-100 dark:bg-gray-900 px-4 py-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Pre-order number</span>
                    <span className="font-mono text-lg font-bold tracking-wider text-gray-900 dark:text-white">{sent.number}</span>
                    <button type="button" onClick={copyNumber} className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-sm font-medium text-blue-700 dark:text-blue-300 hover:bg-white dark:hover:bg-gray-800">
                        <FiCopy aria-hidden="true" /> {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
                {!user?.email && (
                    <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                        Keep this number. You&apos;ll need it with your phone number to check your request.
                    </p>
                )}
                <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                    <Link to={preorderStatusPath(sent.number)} className={primaryBtn}>Check status</Link>
                    <button type="button" className={secondaryBtn} onClick={() => { reset({ ...getValues(), bookText: '', author: '', note: '', quantity: 1, format: 'any' }); setSent(null); }}>
                        Request another book
                    </button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className={`${card} p-5 sm:p-6`} aria-labelledby="preorder-form-title">
            <h2 id="preorder-form-title" className="text-lg font-semibold text-gray-900 dark:text-white">Request a book</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Free, and not an order. We&apos;ll reply with the price and arrival time.</p>

            <div className="mt-5 flex flex-col gap-5">
                <div>
                    <label htmlFor="po-book" className={labelClass}>Book name or Amazon link<Required /></label>
                    <input
                        id="po-book"
                        type="text"
                        placeholder="e.g. The Name of the Wind, or an amazon.com link"
                        aria-required="true"
                        aria-invalid={errors.bookText ? 'true' : 'false'}
                        aria-describedby={errors.bookText ? 'po-book-error' : undefined}
                        maxLength={300}
                        className={inputClass(errors.bookText)}
                        {...register('bookText', {
                            validate: (v) => {
                                const t = (v || '').trim();
                                if (t.length < 2) return 'Enter the book name or an Amazon link.';
                                if (!isAllowedBookText(t)) return 'Only Amazon links are accepted. You can also type the book name.';
                                return true;
                            },
                        })}
                    />
                    <FieldError id="po-book-error" message={errors.bookText?.message} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="sm:col-span-2">
                        <label htmlFor="po-author" className={labelClass}>Author</label>
                        <input id="po-author" type="text" maxLength={120} placeholder="If you know it" className={inputClass(false)} {...register('author')} />
                    </div>
                    <div>
                        <label htmlFor="po-qty" className={labelClass}>Quantity</label>
                        <input
                            id="po-qty"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={10}
                            aria-invalid={errors.quantity ? 'true' : 'false'}
                            aria-describedby={errors.quantity ? 'po-qty-error' : undefined}
                            className={inputClass(errors.quantity)}
                            {...register('quantity', {
                                validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 10) || 'Choose 1 to 10 copies.',
                            })}
                        />
                        <FieldError id="po-qty-error" message={errors.quantity?.message} />
                    </div>
                </div>

                <fieldset>
                    <legend className={labelClass}>Format</legend>
                    <div className="flex flex-wrap gap-2">
                        {FORMATS.map(({ value, label }) => (
                            <label key={value} className="relative">
                                <input type="radio" value={value} className="peer sr-only" {...register('format')} />
                                <span className="inline-flex items-center min-h-[44px] px-4 rounded-full border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer peer-checked:border-gray-900 peer-checked:bg-gray-900 peer-checked:text-white dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-gray-900 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                                    {label}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <hr className="border-gray-200 dark:border-gray-700" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                        <label htmlFor="po-name" className={labelClass}>Your name<Required /></label>
                        <input
                            id="po-name"
                            type="text"
                            autoComplete="name"
                            maxLength={80}
                            aria-required="true"
                            aria-invalid={errors.name ? 'true' : 'false'}
                            aria-describedby={errors.name ? 'po-name-error' : undefined}
                            className={inputClass(errors.name)}
                            {...register('name', { validate: (v) => (v || '').trim().length >= 2 || 'Enter your name.' })}
                        />
                        <FieldError id="po-name-error" message={errors.name?.message} />
                    </div>
                    <div>
                        <label htmlFor="po-phone" className={labelClass}>Mobile number<Required /></label>
                        <input
                            id="po-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="01XXXXXXXXX"
                            aria-required="true"
                            aria-invalid={errors.phone ? 'true' : 'false'}
                            aria-describedby={errors.phone ? 'po-phone-error' : 'po-phone-hint'}
                            className={inputClass(errors.phone)}
                            {...register('phone', {
                                setValueAs: normalizeBdPhone,
                                required: 'Enter your mobile number.',
                                pattern: { value: BD_MOBILE, message: 'Enter a valid Bangladeshi mobile number, e.g. 01712345678.' },
                            })}
                        />
                        {errors.phone
                            ? <FieldError id="po-phone-error" message={errors.phone.message} />
                            : <p id="po-phone-hint" className={hintClass}>We&apos;ll call or message you on this number.</p>}
                    </div>
                </div>

                <fieldset aria-describedby={errors.area ? 'po-area-error' : undefined}>
                    <legend className={labelClass}>Delivery area<Required /></legend>
                    <div className="grid grid-cols-2 gap-3">
                        {AREAS.map(({ value, label }) => (
                            <label key={value} className="relative">
                                <input
                                    type="radio"
                                    value={value}
                                    className="peer sr-only"
                                    {...register('area', { required: 'Choose a delivery area.' })}
                                />
                                <span className="flex items-center min-h-[48px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer peer-checked:border-blue-600 peer-checked:ring-1 peer-checked:ring-blue-600 peer-checked:bg-blue-50 dark:peer-checked:bg-blue-950/40 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">
                                    {label}
                                </span>
                            </label>
                        ))}
                    </div>
                    <FieldError id="po-area-error" message={errors.area?.message} />
                </fieldset>

                <div>
                    <label htmlFor="po-address" className={labelClass}>Full address</label>
                    <textarea
                        id="po-address"
                        rows={2}
                        autoComplete="street-address"
                        maxLength={300}
                        placeholder="House, road, area, thana, district"
                        aria-invalid={errors.address ? 'true' : 'false'}
                        aria-describedby={errors.address ? 'po-address-error' : 'po-address-hint'}
                        className={textareaClass(errors.address)}
                        {...register('address', {
                            validate: (v) => !(v || '').trim() || (v || '').trim().length >= 10 || 'Enter the full address: house, road, area, thana, district.',
                        })}
                    />
                    {errors.address
                        ? <FieldError id="po-address-error" message={errors.address.message} />
                        : <p id="po-address-hint" className={hintClass}>Needed before you accept a quote. You can add it later.</p>}
                </div>

                <div>
                    <label htmlFor="po-note" className={labelClass}>Note</label>
                    <textarea id="po-note" rows={2} maxLength={500} placeholder="Edition, language, cover or anything else we should know" className={textareaClass(false)} {...register('note')} />
                </div>

                {/* spam trap: hidden from people and screen readers */}
                <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                    <label htmlFor="po-website">Website</label>
                    <input id="po-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
                </div>

                {formError && <ErrorBox>{formError}</ErrorBox>}

                <button type="submit" disabled={isSubmitting} className={`${primaryBtn} w-full`}>
                    {isSubmitting ? 'Sending...' : 'Send request'}
                </button>
                <p className="-mt-2 text-center text-xs text-gray-600 dark:text-gray-400">
                    We never ask for your bKash PIN, OTP or card number.
                </p>
            </div>
        </form>
    );
};

PreOrderRequestForm.propTypes = {
    initialBookText: PropTypes.string,
    initialAuthor: PropTypes.string,
    bookId: PropTypes.string,
};

export default PreOrderRequestForm;
