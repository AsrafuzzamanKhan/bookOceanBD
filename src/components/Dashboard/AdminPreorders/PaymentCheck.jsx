// Admin: check one submitted advance payment (manual bKash / Nagad check).
// Used on "Payments to check" and on the pre-order detail page.
import { useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast } from '../../../utils/toast';
import { formatTaka } from '../../../utils/price';
import { formatDateTime, formatDate, PAYMENT_METHOD_LABEL, adminPreorderPath } from '../../../utils/preorder';
import { labelClass, hintClass, inputClass, textareaClass, primaryBtn, secondaryBtn, Required, FieldError, ErrorBox, applyServerErrors } from '../../PreOrder/formParts';

export const PAYMENT_RECORD_LABEL = {
    pending: 'To check',
    approved: 'Approved',
    mismatch: 'Amount differed',
    rejected: 'Rejected',
    correction: 'Correction asked',
};

// facts about one submission
export const PaymentFacts = ({ pay, showLink = false }) => (
    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm">
        <div><dt className="text-gray-600 dark:text-gray-400">Pre-order</dt><dd className="font-mono font-semibold text-gray-900 dark:text-white">{showLink ? <Link to={adminPreorderPath(pay.preorderId)} className="inline-flex items-center min-h-[44px] text-blue-700 dark:text-blue-300 hover:underline">{pay.number}</Link> : pay.number}</dd></div>
        {pay.customerName !== undefined && <div><dt className="text-gray-600 dark:text-gray-400">Customer</dt><dd className="text-gray-900 dark:text-white break-words">{pay.customerName}</dd></div>}
        <div><dt className="text-gray-600 dark:text-gray-400">Advance asked</dt><dd className="font-semibold tabular-nums text-gray-900 dark:text-white">{formatTaka(pay.expected)}</dd></div>
        {pay.charge > 0 && <div><dt className="text-gray-600 dark:text-gray-400">Cash-out charge</dt><dd className="tabular-nums text-gray-900 dark:text-white">{formatTaka(pay.charge)}</dd></div>}
        <div><dt className="text-gray-600 dark:text-gray-400">Customer was asked to send</dt><dd className="font-semibold tabular-nums text-gray-900 dark:text-white">{formatTaka(pay.toSend ?? pay.expected + (pay.charge || 0))}</dd></div>
        {/* older payments, from when customers typed the amount themselves */}
        {pay.amountSent != null && pay.amountSent !== (pay.toSend ?? pay.expected + (pay.charge || 0)) && <div><dt className="text-gray-600 dark:text-gray-400">Customer says sent</dt><dd className="font-semibold tabular-nums text-amber-800 dark:text-amber-300">{formatTaka(pay.amountSent)}</dd></div>}
        {pay.orderTotal != null && <div><dt className="text-gray-600 dark:text-gray-400">Order total</dt><dd className="tabular-nums text-gray-900 dark:text-white">{formatTaka(pay.orderTotal)}</dd></div>}
        <div><dt className="text-gray-600 dark:text-gray-400">Method</dt><dd className="text-gray-900 dark:text-white">{PAYMENT_METHOD_LABEL[pay.method]}</dd></div>
        <div><dt className="text-gray-600 dark:text-gray-400">TrxID</dt><dd className="font-mono text-gray-900 dark:text-white break-all">{pay.trxId}</dd></div>
        <div><dt className="text-gray-600 dark:text-gray-400">Sender ends in</dt><dd className="font-mono text-gray-900 dark:text-white">{pay.senderLast4}</dd></div>
        <div className="col-span-2 sm:col-span-3"><dt className="text-gray-600 dark:text-gray-400">Sent</dt><dd className="text-gray-900 dark:text-white">{formatDateTime(pay.submittedAt)}{pay.late && <span className="ml-2 inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">After the time limit</span>}</dd></div>
        {pay.status !== 'pending' && (
            <div className="col-span-2 sm:col-span-3"><dt className="text-gray-600 dark:text-gray-400">Result</dt><dd className="text-gray-900 dark:text-white">
                {PAYMENT_RECORD_LABEL[pay.status]}{pay.amountReceived ? ` · received ${formatTaka(pay.amountReceived)}${pay.credited != null && pay.credited !== pay.amountReceived ? ` (${formatTaka(pay.credited)} toward the order)` : ''}` : ''}{pay.reason ? ` · ${pay.reason}` : ''}{pay.reviewedBy ? ` · ${pay.reviewedBy}, ${formatDateTime(pay.reviewedAt)}` : ''}
            </dd></div>
        )}
    </dl>
);
PaymentFacts.propTypes = { pay: PropTypes.object.isRequired, showLink: PropTypes.bool };

// the actions for a payment waiting for a check
export const PaymentActions = ({ pay, onDone }) => {
    const [axiosSecure] = useAxiosSecure();
    const [mode, setMode] = useState('check'); // check | reject | correction
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({
        // starts with what the customer says they sent; change it to what you find
        // empty on purpose: type what you actually found in the account
        defaultValues: { amountReceived: '', foundInAccount: false, note: '' },
        shouldFocusError: true,
    });
    const id = pay._id;
    const amount = Number(watch('amountReceived'));
    const validAmount = Number.isInteger(amount) && amount > 0;
    // the cash-out charge stays with the shop; the rest counts toward the order
    const charge = pay.charge || 0;
    const credited = validAmount ? Math.max(0, amount - charge) : 0;
    const short = validAmount && credited < pay.expected;
    // what is left for delivery after this payment (needs the order total,
    // saved with payments sent after this change)
    const left = pay.orderTotal != null ? pay.orderTotal - (pay.receivedBefore || 0) : null;
    const onDelivery = left != null && validAmount ? left - credited : null;

    const post = async (path, body, done) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorder-payments/${id}/${path}`, body);
            showSuccessToast(done);
            onDone();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    const approve = (d) => post('approve', { amountReceived: Number(d.amountReceived), foundInAccount: d.foundInAccount === true }, 'Payment received. Pre-order confirmed.');
    const askRest = (d) => post('mismatch', { amountReceived: Number(d.amountReceived), foundInAccount: d.foundInAccount === true }, 'Customer asked to send the rest.');
    const close = (d) => post(mode, { note: d.note }, mode === 'reject' ? 'Payment rejected.' : 'Correction asked.');

    if (mode !== 'check') {
        return (
            <form onSubmit={handleSubmit(close)} noValidate className="flex flex-col gap-4">
                <div>
                    <label htmlFor={`pc-${id}-note`} className={labelClass}>{mode === 'reject' ? 'Reason (the customer sees this)' : 'What should the customer correct? (they see this)'}<Required /></label>
                    <textarea id={`pc-${id}-note`} rows={2} maxLength={300} aria-invalid={errors.note ? 'true' : 'false'} className={textareaClass(errors.note)} {...register('note', { validate: (v) => !!v.trim() || (mode === 'reject' ? 'Give the reason for the customer.' : 'Tell the customer what to correct.') })} />
                    <FieldError id={`pc-${id}-note-error`} message={errors.note?.message} />
                    {mode === 'correction' && <p className={hintClass}>The TrxID is released so the customer can send it again.</p>}
                </div>
                {formError && <ErrorBox>{formError}</ErrorBox>}
                <div className="flex flex-col sm:flex-row gap-3">
                    <button type="submit" disabled={isSubmitting} className={secondaryBtn}>{isSubmitting ? 'Saving...' : mode === 'reject' ? 'Reject payment' : 'Ask to correct'}</button>
                    <button type="button" onClick={() => { setMode('check'); setFormError(''); }} className="min-h-[44px] px-4 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">Back</button>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit(approve)} noValidate className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor={`pc-${id}-amountReceived`} className={labelClass}>Amount received (৳)<Required /></label>
                    <input id={`pc-${id}-amountReceived`} type="number" inputMode="numeric" min={1} step={1} aria-invalid={errors.amountReceived ? 'true' : 'false'} aria-describedby={`pc-${id}-amount-hint`} className={inputClass(errors.amountReceived)} {...register('amountReceived', { validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1) || 'Enter the amount you received, in whole taka.' })} />
                    {errors.amountReceived
                        ? <FieldError id={`pc-${id}-amount-hint`} message={errors.amountReceived.message} />
                        : <p id={`pc-${id}-amount-hint`} className={hintClass}>Enter what you actually found in our {PAYMENT_METHOD_LABEL[pay.method]} account. Advance asked: {formatTaka(pay.expected)}{charge > 0 ? ` + ${formatTaka(charge)} cash-out charge = ${formatTaka(pay.expected + charge)}` : ''}.</p>}
                </div>
            </div>
            <div>
                <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
                    <input type="checkbox" className="mt-0.5 w-5 h-5 accent-blue-600 shrink-0" aria-invalid={errors.foundInAccount ? 'true' : 'false'} {...register('foundInAccount', { validate: (v) => v === true || "Tick this after you've found the payment in our account." })} />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">I found this payment in our {PAYMENT_METHOD_LABEL[pay.method]} account</span>
                </label>
                <FieldError id={`pc-${id}-found-error`} message={errors.foundInAccount?.message} />
            </div>
            {validAmount && (
                <div className={`rounded-lg p-3 text-sm ${short ? 'border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200' : 'bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100'}`}>
                    {left != null && (
                        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
                            <dt>Order total{pay.receivedBefore ? ' left' : ''}</dt><dd className="text-right">{formatTaka(left)}</dd>
                            {charge > 0 ? (
                                <>
                                    <dt>Received now, after the {formatTaka(charge)} cash-out charge</dt><dd className="text-right">− {formatTaka(credited)}</dd>
                                </>
                            ) : (
                                <><dt>Received now</dt><dd className="text-right">− {formatTaka(amount)}</dd></>
                            )}
                            <dt className="font-semibold">Customer pays on delivery</dt><dd className={`text-right font-semibold ${onDelivery < 0 ? 'text-red-700 dark:text-red-400' : ''}`}>{formatTaka(Math.max(0, onDelivery))}</dd>
                        </dl>
                    )}
                    {onDelivery != null && onDelivery < 0 && <p className="mt-2 font-medium text-red-700 dark:text-red-400">That&apos;s more than the order total. Check the amount.</p>}
                    {short && <p className={left != null ? 'mt-2' : ''}>This is less than the advance ({formatTaka(pay.expected)}{charge > 0 ? ` + ${formatTaka(charge)} charge` : ''}). You can still confirm, or ask the customer to send the rest first.</p>}
                </div>
            )}
            {formError && <ErrorBox>{formError}</ErrorBox>}
            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <button type="submit" disabled={isSubmitting} className={primaryBtn}>
                    {isSubmitting ? 'Saving...' : 'Confirm order'}
                </button>
                {short && (
                    <button type="button" disabled={isSubmitting} onClick={handleSubmit(askRest)} className={secondaryBtn}>Ask for the rest</button>
                )}
                <button type="button" onClick={() => { setMode('correction'); setFormError(''); }} className={secondaryBtn}>Ask to correct</button>
                <button type="button" onClick={() => { setMode('reject'); setFormError(''); }} className={`${secondaryBtn} border-red-300 text-red-800 dark:text-red-300 dark:border-red-800`}>Reject</button>
            </div>
        </form>
    );
};
PaymentActions.propTypes = { pay: PropTypes.object.isRequired, onDone: PropTypes.func.isRequired };

// record a refund that was sent by hand
export const RefundForm = ({ p, onDone }) => {
    const [axiosSecure] = useAxiosSecure();
    const [formError, setFormError] = useState('');
    const max = p.payment?.received || p.accepted?.advance || 0;
    const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { amount: max || '', method: 'bkash', trxId: '', refundedAt: new Date().toISOString().slice(0, 10) },
        shouldFocusError: true,
    });
    const method = watch('method');
    const save = async (d) => {
        setFormError('');
        try {
            await axiosSecure.post(`/admin/preorders/${p._id}/refund`, { amount: Number(d.amount), method: d.method, trxId: d.trxId, refundedAt: d.refundedAt });
            showSuccessToast('Refund recorded');
            onDone();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };
    return (
        <form onSubmit={handleSubmit(save)} noValidate className="flex flex-col gap-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">Send the money yourself from our account, then record it here. The website never sends money.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="rf-amount" className={labelClass}>Amount refunded (৳)<Required /></label>
                    <input id="rf-amount" type="number" inputMode="numeric" min={1} max={max} step={1} aria-invalid={errors.amount ? 'true' : 'false'} className={inputClass(errors.amount)} {...register('amount', { validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= max) || `Enter ৳1 to ${formatTaka(max)}.` })} />
                    <FieldError id="rf-amount-error" message={errors.amount?.message} />
                </div>
                <div>
                    <label htmlFor="rf-method" className={labelClass}>Refunded by<Required /></label>
                    <select id="rf-method" className="select select-bordered w-full text-base" {...register('method')}>
                        <option value="bkash">bKash</option>
                        <option value="nagad">Nagad</option>
                        <option value="cash">Cash</option>
                    </select>
                </div>
                {method !== 'cash' && (
                    <div>
                        <label htmlFor="rf-trxId" className={labelClass}>Refund TrxID<Required /></label>
                        <input id="rf-trxId" type="text" autoComplete="off" maxLength={20} aria-invalid={errors.trxId ? 'true' : 'false'} className={`${inputClass(errors.trxId)} font-mono uppercase`} {...register('trxId', { validate: (v) => method === 'cash' || /^[A-Za-z0-9]{6,20}$/.test((v || '').trim()) || 'Enter the refund TrxID: letters and numbers only.' })} />
                        <FieldError id="rf-trxId-error" message={errors.trxId?.message} />
                    </div>
                )}
                <div>
                    <label htmlFor="rf-refundedAt" className={labelClass}>Date sent<Required /></label>
                    <input id="rf-refundedAt" type="date" aria-invalid={errors.refundedAt ? 'true' : 'false'} className={inputClass(errors.refundedAt)} {...register('refundedAt', { required: 'Enter the date you sent the refund.' })} />
                    <FieldError id="rf-refundedAt-error" message={errors.refundedAt?.message} />
                </div>
            </div>
            {p.refund?.dueBy && <p className={hintClass}>Due by {formatDate(p.refund.dueBy)}.</p>}
            {formError && <ErrorBox>{formError}</ErrorBox>}
            <button type="submit" disabled={isSubmitting} className={`${primaryBtn} sm:self-start`}>{isSubmitting ? 'Saving...' : 'Record refund'}</button>
        </form>
    );
};
RefundForm.propTypes = { p: PropTypes.object.isRequired, onDone: PropTypes.func.isRequired };
