import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { FiAlertTriangle, FiArrowRight, FiCheckCircle, FiInfo, FiPhone } from 'react-icons/fi';
import { FaFacebookMessenger } from 'react-icons/fa';
import useAuth from '../../hooks/useAuth';
import useAxiosSecure from '../../hooks/useAxiosSecure';
import { formatTaka } from '../../utils/price';
import { normalizeBdPhone, BD_MOBILE } from '../../utils/phone';
import {
    PREORDER_STATUS, statusLabel, FORMAT_LABEL, AREA_LABEL, formatDate, formatDateTime, nextStepText,
    getPreorderPass, savePreorderPass, preorderStatusPath,
} from '../../utils/preorder';
import PreOrderRules from './PreOrderRules';
import PreOrderTimeline from './PreOrderTimeline';
import PreOrderPayment from './PreOrderPayment';
import {
    card, labelClass, inputClass, textareaClass, primaryBtn, secondaryBtn,
    Required, FieldError, ErrorBox, applyServerErrors,
} from './formParts';

const NUMBER_RE = /^PO-[A-HJ-NP-Z2-9]{8}$/;

// with paymentStatus: an accepted pre-order whose payment is being checked
// shows "Pending confirmation" (the customer's view of it)
export const StatusBadge = ({ status, paymentStatus }) => {
    const pending = status === 'accepted' && paymentStatus === 'under_review';
    return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${pending ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' : PREORDER_STATUS[status]?.badge || 'bg-gray-200 text-gray-800'}`}>
            {pending ? 'Pending confirmation' : statusLabel(status)}
        </span>
    );
};
StatusBadge.propTypes = { status: PropTypes.string, paymentStatus: PropTypes.string };

const Row = ({ label, value, strong = false }) => (
    <div className={`flex justify-between gap-4 py-1.5 ${strong ? 'font-bold text-gray-900 dark:text-white text-base' : 'text-gray-700 dark:text-gray-300'}`}>
        <dt>{label}</dt>
        <dd className="text-right tabular-nums">{value}</dd>
    </div>
);
Row.propTypes = { label: PropTypes.node, value: PropTypes.node, strong: PropTypes.bool };

// Price breakdown for a quote or for the accepted snapshot.
const PriceTable = ({ q }) => (
    <dl className="text-sm divide-y divide-gray-100 dark:divide-gray-700">
        <Row label={q.quantity > 1 ? `Book price (${formatTaka(q.unitPrice)} × ${q.quantity})` : 'Book price'} value={formatTaka(q.subtotal)} />
        <Row label="Delivery charge" value={formatTaka(q.deliveryCharge)} />
        <Row label="Total" value={formatTaka(q.total)} strong />
        {q.advance > 0 && <Row label={`Advance (${q.advancePercent}%, by bKash or Nagad)`} value={formatTaka(q.advance)} />}
        <Row label="Pay on delivery" value={formatTaka(q.dueOnDelivery)} />
    </dl>
);
PriceTable.propTypes = { q: PropTypes.object.isRequired };

// ---------- guest lookup ----------
const Lookup = ({ initialNumber, onFound, notice }) => {
    const [axiosSecure] = useAxiosSecure();
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { number: initialNumber || '', phone: '' },
        shouldFocusError: true,
    });
    const onSubmit = async ({ number, phone }) => {
        setFormError('');
        try {
            const res = await axiosSecure.post('/preorders/access', { number: number.trim().toUpperCase(), phone });
            savePreorderPass(res.data.number, res.data.pass);
            onFound(res.data.number);
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className={`${card} p-5 sm:p-6 max-w-lg`}>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Find your pre-order</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Enter your pre-order number and the phone number you used.</p>
            {notice && <div className="mt-4"><ErrorBox>{notice}</ErrorBox></div>}
            <div className="mt-5 flex flex-col gap-5">
                <div>
                    <label htmlFor="lk-number" className={labelClass}>Pre-order number<Required /></label>
                    <input
                        id="lk-number"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="characters"
                        placeholder="PO-XXXXXXXX"
                        aria-invalid={errors.number ? 'true' : 'false'}
                        aria-describedby={errors.number ? 'lk-number-error' : undefined}
                        className={`${inputClass(errors.number)} font-mono uppercase`}
                        {...register('number', {
                            validate: (v) => NUMBER_RE.test((v || '').trim().toUpperCase()) || 'Enter the number in the form PO-XXXXXXXX.',
                        })}
                    />
                    <FieldError id="lk-number-error" message={errors.number?.message} />
                </div>
                <div>
                    <label htmlFor="lk-phone" className={labelClass}>Mobile number<Required /></label>
                    <input
                        id="lk-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="01XXXXXXXXX"
                        aria-invalid={errors.phone ? 'true' : 'false'}
                        aria-describedby={errors.phone ? 'lk-phone-error' : undefined}
                        className={inputClass(errors.phone)}
                        {...register('phone', {
                            setValueAs: normalizeBdPhone,
                            required: 'Enter your mobile number.',
                            pattern: { value: BD_MOBILE, message: 'Enter a valid Bangladeshi mobile number, e.g. 01712345678.' },
                        })}
                    />
                    <FieldError id="lk-phone-error" message={errors.phone?.message} />
                </div>
                {formError && <ErrorBox>{formError}</ErrorBox>}
                <button type="submit" disabled={isSubmitting} className={primaryBtn}>{isSubmitting ? 'Checking...' : 'Show my pre-order'}</button>
            </div>
        </form>
    );
};
Lookup.propTypes = { initialNumber: PropTypes.string, onFound: PropTypes.func.isRequired, notice: PropTypes.string };

// ---------- accept / decline ----------
const QuoteActions = ({ p, request, onDone }) => {
    const [mode, setMode] = useState('accept'); // accept | decline
    const [formError, setFormError] = useState('');
    const needsAddress = !p.customer.hasAddress;
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { acceptRules: false, address: '', reason: '' },
        shouldFocusError: true,
    });

    const accept = async ({ acceptRules, address }) => {
        setFormError('');
        try {
            await request('post', `/preorders/${p.number}/accept`, { acceptRules, quoteVersion: p.quote.version, ...(needsAddress ? { address } : {}) });
            onDone('accepted');
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
            if (err?.response?.status === 409) onDone();
        }
    };
    const decline = async ({ reason }) => {
        setFormError('');
        try {
            await request('post', `/preorders/${p.number}/decline`, { reason });
            onDone('declined');
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };

    if (mode === 'decline') {
        return (
            <form onSubmit={handleSubmit(decline)} noValidate className="flex flex-col gap-4">
                <div>
                    <label htmlFor="dc-reason" className={labelClass}>Why are you declining? (optional)</label>
                    <textarea id="dc-reason" rows={2} maxLength={300} className={textareaClass(false)} {...register('reason')} />
                </div>
                {formError && <ErrorBox>{formError}</ErrorBox>}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button type="submit" disabled={isSubmitting} className={secondaryBtn}>{isSubmitting ? 'Declining...' : 'Yes, decline this quote'}</button>
                    <button type="button" onClick={() => setMode('accept')} className="min-h-[44px] px-4 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">Go back</button>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit(accept)} noValidate className="flex flex-col gap-5">
            {needsAddress && (
                <div>
                    <label htmlFor="ac-address" className={labelClass}>Full delivery address<Required /></label>
                    <textarea
                        id="ac-address"
                        rows={2}
                        autoComplete="street-address"
                        maxLength={300}
                        placeholder="House, road, area, thana, district"
                        aria-invalid={errors.address ? 'true' : 'false'}
                        aria-describedby={errors.address ? 'ac-address-error' : undefined}
                        className={textareaClass(errors.address)}
                        {...register('address', {
                            validate: (v) => (v || '').trim().length >= 10 || 'Enter the full address: house, road, area, thana, district.',
                        })}
                    />
                    <FieldError id="ac-address-error" message={errors.address?.message} />
                </div>
            )}
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <PreOrderRules rules={p.rules} headingId="accept-rules-title" compact />
            </div>
            <div>
                <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
                    <input
                        type="checkbox"
                        className="mt-0.5 w-5 h-5 accent-blue-600 shrink-0"
                        aria-invalid={errors.acceptRules ? 'true' : 'false'}
                        aria-describedby={errors.acceptRules ? 'ac-rules-error' : undefined}
                        {...register('acceptRules', { validate: (v) => v === true || 'Please tick “I accept the pre-order rules”.' })}
                    />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">I accept the pre-order rules</span>
                </label>
                <FieldError id="ac-rules-error" message={errors.acceptRules?.message} />
            </div>
            {formError && <ErrorBox>{formError}</ErrorBox>}
            <div className="flex flex-col sm:flex-row gap-3">
                <button type="submit" disabled={isSubmitting} className={primaryBtn}>
                    {isSubmitting ? 'Accepting...' : `Accept quote · ${formatTaka(p.quote.total)}`}
                </button>
                <button type="button" onClick={() => setMode('decline')} className={secondaryBtn}>Decline</button>
            </div>
        </form>
    );
};
QuoteActions.propTypes = { p: PropTypes.object.isRequired, request: PropTypes.func.isRequired, onDone: PropTypes.func.isRequired };

// ---------- cancel ----------
const LATE_STATUSES = ['ordered', 'arrived', 'out_for_delivery'];
const CancelBox = ({ p, request, onDone }) => {
    const [open, setOpen] = useState(false);
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, setError, formState: { isSubmitting } } = useForm({ defaultValues: { reason: '' } });
    if (!p.canCancel) {
        if (!LATE_STATUSES.includes(p.status)) return null;
        return (
            <section className={`${card} p-5 sm:p-6`} aria-labelledby="help-title">
                <h2 id="help-title" className="text-base font-semibold text-gray-900 dark:text-white">Need to cancel or change something?</h2>
                <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">We&apos;ve already ordered your book, so please contact us.</p>
                <div className="mt-4 flex flex-col sm:flex-row gap-3">
                    <a href="tel:+8801568175528" className={secondaryBtn}><FiPhone aria-hidden="true" /> Call 01568175528</a>
                    <a href="https://m.me/bookoceanbd" target="_blank" rel="noreferrer" className={secondaryBtn}><FaFacebookMessenger aria-hidden="true" /> Message us</a>
                </div>
            </section>
        );
    }
    const cancel = async ({ reason }) => {
        setFormError('');
        try {
            await request('post', `/preorders/${p.number}/cancel`, { reason });
            onDone('cancelled');
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
            if (err?.response?.status === 409) onDone();
        }
    };
    return (
        <section className={`${card} p-5 sm:p-6`} aria-labelledby="cancel-title">
            <h2 id="cancel-title" className="text-base font-semibold text-gray-900 dark:text-white">Cancel this pre-order</h2>
            <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                {p.cancelReason === 'late'
                    ? 'Your book is more than 14 days later than the latest estimated date, so you can cancel for free.'
                    : 'You can cancel for free until your pre-order is confirmed. After that, it cannot be cancelled, exchanged or switched to another book.'}
                {p.accepted?.advance > 0 && ' Any advance you paid will be refunded in full within 10 days.'}
            </p>
            {!open ? (
                <button type="button" onClick={() => setOpen(true)} className={`${secondaryBtn} mt-4`}>Cancel pre-order</button>
            ) : (
                <form onSubmit={handleSubmit(cancel)} noValidate className="mt-4 flex flex-col gap-4">
                    <div>
                        <label htmlFor="cx-reason" className={labelClass}>Why are you cancelling? (optional)</label>
                        <textarea id="cx-reason" rows={2} maxLength={300} className={textareaClass(false)} {...register('reason')} />
                    </div>
                    {formError && <ErrorBox>{formError}</ErrorBox>}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button type="submit" disabled={isSubmitting} className={`${secondaryBtn} border-red-300 text-red-800 dark:text-red-300 dark:border-red-800`}>{isSubmitting ? 'Cancelling...' : 'Yes, cancel my pre-order'}</button>
                        <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-4 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">Keep my pre-order</button>
                    </div>
                </form>
            )}
        </section>
    );
};
CancelBox.propTypes = { p: PropTypes.object.isRequired, request: PropTypes.func.isRequired, onDone: PropTypes.func.isRequired };

// ---------- the page ----------
const PreOrderStatus = () => {
    const { number: fromPath } = useParams();
    const [search] = useSearchParams();
    const rawNumber = fromPath || search.get('n') || '';
    const number = (rawNumber || '').toUpperCase();
    const validNumber = NUMBER_RE.test(number);
    const { user, loading } = useAuth();
    const [axiosSecure] = useAxiosSecure();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [passVersion, setPassVersion] = useState(0);
    const [flash, setFlash] = useState('');
    const flashRef = useRef(null);
    const pass = validNumber ? getPreorderPass(number) : '';
    const canTry = validNumber && !loading && (!!pass || !!user?.email);

    // sends the guest pass (if any); a logged-in owner is recognised by login
    const request = (method, url, body) =>
        axiosSecure[method](url, ...(method === 'get' ? [] : [body]), { headers: pass ? { 'x-preorder-pass': pass } : {} });

    const { data: p, isPending, isError, error, refetch } = useQuery({
        queryKey: ['preorder', number, passVersion, user?.email || ''],
        enabled: canTry,
        retry: false,
        queryFn: async () => (await request('get', `/preorders/${number}`)).data,
    });

    useEffect(() => {
        if (flash) flashRef.current?.focus();
    }, [flash]);

    const onFound = (found) => {
        setPassVersion((v) => v + 1);
        if (found !== number) navigate(preorderStatusPath(found));
    };
    const onDone = (what) => {
        if (what === 'accepted') setFlash('Thank you. Your quote is accepted.');
        if (what === 'declined') setFlash('You declined this quote.');
        if (what === 'cancelled') setFlash('Your pre-order is cancelled.');
        if (what === 'paid') setFlash("Thank you. We'll check your payment and confirm your pre-order.");
        refetch();
        queryClient.invalidateQueries({ queryKey: ['my-preorders'] });
    };

    const notFound = isError && error?.response?.status === 404;
    const showLookup = !validNumber || (!canTry && !loading) || notFound;

    let body;
    if (showLookup) {
        body = (
            <Lookup
                initialNumber={validNumber ? number : ''}
                onFound={onFound}
                notice={notFound ? "We couldn't open this pre-order. Enter the phone number you used to check it." : ''}
            />
        );
    } else if (loading || isPending) {
        body = <div className={`${card} p-6 animate-pulse h-64`} aria-busy="true" aria-label="Loading your pre-order" />;
    } else if (isError) {
        body = (
            <div className="max-w-lg flex flex-col gap-3">
                <ErrorBox>We couldn&apos;t load your pre-order. Check your connection and try again.</ErrorBox>
                <button type="button" onClick={() => refetch()} className={`${secondaryBtn} self-start`}>Try again</button>
            </div>
        );
    } else {
        // with an overpayment, less is due on delivery
        const q = p.accepted ? { ...p.accepted, dueOnDelivery: p.payment?.dueOnDelivery ?? p.accepted.dueOnDelivery } : p.quote;
        body = (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                <div className="lg:col-span-3 flex flex-col gap-6 min-w-0">
                    {flash && (
                        <div ref={flashRef} tabIndex={-1} role="status" className="flex items-start gap-3 rounded-lg border border-green-200 dark:border-green-900/60 bg-green-50 dark:bg-green-950/40 px-4 py-3 text-green-900 dark:text-green-200 outline-none">
                            <FiCheckCircle className="mt-0.5 shrink-0" aria-hidden="true" /> {flash}
                        </div>
                    )}
                    <section className={`${card} p-5 sm:p-6`} aria-labelledby="next-title">
                        <div className="flex flex-wrap items-center gap-3">
                            <StatusBadge status={p.status} paymentStatus={p.paymentStatus} />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Requested {formatDate(p.createdAt)}</span>
                        </div>
                        <h2 id="next-title" className="sr-only">Next step</h2>
                        <p className="mt-3 flex items-start gap-2 text-gray-900 dark:text-white font-medium">
                            <FiArrowRight className="mt-1 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" /> {nextStepText(p)}
                        </p>
                        {p.status === 'declined' && p.declineReason && <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Your reason: {p.declineReason}</p>}
                        {p.delay && ['accepted', 'confirmed', 'ordered'].includes(p.status) && (
                            <div className="mt-4 flex gap-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-900 dark:text-amber-200">
                                <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
                                <div className="text-sm">
                                    <p className="font-bold">Delayed. New estimated arrival: {formatDate(p.delay.arrivalFrom)} – {formatDate(p.delay.arrivalTo)}</p>
                                    {p.delay.note && <p className="mt-1">{p.delay.note}</p>}
                                    <p className="mt-1 text-xs">Updated {formatDate(p.delay.at)}. Sorry for the wait.</p>
                                </div>
                            </div>
                        )}
                        {p.refundDueBy && (
                            <p className="mt-4 rounded-lg bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-900 dark:text-blue-200">We&apos;ll refund your advance in full by {formatDate(p.refundDueBy)}, to the same account you paid from.</p>
                        )}
                    </section>

                    <PreOrderPayment p={p} request={request} onDone={onDone} />

                    {q && ['quoted', 'expired', 'declined', 'accepted', 'confirmed', 'ordered', 'arrived', 'out_for_delivery', 'delivered'].includes(p.status) && (
                        <section className={`${card} p-5 sm:p-6`} aria-labelledby="quote-title">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h2 id="quote-title" className="text-lg font-semibold text-gray-900 dark:text-white">{p.accepted ? 'Accepted quote' : 'Your quote'}</h2>
                                {p.accepted
                                    ? <span className="text-sm text-gray-600 dark:text-gray-400">Accepted {formatDateTime(p.accepted.acceptedAt)}</span>
                                    : p.status === 'quoted' && <span className="text-sm font-medium text-amber-800 dark:text-amber-300">Valid until {formatDateTime(p.quote.expiresAt)}</span>}
                            </div>
                            <div className="mt-3"><PriceTable q={q} /></div>
                            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                                <div><dt className="text-gray-600 dark:text-gray-400">Format</dt><dd className="text-gray-900 dark:text-white">{FORMAT_LABEL[q.format] || q.format}{q.edition ? ` · ${q.edition}` : ''}</dd></div>
                                <div><dt className="text-gray-600 dark:text-gray-400">Estimated arrival</dt><dd className="text-gray-900 dark:text-white">
                                    {p.delay ? <><s className="text-gray-600 dark:text-gray-400">{formatDate(q.arrivalFrom)} – {formatDate(q.arrivalTo)}</s><br />{formatDate(p.delay.arrivalFrom)} – {formatDate(p.delay.arrivalTo)} (new)</> : <>{formatDate(q.arrivalFrom)} – {formatDate(q.arrivalTo)}</>}
                                </dd></div>
                            </dl>
                            {p.quote?.note && !p.accepted && <p className="mt-4 flex gap-2 text-sm text-gray-700 dark:text-gray-300"><FiInfo className="mt-0.5 shrink-0" aria-hidden="true" />{p.quote.note}</p>}
                            {p.status === 'expired' && <p className="mt-4 text-sm font-medium text-gray-700 dark:text-gray-300">This quote expired on {formatDateTime(p.quote.expiresAt)} and can no longer be accepted.</p>}
                            {p.status === 'quoted' && <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700"><QuoteActions p={p} request={request} onDone={onDone} /></div>}
                        </section>
                    )}
                    {p.status !== 'quoted' && <CancelBox p={p} request={request} onDone={onDone} />}
                </div>

                <aside className="lg:col-span-2 flex flex-col gap-6">
                    <section className={`${card} p-5 sm:p-6`} aria-labelledby="track-title">
                        <h2 id="track-title" className="text-base font-semibold text-gray-900 dark:text-white mb-4">Progress</h2>
                        <PreOrderTimeline status={p.status} timeline={p.timeline} />
                    </section>
                    <section className={`${card} p-5 sm:p-6`} aria-labelledby="req-title">
                        <h2 id="req-title" className="text-base font-semibold text-gray-900 dark:text-white">Your request</h2>
                        <dl className="mt-3 flex flex-col gap-2 text-sm">
                            <div><dt className="text-gray-600 dark:text-gray-400">Book</dt><dd className="text-gray-900 dark:text-white break-words">{p.request.bookText}</dd></div>
                            {p.request.author && <div><dt className="text-gray-600 dark:text-gray-400">Author</dt><dd className="text-gray-900 dark:text-white">{p.request.author}</dd></div>}
                            <div><dt className="text-gray-600 dark:text-gray-400">Format · Quantity</dt><dd className="text-gray-900 dark:text-white">{FORMAT_LABEL[p.request.format]} · {p.request.quantity}</dd></div>
                            {p.request.note && <div><dt className="text-gray-600 dark:text-gray-400">Note</dt><dd className="text-gray-900 dark:text-white break-words">{p.request.note}</dd></div>}
                        </dl>
                    </section>
                    <section className={`${card} p-5 sm:p-6`} aria-labelledby="del-title">
                        <h2 id="del-title" className="text-base font-semibold text-gray-900 dark:text-white">Delivery details</h2>
                        <dl className="mt-3 flex flex-col gap-2 text-sm">
                            <div><dt className="text-gray-600 dark:text-gray-400">Name</dt><dd className="text-gray-900 dark:text-white">{p.customer.name}</dd></div>
                            <div><dt className="text-gray-600 dark:text-gray-400">Phone</dt><dd className="text-gray-900 dark:text-white">{p.customer.phone}</dd></div>
                            <div><dt className="text-gray-600 dark:text-gray-400">Area</dt><dd className="text-gray-900 dark:text-white">{AREA_LABEL[p.customer.area]}</dd></div>
                            <div><dt className="text-gray-600 dark:text-gray-400">Address</dt><dd className="text-gray-900 dark:text-white break-words">{p.customer.address || 'Not added yet'}</dd></div>
                        </dl>
                        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Need to change something? Call <a href="tel:+8801568175528" className="font-semibold text-blue-700 dark:text-blue-300 underline underline-offset-2">01568175528</a>.</p>
                    </section>
                </aside>
            </div>
        );
    }

    return (
        <div className="pt-header pb-12 bg-gray-50 dark:bg-gray-900 min-h-screen">
            <Helmet>
                <title>Pre-order status | Book Ocean BD</title>
                <meta name="robots" content="noindex" />
            </Helmet>
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="mt-2 mb-6 flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                            {validNumber && p ? <>Pre-order <span className="font-mono">{p.number}</span></> : 'Pre-order status'}
                        </h1>
                    </div>
                    <div className="flex gap-3 text-sm">
                        {user?.email && <Link to="/dashboard/myPreorders" className="inline-flex items-center min-h-[44px] font-semibold text-blue-700 dark:text-blue-300 hover:underline">My pre-orders</Link>}
                        <Link to="/pre-order" className="inline-flex items-center min-h-[44px] font-semibold text-blue-700 dark:text-blue-300 hover:underline">Request another book</Link>
                    </div>
                </div>
                {body}
            </div>
        </div>
    );
};

export default PreOrderStatus;
