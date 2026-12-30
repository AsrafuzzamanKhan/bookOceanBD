// Advance payment box on the pre-order status page (bKash / Nagad
// "Send Money", checked by hand). Kept on its own so a payment gateway can
// replace it later. Never asks for a PIN, OTP or card number.
import { useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { FiCheck, FiCopy, FiClock, FiLock, FiAlertTriangle } from 'react-icons/fi';
import { formatTaka } from '../../utils/price';
import { formatDate, formatDateTime, PAYMENT_STATUS_LABEL, PAYMENT_METHOD_LABEL } from '../../utils/preorder';
import { card, labelClass, hintClass, inputClass, primaryBtn, secondaryBtn, Required, FieldError, ErrorBox, applyServerErrors } from './formParts';

const CopyButton = ({ text, label }) => {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard blocked: the number is still shown */ }
    };
    return (
        <button type="button" onClick={copy} className={`${secondaryBtn} !min-h-[44px] !px-3`} aria-label={copied ? `${label} copied` : `Copy ${label}`}>
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            <span aria-hidden="true">{copied ? 'Copied' : 'Copy'}</span>
        </button>
    );
};
CopyButton.propTypes = { text: PropTypes.string.isRequired, label: PropTypes.string.isRequired };

const PayForm = ({ p, request, onDone }) => {
    const pay = p.payment;
    const [formError, setFormError] = useState('');
    const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { method: pay.methods[0]?.method || '', trxId: '', senderLast4: '' },
        shouldFocusError: true,
    });
    const method = pay.methods.find((m) => m.method === watch('method')) || pay.methods[0];

    const submit = async (data) => {
        setFormError('');
        try {
            await request('post', `/preorders/${p.number}/payments`, {
                method: data.method,
                trxId: data.trxId.trim().toUpperCase(),
                senderLast4: data.senderLast4.trim(),
            });
            onDone('paid');
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
            if (err?.response?.status === 409 && !err?.response?.data?.errors) onDone();
        }
    };

    return (
        <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-5">
            <fieldset>
                <legend className={labelClass}>Pay with<Required /></legend>
                <div className="grid grid-cols-2 gap-3">
                    {pay.methods.map((m) => (
                        <label key={m.method} className={`flex items-center gap-3 min-h-[48px] px-4 rounded-lg border cursor-pointer ${watch('method') === m.method ? 'border-brand ring-1 ring-brand bg-brand-soft dark:bg-blue-900/30 dark:border-blue-400 dark:ring-blue-400' : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700/50'}`}>
                            <input type="radio" value={m.method} className="w-5 h-5 accent-blue-600 dark:accent-blue-400" {...register('method', { required: 'Choose bKash or Nagad.' })} />
                            <span className="font-medium text-gray-900 dark:text-white">{m.label}</span>
                        </label>
                    ))}
                </div>
                <FieldError id="pay-method-error" message={errors.method?.message} />
            </fieldset>

            {method && (
                <div className="rounded-lg bg-gray-50 dark:bg-gray-900 p-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300">{method.label} number (personal, {method.action})</p>
                    <div className="mt-1 flex items-center justify-between gap-3">
                        <span className="font-mono text-xl font-bold tracking-wide text-gray-900 dark:text-white">{method.number}</span>
                        <CopyButton text={method.number} label={`${method.label} number`} />
                    </div>
                    <ol className="mt-4 list-decimal pl-5 space-y-1.5 text-sm text-gray-800 dark:text-gray-200">
                        <li>Open your {method.label} app and choose <strong>{method.action}</strong>.</li>
                        <li>Enter the number above and the exact amount: <strong>{formatTaka(pay.toSend ?? pay.due)}</strong>{pay.charge > 0 && <> (advance {formatTaka(pay.due)} + {formatTaka(pay.charge)} cash-out charge)</>}.</li>
                        <li>Write your pre-order number <strong className="font-mono">{p.number}</strong> as the reference.</li>
                        <li>After paying, enter the <strong>TrxID</strong> from the confirmation message, and the last 4 digits of your number below.</li>
                    </ol>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                    <label htmlFor="pay-trx" className={labelClass}>TrxID<Required /></label>
                    <input
                        id="pay-trx" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20}
                        placeholder="e.g. 9BC4D5E6F7"
                        aria-invalid={errors.trxId ? 'true' : 'false'} aria-describedby={errors.trxId ? 'pay-trx-error' : 'pay-trx-hint'}
                        className={`${inputClass(errors.trxId)} font-mono uppercase placeholder:normal-case`}
                        {...register('trxId', { validate: (v) => /^[A-Za-z0-9]{6,20}$/.test((v || '').trim()) || 'Enter the TrxID from your payment message: letters and numbers only.' })}
                    />
                    {errors.trxId ? <FieldError id="pay-trx-error" message={errors.trxId.message} /> : <p id="pay-trx-hint" className={hintClass}>From the {method?.label || 'payment'} confirmation message.</p>}
                </div>
                <div>
                    <label htmlFor="pay-last4" className={labelClass}>Last 4 digits of the number you paid from<Required /></label>
                    <input
                        id="pay-last4" type="text" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="e.g. 4821"
                        aria-invalid={errors.senderLast4 ? 'true' : 'false'} aria-describedby={errors.senderLast4 ? 'pay-last4-error' : undefined}
                        className={`${inputClass(errors.senderLast4)} font-mono`}
                        {...register('senderLast4', { validate: (v) => /^\d{4}$/.test((v || '').trim()) || 'Enter the last 4 digits of the number you paid from.' })}
                    />
                    <FieldError id="pay-last4-error" message={errors.senderLast4?.message} />
                </div>
                {/* the amount is fixed: worked out on the server, not typed by the customer */}
                <div>
                    <p id="pay-amount-label" className={labelClass}>Amount to send</p>
                    <p aria-labelledby="pay-amount-label" className="min-h-[48px] flex items-center px-4 rounded-lg bg-gray-100 dark:bg-gray-900 font-bold text-lg tabular-nums text-gray-900 dark:text-white">{formatTaka(pay.toSend ?? pay.due)}</p>
                    <p className={hintClass}>{pay.charge > 0 ? `Advance ${formatTaka(pay.due)} + ${formatTaka(pay.charge)} cash-out charge.` : 'The advance.'} Please send exactly this amount.</p>
                </div>
            </div>

            <p className="flex items-start gap-2 text-sm font-medium text-gray-900 dark:text-white">
                <FiLock className="mt-0.5 shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
                We will never ask for your bKash or Nagad PIN or OTP.
            </p>
            {formError && <ErrorBox>{formError}</ErrorBox>}
            <button type="submit" disabled={isSubmitting} className={`${primaryBtn} sm:self-start`}>
                {isSubmitting ? 'Sending...' : `I've sent ${formatTaka(pay.toSend ?? pay.due)}`}
            </button>
        </form>
    );
};
PayForm.propTypes = { p: PropTypes.object.isRequired, request: PropTypes.func.isRequired, onDone: PropTypes.func.isRequired };

const PreOrderPayment = ({ p, request, onDone }) => {
    const pay = p.payment;
    if (p.refund) {
        return (
            <section className={`${card} p-5 sm:p-6`} aria-labelledby="pay-title">
                <h2 id="pay-title" className="text-lg font-semibold text-gray-900 dark:text-white">Refund</h2>
                <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                    We refunded {formatTaka(p.refund.amount)} by {PAYMENT_METHOD_LABEL[p.refund.method] || p.refund.method} on {formatDate(p.refund.refundedAt)}.
                </p>
            </section>
        );
    }
    if (!pay) return null;
    const noteTone = p.paymentStatus === 'rejected' || p.paymentStatus === 'underpaid';

    return (
        <section className={`${card} p-5 sm:p-6`} aria-labelledby="pay-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="pay-title" className="text-lg font-semibold text-gray-900 dark:text-white">{pay.canPay ? 'Pay the advance' : 'Advance payment'}</h2>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{PAYMENT_STATUS_LABEL[p.paymentStatus] || p.paymentStatus}</span>
            </div>

            <dl className="mt-3 text-sm divide-y divide-gray-100 dark:divide-gray-700">
                {pay.received > 0 && <div className="flex justify-between gap-4 py-1.5 text-gray-700 dark:text-gray-300"><dt>Received</dt><dd className="tabular-nums">{formatTaka(pay.received)}</dd></div>}
                {pay.canPay && pay.charge > 0 && (
                    <>
                        <div className="flex justify-between gap-4 py-1.5 text-gray-700 dark:text-gray-300"><dt>{pay.received > 0 ? 'Rest of the advance' : 'Advance'}</dt><dd className="tabular-nums">{formatTaka(pay.due)}</dd></div>
                        <div className="flex justify-between gap-4 py-1.5 text-gray-700 dark:text-gray-300"><dt>bKash/Nagad cash-out charge</dt><dd className="tabular-nums">{formatTaka(pay.charge)}</dd></div>
                    </>
                )}
                {pay.canPay && <div className="flex justify-between gap-4 py-1.5 font-bold text-base text-gray-900 dark:text-white"><dt>{pay.charge > 0 ? 'Send now' : pay.received > 0 ? 'Still to pay now' : 'Advance to pay now'}</dt><dd className="tabular-nums">{formatTaka(pay.toSend ?? pay.due)}</dd></div>}
                <div className="flex justify-between gap-4 py-1.5 text-gray-700 dark:text-gray-300"><dt>Pay on delivery</dt><dd className="tabular-nums">{formatTaka(pay.dueOnDelivery)}</dd></div>
            </dl>

            {pay.note && (
                <div className={`mt-4 flex gap-3 rounded-lg p-4 text-sm ${noteTone ? 'border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200' : 'bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'}`}>
                    <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
                    <p>{pay.note}</p>
                </div>
            )}

            {p.paymentStatus === 'under_review' && (
                <p className="mt-4 flex items-start gap-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 p-4 text-sm text-blue-900 dark:text-blue-200">
                    <FiClock className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>Thank you, we have your payment details. We usually check payments: {pay.checkingTime}.</span>
                </p>
            )}

            {pay.canPay && (
                <>
                    {pay.dueBy && (
                        <p className={`mt-4 text-sm ${pay.late ? 'font-medium text-amber-800 dark:text-amber-300' : 'text-gray-700 dark:text-gray-300'}`}>
                            {pay.late
                                ? `The payment time ended on ${formatDateTime(pay.dueBy)}. You can still pay, and we will check it.`
                                : `Please pay by ${formatDateTime(pay.dueBy)}.`}
                        </p>
                    )}
                    <div className="mt-5 pt-5 border-t border-gray-200 dark:border-gray-700">
                        {pay.methods.length
                            ? <PayForm p={p} request={request} onDone={onDone} />
                            : <ErrorBox>Online payment details aren&apos;t available right now. Please call 01568175528.</ErrorBox>}
                    </div>
                </>
            )}
        </section>
    );
};
PreOrderPayment.propTypes = { p: PropTypes.object.isRequired, request: PropTypes.func.isRequired, onDone: PropTypes.func.isRequired };

export default PreOrderPayment;
