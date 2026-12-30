import { useState } from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet-async';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { FiArrowLeft, FiExternalLink, FiLock } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { formatTaka } from '../../../utils/price';
import { NORMAL_DELIVERY_CHARGE } from '../../../utils/delivery';
import { PaymentFacts, PaymentActions, RefundForm } from './PaymentCheck';
import { PreorderMessages, AddToCatalogue } from './PreorderMessages';
import { showSuccessToast } from '../../../utils/toast';
import {
    statusLabel, PAYMENT_STATUS_LABEL, PAYMENT_METHOD_LABEL, FORMAT_LABEL, AREA_LABEL, formatDate, formatDateTime,
} from '../../../utils/preorder';
import { StatusBadge } from '../../PreOrder/PreOrderStatus';
import {
    card, labelClass, hintClass, inputClass, textareaClass, primaryBtn, secondaryBtn,
    Required, FieldError, ErrorBox, applyServerErrors,
} from '../../PreOrder/formParts';

const QUOTABLE = ['requested', 'quoted', 'expired', 'declined'];
const isoDay = (d) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const addDays = (days) => new Date(Date.now() + days * 864e5);

const Section = ({ title, children, id, right }) => (
    <section className={`${card} p-5 sm:p-6`} aria-labelledby={id}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 id={id} className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
            {right}
        </div>
        {children}
    </section>
);
Section.propTypes = { title: PropTypes.node, children: PropTypes.node, id: PropTypes.string, right: PropTypes.node };

const Field = ({ label, children }) => (
    <div>
        <dt className="text-gray-600 dark:text-gray-400">{label}</dt>
        <dd className="text-gray-900 dark:text-white break-words">{children}</dd>
    </div>
);
Field.propTypes = { label: PropTypes.node, children: PropTypes.node };

const QuoteSummary = ({ q }) => (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt className="text-gray-600 dark:text-gray-400">Book price</dt><dd className="text-right">{formatTaka(q.unitPrice)} × {q.quantity} = {formatTaka(q.subtotal)}</dd>
        <dt className="text-gray-600 dark:text-gray-400">Delivery</dt><dd className="text-right">{formatTaka(q.deliveryCharge)}</dd>
        <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{formatTaka(q.total)}</dd>
        <dt className="text-gray-600 dark:text-gray-400">Advance{q.advancePercent ? ` (${q.advancePercent}%)` : ''}</dt><dd className="text-right">{formatTaka(q.advance)}</dd>
        <dt className="text-gray-600 dark:text-gray-400">On delivery</dt><dd className="text-right">{formatTaka(q.dueOnDelivery)}</dd>
    </dl>
);
QuoteSummary.propTypes = { q: PropTypes.object.isRequired };

// ---------- quote form ----------
// the server allows only 20-50% (owner's rule)
const ADVANCE_MIN = 20;
const ADVANCE_MAX = 50;

const QuoteForm = ({ p, settings, onSaved }) => {
    const [axiosSecure] = useAxiosSecure();
    const [formError, setFormError] = useState('');
    const weeksMin = settings?.arrivalMinWeeks;
    const weeksMax = settings?.arrivalMaxWeeks;
    const prev = p.quote;
    const { register, handleSubmit, setError, control, formState: { errors, isSubmitting } } = useForm({
        shouldFocusError: true,
        defaultValues: {
            unitPrice: prev?.amounts.unitPrice ?? '',
            deliveryCharge: prev?.amounts.deliveryCharge ?? NORMAL_DELIVERY_CHARGE[p.customer.area] ?? '',
            format: prev?.format || (p.request.format === 'any' ? '' : p.request.format),
            edition: prev?.edition || '',
            arrivalFrom: weeksMin ? isoDay(addDays(weeksMin * 7)) : '',
            arrivalTo: weeksMax ? isoDay(addDays(weeksMax * 7)) : '',
            expiresAt: '',
            note: '',
            advancePercent: prev?.amounts.advancePercent || settings?.advancePercent || ADVANCE_MIN,
        },
    });
    const [unitPrice, deliveryCharge, advanceInput] = useWatch({ control, name: ['unitPrice', 'deliveryCharge', 'advancePercent'] });
    const qty = p.request.quantity;
    const price = Math.max(0, Math.floor(Number(unitPrice) || 0));
    const delivery = Math.max(0, Math.floor(Number(deliveryCharge) || 0));
    const advanceOn = !!settings?.advanceEnabled;
    const pctNum = Math.floor(Number(advanceInput) || 0);
    // preview only; the server checks 20-50% and works out the real amount
    const advancePct = advanceOn && pctNum >= ADVANCE_MIN && pctNum <= ADVANCE_MAX ? pctNum : 0;
    const preview = {
        subtotal: price * qty,
        total: price * qty + delivery,
        advance: Math.floor((price * qty * advancePct) / 100),
    };

    const onSubmit = async (data) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorders/${p._id}/quote`, {
                unitPrice: Number(data.unitPrice),
                deliveryCharge: Number(data.deliveryCharge),
                format: data.format,
                edition: data.edition,
                arrivalFrom: data.arrivalFrom,
                arrivalTo: data.arrivalTo,
                expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : undefined,
                note: data.note,
                ...(advanceOn ? { advancePercent: Number(data.advancePercent) } : {}),
            });
            showSuccessToast('Quote sent');
            onSaved();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    const money = (name, label, hint, rules) => (
        <div>
            <label htmlFor={`q-${name}`} className={labelClass}>{label}<Required /></label>
            <input id={`q-${name}`} type="number" inputMode="numeric" min={0} step={1} aria-invalid={errors[name] ? 'true' : 'false'} aria-describedby={errors[name] ? `q-${name}-error` : undefined} className={inputClass(errors[name])} {...register(name, rules)} />
            {errors[name] ? <FieldError id={`q-${name}-error`} message={errors[name].message} /> : hint && <p className={hintClass}>{hint}</p>}
        </div>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {money('unitPrice', 'Book price per copy (৳)', qty > 1 ? `The customer asked for ${qty} copies.` : '', { validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1) || 'Enter the price in whole taka.' })}
                {money('deliveryCharge', 'Delivery charge (৳)', `${AREA_LABEL[p.customer.area]}: usual charge ${formatTaka(NORMAL_DELIVERY_CHARGE[p.customer.area])}`, { validate: (v) => (v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0) || 'Enter 0 or more.' })}
                {advanceOn && (
                    <div>
                        <label htmlFor="q-advancePercent" className={labelClass}>Advance (% of book price)<Required /></label>
                        <input
                            id="q-advancePercent" type="number" inputMode="numeric" min={ADVANCE_MIN} max={ADVANCE_MAX} step={1}
                            aria-invalid={errors.advancePercent ? 'true' : 'false'} aria-describedby="q-advancePercent-hint"
                            className={inputClass(errors.advancePercent)}
                            {...register('advancePercent', { validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= ADVANCE_MIN && Number(v) <= ADVANCE_MAX) || `Enter ${ADVANCE_MIN} to ${ADVANCE_MAX}.` })}
                        />
                        {errors.advancePercent
                            ? <FieldError id="q-advancePercent-hint" message={errors.advancePercent.message} />
                            : <p id="q-advancePercent-hint" className={hintClass}>{ADVANCE_MIN}–{ADVANCE_MAX}%, paid by bKash or Nagad.</p>}
                    </div>
                )}
                <div>
                    <label htmlFor="q-format" className={labelClass}>Format<Required /></label>
                    <select id="q-format" aria-invalid={errors.format ? 'true' : 'false'} className={`select select-bordered w-full text-base ${errors.format ? 'select-error' : ''}`} {...register('format', { required: 'Choose the format.' })}>
                        <option value="">Choose...</option>
                        <option value="paperback">Paperback</option>
                        <option value="hardcover">Hardcover</option>
                        <option value="other">Other</option>
                    </select>
                    <FieldError id="q-format-error" message={errors.format?.message} />
                </div>
                <div>
                    <label htmlFor="q-edition" className={labelClass}>Edition</label>
                    <input id="q-edition" type="text" maxLength={120} placeholder="e.g. 10th anniversary, UK edition" className={inputClass(false)} {...register('edition')} />
                </div>
                <div>
                    <label htmlFor="q-from" className={labelClass}>Arrives from<Required /></label>
                    <input id="q-from" type="date" aria-invalid={errors.arrivalFrom ? 'true' : 'false'} className={inputClass(errors.arrivalFrom)} {...register('arrivalFrom', { required: 'Enter the earliest arrival date.' })} />
                    <FieldError id="q-from-error" message={errors.arrivalFrom?.message} />
                </div>
                <div>
                    <label htmlFor="q-to" className={labelClass}>Arrives by<Required /></label>
                    <input id="q-to" type="date" aria-invalid={errors.arrivalTo ? 'true' : 'false'} className={inputClass(errors.arrivalTo)} {...register('arrivalTo', { required: 'Enter the latest arrival date.' })} />
                    <FieldError id="q-to-error" message={errors.arrivalTo?.message} />
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="q-exp" className={labelClass}>Quote valid until</label>
                    <input id="q-exp" type="datetime-local" aria-invalid={errors.expiresAt ? 'true' : 'false'} aria-describedby="q-exp-hint" className={`${inputClass(errors.expiresAt)} sm:max-w-xs`} {...register('expiresAt')} />
                    {errors.expiresAt ? <FieldError id="q-exp-hint" message={errors.expiresAt.message} /> : <p id="q-exp-hint" className={hintClass}>Leave empty for the usual {settings?.quoteValidDays ?? 3} days.</p>}
                </div>
                <div className="sm:col-span-2">
                    <label htmlFor="q-note" className={labelClass}>Note for the customer</label>
                    <textarea id="q-note" rows={2} maxLength={500} className={textareaClass(false)} {...register('note')} />
                </div>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-900 p-4 text-sm">
                <p className="font-medium text-gray-900 dark:text-white">Customer will see</p>
                <dl className="mt-2 grid grid-cols-2 gap-y-1 tabular-nums">
                    <dt className="text-gray-600 dark:text-gray-400">Book price{qty > 1 ? ` (× ${qty})` : ''}</dt><dd className="text-right">{formatTaka(preview.subtotal)}</dd>
                    <dt className="text-gray-600 dark:text-gray-400">Delivery</dt><dd className="text-right">{formatTaka(delivery)}</dd>
                    <dt className="font-semibold">Total</dt><dd className="text-right font-semibold">{formatTaka(preview.total)}</dd>
                    {advancePct > 0 && <><dt className="text-gray-600 dark:text-gray-400">Advance ({advancePct}%)</dt><dd className="text-right">{formatTaka(preview.advance)}</dd></>}
                    <dt className="text-gray-600 dark:text-gray-400">On delivery</dt><dd className="text-right">{formatTaka(preview.total - preview.advance)}</dd>
                </dl>
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">The server works out the final amounts.</p>
            </div>

            {formError && <ErrorBox>{formError}</ErrorBox>}
            <button type="submit" disabled={isSubmitting} className={`${primaryBtn} sm:self-start`}>
                {isSubmitting ? 'Sending...' : p.quote ? 'Send new quote' : 'Send quote'}
            </button>
        </form>
    );
};
QuoteForm.propTypes = { p: PropTypes.object.isRequired, settings: PropTypes.object, onSaved: PropTypes.func.isRequired };

// ---------- status changes ----------
const ACTION_LABEL = {
    confirmed: 'Confirm pre-order',
    ordered: 'Ordered from supplier',
    arrived: 'Arrived in Bangladesh',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    not_available: 'Not available',
    cancelled: 'Cancel pre-order',
};
const NOTE_REQUIRED = ['not_available', 'cancelled'];
const StatusActions = ({ p, onSaved }) => {
    const [axiosSecure] = useAxiosSecure();
    const [target, setTarget] = useState('');
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { note: '' } });
    const options = p.allowedStatusChanges || [];
    if (!options.length) return null;
    const needsNote = NOTE_REQUIRED.includes(target);
    const onSubmit = async ({ note }) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorders/${p._id}/status`, { to: target, note });
            showSuccessToast(`Marked as ${statusLabel(target).toLowerCase()}`);
            setTarget(''); reset({ note: '' });
            onSaved();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    const danger = (s) => NOTE_REQUIRED.includes(s);
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Change status">
                {options.map((s) => (
                    <button
                        key={s}
                        type="button"
                        aria-pressed={target === s}
                        onClick={() => { setTarget(s); setFormError(''); }}
                        className={`${target === s ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-gray-800' : ''} ${danger(s) ? `${secondaryBtn} text-red-800 dark:text-red-300` : secondaryBtn}`}
                    >
                        {ACTION_LABEL[s] || statusLabel(s)}
                    </button>
                ))}
            </div>
            {p.status === 'accepted' && p.accepted?.advance === 0 && options.includes('confirmed') && !target && (
                <p className="text-sm text-gray-700 dark:text-gray-300">Payment tracking is off: collect the 20–50% advance by bKash or Nagad and check it yourself, then confirm.</p>
            )}
            {target && (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{statusLabel(p.status)} → <strong>{statusLabel(target)}</strong></p>
                    <div>
                        <label htmlFor="st-note" className={labelClass}>Note for the customer{needsNote ? <Required /> : ' (optional)'}</label>
                        <textarea id="st-note" rows={2} maxLength={500} aria-invalid={errors.note ? 'true' : 'false'} aria-describedby="st-note-hint" className={textareaClass(errors.note)}
                            {...register('note', { validate: (v) => !needsNote || (v || '').trim().length > 0 || 'Add a short note for the customer.' })} />
                        {errors.note ? <FieldError id="st-note-hint" message={errors.note.message} /> : <p id="st-note-hint" className={hintClass}>The customer sees this on their status page. Use private notes for anything internal.</p>}
                    </div>
                    {['cancelled', 'not_available'].includes(target) && ['paid', 'underpaid', 'overpaid', 'under_review'].includes(p.paymentStatus) && (
                        <p className="text-sm text-amber-900 dark:text-amber-200">The advance becomes &quot;Refund due&quot; with a 10-day deadline.</p>
                    )}
                    {formError && <ErrorBox>{formError}</ErrorBox>}
                    <div className="flex gap-3">
                        <button type="submit" disabled={isSubmitting} className={primaryBtn}>{isSubmitting ? 'Saving...' : 'Save status'}</button>
                        <button type="button" onClick={() => setTarget('')} className="min-h-[44px] px-3 text-sm font-semibold text-blue-700 dark:text-blue-300">Cancel</button>
                    </div>
                </form>
            )}
        </div>
    );
};
StatusActions.propTypes = { p: PropTypes.object.isRequired, onSaved: PropTypes.func.isRequired };

// ---------- delay ----------
const DelayForm = ({ p, onSaved }) => {
    const [axiosSecure] = useAxiosSecure();
    const [open, setOpen] = useState(false);
    const [formError, setFormError] = useState('');
    const latest = p.delay || p.accepted;
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { arrivalFrom: latest?.arrivalFrom ? isoDay(latest.arrivalFrom) : '', arrivalTo: latest?.arrivalTo ? isoDay(latest.arrivalTo) : '', note: '' },
    });
    if (!['accepted', 'confirmed', 'ordered'].includes(p.status)) return null;
    const onSubmit = async (data) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorders/${p._id}/delay`, data);
            showSuccessToast('Delay saved; the customer can see the new dates');
            setOpen(false);
            onSaved();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    return (
        <div>
            {p.delay && (
                <p className="mb-3 text-sm text-amber-900 dark:text-amber-200">Delayed: now {formatDate(p.delay.arrivalFrom)} – {formatDate(p.delay.arrivalTo)} ({p.delay.note})</p>
            )}
            {!open ? (
                <button type="button" onClick={() => setOpen(true)} className={secondaryBtn}>{p.delay ? 'Update delay' : 'Report a delay'}</button>
            ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="dl-from" className={labelClass}>New earliest date<Required /></label>
                            <input id="dl-from" type="date" aria-invalid={errors.arrivalFrom ? 'true' : 'false'} className={inputClass(errors.arrivalFrom)} {...register('arrivalFrom', { required: 'Enter the new earliest date.' })} />
                            <FieldError id="dl-from-error" message={errors.arrivalFrom?.message} />
                        </div>
                        <div>
                            <label htmlFor="dl-to" className={labelClass}>New latest date<Required /></label>
                            <input id="dl-to" type="date" aria-invalid={errors.arrivalTo ? 'true' : 'false'} className={inputClass(errors.arrivalTo)} {...register('arrivalTo', { required: 'Enter the new latest date.' })} />
                            <FieldError id="dl-to-error" message={errors.arrivalTo?.message} />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="dl-note" className={labelClass}>Reason, for the customer<Required /></label>
                        <textarea id="dl-note" rows={2} maxLength={500} aria-invalid={errors.note ? 'true' : 'false'} className={textareaClass(errors.note)} {...register('note', { validate: (v) => (v || '').trim().length > 0 || "Tell the customer why it's delayed." })} />
                        <FieldError id="dl-note-error" message={errors.note?.message} />
                    </div>
                    {formError && <ErrorBox>{formError}</ErrorBox>}
                    <div className="flex gap-3">
                        <button type="submit" disabled={isSubmitting} className={primaryBtn}>{isSubmitting ? 'Saving...' : 'Save delay'}</button>
                        <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-3 text-sm font-semibold text-blue-700 dark:text-blue-300">Cancel</button>
                    </div>
                </form>
            )}
        </div>
    );
};
DelayForm.propTypes = { p: PropTypes.object.isRequired, onSaved: PropTypes.func.isRequired };

// ---------- private notes ----------
const Notes = ({ p, onSaved }) => {
    const [axiosSecure] = useAxiosSecure();
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { text: '' } });
    const onSubmit = async ({ text }) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorders/${p._id}/notes`, { text });
            reset({ text: '' });
            onSaved();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    return (
        <>
            {p.adminNotes?.length > 0 ? (
                <ul className="flex flex-col gap-3 mb-4">
                    {[...p.adminNotes].reverse().map((n, i) => (
                        <li key={i} className="text-sm">
                            <p className="whitespace-pre-wrap text-gray-900 dark:text-white">{n.text}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">{n.by} · {formatDateTime(n.at)}</p>
                        </li>
                    ))}
                </ul>
            ) : <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">No notes yet.</p>}
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-2">
                <label htmlFor="note-text" className="sr-only">New private note</label>
                <textarea id="note-text" rows={2} maxLength={1000} placeholder="Supplier, price check, call notes..." aria-invalid={errors.text ? 'true' : 'false'} className={textareaClass(errors.text)} {...register('text', { validate: (v) => (v || '').trim().length > 0 || 'Write a note first.' })} />
                <FieldError id="note-text-error" message={errors.text?.message} />
                {formError && <ErrorBox>{formError}</ErrorBox>}
                <button type="submit" disabled={isSubmitting} className={`${secondaryBtn} self-start`}>{isSubmitting ? 'Saving...' : 'Add note'}</button>
            </form>
        </>
    );
};
Notes.propTypes = { p: PropTypes.object.isRequired, onSaved: PropTypes.func.isRequired };

// ---------- page ----------
const AdminPreorderDetail = () => {
    const params = useParams();
    const [search] = useSearchParams();
    const id = params.id || search.get('id') || '';
    const [axiosSecure] = useAxiosSecure();
    const queryClient = useQueryClient();
    const { data: p, isPending, isError, error, refetch } = useQuery({
        queryKey: ['admin-preorder', id],
        retry: false,
        queryFn: async () => (await axiosSecure.get(`/admin/preorders/${id}`)).data,
    });
    const { data: settingsData } = useQuery({
        queryKey: ['admin-preorder-settings'],
        queryFn: async () => (await axiosSecure.get('/admin/preorder-settings')).data,
    });
    const onSaved = () => {
        refetch();
        queryClient.invalidateQueries({ queryKey: ['admin-preorders'] });
    };

    const back = (
        <Link to="/dashboard/preorders" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">
            <FiArrowLeft aria-hidden="true" /> All pre-orders
        </Link>
    );
    if (isPending) return <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">{back}<div className="mt-4 h-64 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" aria-busy="true" aria-label="Loading" /></div>;
    if (isError) {
        return (
            <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">{back}
                <div className="mt-4"><ErrorBox>{error?.response?.status === 404 ? 'This pre-order was not found.' : "Couldn't load this pre-order."}</ErrorBox></div>
            </div>
        );
    }

    const canQuote = QUOTABLE.includes(p.status);
    return (
        <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>{p.number} | Pre-orders</title></Helmet>
            {back}
            <div className="mt-2 mb-5 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold font-mono text-gray-900 dark:text-white">{p.number}</h1>
                <StatusBadge status={p.status} />
                <span className="text-sm text-gray-600 dark:text-gray-400">Payment: {PAYMENT_STATUS_LABEL[p.paymentStatus]}</span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
                <div className="xl:col-span-3 flex flex-col gap-6 min-w-0">
                    {p.accepted && (
                        <Section title="Accepted by customer" id="acc-title" right={<span className="text-xs text-gray-600 dark:text-gray-400">{formatDateTime(p.accepted.acceptedAt)} · rules {p.accepted.rulesVersion}</span>}>
                            <QuoteSummary q={p.accepted} />
                            <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
                                {FORMAT_LABEL[p.accepted.format]}{p.accepted.edition ? ` · ${p.accepted.edition}` : ''} · arrives {formatDate(p.accepted.arrivalFrom)} – {formatDate(p.accepted.arrivalTo)}
                            </p>
                            {p.accepted.advance === 0 && p.status === 'accepted' && (
                                <p className="mt-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-900 dark:text-blue-200">Payment tracking is off. Collect the 20–50% advance by bKash or Nagad, check it yourself, then confirm this pre-order.</p>
                            )}
                        </Section>
                    )}
                    {canQuote && (
                        <Section title={p.quote ? `Send a new quote (current: v${p.quote.version})` : 'Send a quote'} id="quote-title">
                            {p.quote && p.status === 'quoted' && (
                                <div className="mb-5 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white mb-2">Current quote · valid until {formatDateTime(p.quote.expiresAt)}</p>
                                    <QuoteSummary q={p.quote.amounts} />
                                </div>
                            )}
                            <QuoteForm key={p.quote?.version || 0} p={p} settings={settingsData?.settings} onSaved={onSaved} />
                        </Section>
                    )}
                    {!canQuote && !p.accepted && p.quote && (
                        <Section title="Last quote" id="last-title"><QuoteSummary q={p.quote.amounts} /></Section>
                    )}
                    {p.allowedStatusChanges?.length > 0 && (
                        <Section title="Status" id="act-title"><StatusActions p={p} onSaved={onSaved} /></Section>
                    )}
                    {['accepted', 'confirmed', 'ordered'].includes(p.status) && (
                        <Section title="Arrival" id="delay-title"><DelayForm key={p.delay?.at || 'none'} p={p} onSaved={onSaved} /></Section>
                    )}
                    {p.paymentStatus === 'refund_due' && (
                        <Section title="Refund due" id="refund-title">
                            {p.refund?.dueBy && (
                                <p role="note" className={`mb-4 rounded-lg border p-3 text-sm ${new Date(p.refund.dueBy) < new Date() ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200' : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'}`}>
                                    <strong>Refund due by {formatDate(p.refund.dueBy)}{new Date(p.refund.dueBy) < new Date() ? ' (overdue)' : ''}.</strong>
                                </p>
                            )}
                            <RefundForm p={p} onDone={onSaved} />
                        </Section>
                    )}
                    {p.paymentStatus === 'refunded' && p.refund && (
                        <Section title="Refunded" id="refunded-title">
                            <p className="text-sm text-gray-700 dark:text-gray-300">
                                {formatTaka(p.refund.amount)} by {PAYMENT_METHOD_LABEL[p.refund.method]}{p.refund.trxId ? ` · TrxID ${p.refund.trxId}` : ''} · sent {formatDate(p.refund.refundedAt)} · recorded by {p.refund.recordedBy}
                            </p>
                        </Section>
                    )}
                    {(p.payments?.length > 0 || p.accepted?.advance > 0) && (
                        <Section title="Advance payments" id="pay-title" right={p.accepted?.advance > 0 && <span className="text-xs text-gray-600 dark:text-gray-400">Advance {formatTaka(p.accepted.advance)} · received {formatTaka(p.payment?.received || 0)}</span>}>
                            {p.payments?.length ? (
                                <ul className="flex flex-col gap-5">
                                    {p.payments.map((pay) => (
                                        <li key={pay._id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                            <PaymentFacts pay={pay} />
                                            {pay.status === 'pending' && <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700"><PaymentActions pay={pay} onDone={onSaved} /></div>}
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className="text-sm text-gray-600 dark:text-gray-400">No payment sent yet{p.accepted?.paymentDueBy ? ` · due by ${formatDateTime(p.accepted.paymentDueBy)}` : ''}.</p>}
                        </Section>
                    )}
                    {p.quotes?.length > 0 && (
                        <Section title="Earlier quotes" id="prev-title">
                            <ul className="flex flex-col gap-4">
                                {[...p.quotes].reverse().map((q) => (
                                    <li key={q.version} className="text-sm">
                                        <p className="font-medium text-gray-900 dark:text-white mb-1">v{q.version} · sent {formatDateTime(q.sentAt)} by {q.sentBy}</p>
                                        <QuoteSummary q={q.amounts} />
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    )}
                </div>

                <div className="xl:col-span-2 flex flex-col gap-6">
                    <Section title="Request" id="req-title">
                        <dl className="flex flex-col gap-2 text-sm">
                            <Field label="Book">{p.request.bookText}</Field>
                            {p.request.amazonUrl && (
                                <Field label="Amazon link">
                                    <a href={p.request.amazonUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 underline break-all">Open on Amazon <FiExternalLink aria-hidden="true" /></a>
                                </Field>
                            )}
                            {p.request.author && <Field label="Author">{p.request.author}</Field>}
                            <Field label="Format · Quantity">{FORMAT_LABEL[p.request.format]} · {p.request.quantity}</Field>
                            {p.request.note && <Field label="Note">{p.request.note}</Field>}
                            {p.request.bookRef && <Field label="From catalogue"><Link to={`/book/x/${p.request.bookRef.id}`} className="text-blue-700 dark:text-blue-300 underline">{p.request.bookRef.name}</Link></Field>}
                            <Field label="Requested">{formatDateTime(p.createdAt)}</Field>
                        </dl>
                    </Section>
                    <Section title="Customer" id="cust-title">
                        <dl className="flex flex-col gap-2 text-sm">
                            <Field label="Name">{p.customer.name}</Field>
                            <Field label="Phone"><a href={`tel:${p.customer.phone}`} className="text-blue-700 dark:text-blue-300 underline">{p.customer.phone}</a></Field>
                            <Field label="Area">{AREA_LABEL[p.customer.area]}</Field>
                            <Field label="Address">{p.customer.address || 'Not added yet'}</Field>
                            <Field label="Account">{p.customer.email || 'Guest'}</Field>
                        </dl>
                    </Section>
                    <Section title="Messages for the customer" id="msg-title">
                        <PreorderMessages key={`${p.status}-${p.paymentStatus}`} p={p} settings={settingsData?.settings} />
                    </Section>
                    <Section title="Catalogue" id="cat-title">
                        <AddToCatalogue p={p} onSaved={onSaved} />
                    </Section>
                    <Section title={<span className="inline-flex items-center gap-2"><FiLock aria-hidden="true" /> Private notes</span>} id="notes-title" right={<span className="text-xs text-gray-600 dark:text-gray-400">Customers never see these</span>}>
                        <Notes p={p} onSaved={onSaved} />
                    </Section>
                    <Section title="History" id="hist-title">
                        <ol className="flex flex-col gap-3 text-sm">
                            {[...p.history, ...(p.paymentEvents || []).map((e) => ({ ...e, kind: 'payment' }))].sort((a, b) => new Date(b.at) - new Date(a.at)).map((h, i) => (
                                <li key={i}>
                                    <p className="text-gray-900 dark:text-white">{h.kind === 'delay' ? <strong>Delay reported</strong> : h.kind === 'payment' ? <>Payment: {PAYMENT_STATUS_LABEL[h.from] || h.from} → <strong>{PAYMENT_STATUS_LABEL[h.to] || h.to}</strong></> : <>{h.from ? `${statusLabel(h.from)} → ` : ''}<strong>{statusLabel(h.to)}</strong></>}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400">{formatDateTime(h.at)} · {h.by}{h.note ? ` · ${h.note}` : ''}</p>
                                </li>
                            ))}
                        </ol>
                    </Section>
                </div>
            </div>
        </div>
    );
};

export default AdminPreorderDetail;
