import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { FiArrowLeft } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast } from '../../../utils/toast';
import { formatDateTime } from '../../../utils/preorder';
import {
    card, labelClass, hintClass, inputClass, primaryBtn, FieldError, ErrorBox, applyServerErrors,
} from '../../PreOrder/formParts';

const FIELD_LABEL = {
    arrivalMinWeeks: 'Usual arrival (min weeks)',
    arrivalMaxWeeks: 'Usual arrival (max weeks)',
    quoteValidDays: 'Quote valid for (days)',
    advanceEnabled: 'Advance payment',
    advancePercent: 'Advance (%)',
    bkashNumber: 'bKash number',
    bkashAccountType: 'bKash account type',
    nagadNumber: 'Nagad number',
    paymentTimeLimitHours: 'Payment time limit (hours)',
    paymentCheckingTime: 'Usual payment checking time',
    maxRequestsPerDay: 'Pre-order requests per customer per day',
    cashOutChargeUnder500: 'Cash-out charge: under ৳500',
    cashOutCharge500: 'Cash-out charge: ৳500–999',
    cashOutCharge1000: 'Cash-out charge: ৳1,000 and more',
};
const show = (v) => (v === true ? 'On' : v === false ? 'Off' : v === null || v === '' ? 'empty' : String(v));

const PreorderSettings = () => {
    const [axiosSecure] = useAxiosSecure();
    const [formError, setFormError] = useState('');
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['admin-preorder-settings'],
        queryFn: async () => (await axiosSecure.get('/admin/preorder-settings')).data,
    });
    const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting, isDirty } } = useForm();
    useEffect(() => {
        if (data?.settings) reset({ ...data.settings, arrivalMinWeeks: data.settings.arrivalMinWeeks ?? '', arrivalMaxWeeks: data.settings.arrivalMaxWeeks ?? '' });
    }, [data, reset]);

    const onSubmit = async (v) => {
        setFormError('');
        try {
            const res = await axiosSecure.put('/admin/preorder-settings', {
                ...v,
                arrivalMinWeeks: v.arrivalMinWeeks === '' ? null : Number(v.arrivalMinWeeks),
                arrivalMaxWeeks: v.arrivalMaxWeeks === '' ? null : Number(v.arrivalMaxWeeks),
                quoteValidDays: Number(v.quoteValidDays),
                advancePercent: Number(v.advancePercent),
                paymentTimeLimitHours: Number(v.paymentTimeLimitHours),
                maxRequestsPerDay: Number(v.maxRequestsPerDay),
                cashOutChargeUnder500: Number(v.cashOutChargeUnder500),
                cashOutCharge500: Number(v.cashOutCharge500),
                cashOutCharge1000: Number(v.cashOutCharge1000),
            });
            showSuccessToast(res.data.changed.length ? 'Settings saved' : 'Nothing changed');
            refetch();
        } catch (err) {
            setFormError(applyServerErrors(err, setError));
        }
    };

    const num = (name, label, hint, props = {}) => (
        <div>
            <label htmlFor={`s-${name}`} className={labelClass}>{label}</label>
            <input id={`s-${name}`} type="number" inputMode="numeric" step={1} aria-invalid={errors[name] ? 'true' : 'false'} className={inputClass(errors[name])} {...props} {...register(name)} />
            {errors[name] ? <FieldError id={`s-${name}-error`} message={errors[name].message} /> : hint && <p className={hintClass}>{hint}</p>}
        </div>
    );

    return (
        <div className="max-w-4xl pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Pre-order settings | Admin</title></Helmet>
            <Link to="/dashboard/preorders" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline"><FiArrowLeft aria-hidden="true" /> All pre-orders</Link>
            <h1 className="mt-2 mb-5 text-2xl font-bold text-gray-900 dark:text-white">Pre-order settings</h1>

            {isPending ? (
                <div className="h-96 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" aria-busy="true" aria-label="Loading" />
            ) : isError ? (
                <ErrorBox>Couldn&apos;t load the settings.</ErrorBox>
            ) : (
                <>
                    <form onSubmit={handleSubmit(onSubmit)} noValidate className={`${card} p-5 sm:p-6 flex flex-col gap-6`}>
                        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <legend className="text-base font-semibold text-gray-900 dark:text-white mb-3">Quotes</legend>
                            {num('arrivalMinWeeks', 'Usual arrival: from (weeks)', 'Shown on the pre-order page. Leave both empty to hide.', { min: 1, max: 52 })}
                            {num('arrivalMaxWeeks', 'Usual arrival: to (weeks)', '', { min: 1, max: 52 })}
                            {num('quoteValidDays', 'Quote valid for (days)', '', { min: 1, max: 30 })}
                            {num('maxRequestsPerDay', 'Pre-order requests per customer per day', 'Counted from midnight. A customer with a delivered order has no limit.', { min: 1, max: 50 })}
                        </fieldset>
                        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <legend className="text-base font-semibold text-gray-900 dark:text-white mb-3">Advance payment (bKash / Nagad)</legend>
                            <label className="sm:col-span-2 flex items-start gap-3 min-h-[44px] cursor-pointer">
                                <input type="checkbox" className="mt-0.5 w-5 h-5 accent-blue-600" {...register('advanceEnabled')} />
                                <span>
                                    <span className="block text-sm font-medium text-gray-900 dark:text-white">Ask for an advance after a quote is accepted</span>
                                    <span className="block text-sm text-gray-600 dark:text-gray-400">Off: pre-orders wait for you to confirm them by phone or message. The payment page comes in a later stage.</span>
                                </span>
                            </label>
                            {num('advancePercent', 'Usual advance (% of book price)', `${data.advancePercentMin}–${data.advancePercentMax}%. The starting value in each quote; you can change it per quote.`, { min: data.advancePercentMin, max: data.advancePercentMax })}
                            <div>
                                <label htmlFor="s-bkashNumber" className={labelClass}>bKash number</label>
                                <input id="s-bkashNumber" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" aria-invalid={errors.bkashNumber ? 'true' : 'false'} className={inputClass(errors.bkashNumber)} {...register('bkashNumber')} />
                                {errors.bkashNumber ? <FieldError id="s-bkashNumber-error" message={errors.bkashNumber.message} /> : <p className={hintClass}>Needed before the advance can be turned on.</p>}
                            </div>
                            <div>
                                <label htmlFor="s-bkashAccountType" className={labelClass}>bKash account type</label>
                                <select id="s-bkashAccountType" className="select select-bordered w-full text-base" {...register('bkashAccountType')}>
                                    <option value="personal">Personal (Send Money)</option>
                                    <option value="personal_retail">Personal Retail Account</option>
                                    <option value="merchant">Merchant</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="s-nagadNumber" className={labelClass}>Nagad number</label>
                                <input id="s-nagadNumber" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" aria-invalid={errors.nagadNumber ? 'true' : 'false'} className={inputClass(errors.nagadNumber)} {...register('nagadNumber')} />
                                <FieldError id="s-nagadNumber-error" message={errors.nagadNumber?.message} />
                            </div>
                            {num('paymentTimeLimitHours', 'Payment time limit (hours after accepting)', '', { min: 1, max: 168 })}
                            <div>
                                <label htmlFor="s-paymentCheckingTime" className={labelClass}>Usual payment checking time</label>
                                <input id="s-paymentCheckingTime" type="text" maxLength={80} aria-invalid={errors.paymentCheckingTime ? 'true' : 'false'} className={inputClass(errors.paymentCheckingTime)} {...register('paymentCheckingTime')} />
                                <FieldError id="s-paymentCheckingTime-error" message={errors.paymentCheckingTime?.message} />
                            </div>
                        </fieldset>
                        <fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                            <legend className="text-base font-semibold text-gray-900 dark:text-white mb-1">Cash-out charge (taka)</legend>
                            <p className="sm:col-span-3 -mt-2 text-sm text-gray-600 dark:text-gray-400">Added on top of the advance for bKash and Nagad, by the amount being paid. It covers your cash-out fee and is not taken off the order total. Use 0 for no charge.</p>
                            {num('cashOutChargeUnder500', 'Under ৳500', '', { min: 0, max: 200 })}
                            {num('cashOutCharge500', '৳500 to ৳999', '', { min: 0, max: 200 })}
                            {num('cashOutCharge1000', '৳1,000 and more', '', { min: 0, max: 200 })}
                        </fieldset>
                        {formError && <ErrorBox>{formError}</ErrorBox>}
                        <button type="submit" disabled={isSubmitting || !isDirty} className={`${primaryBtn} sm:self-start`}>{isSubmitting ? 'Saving...' : 'Save settings'}</button>
                    </form>

                    <section className={`${card} p-5 sm:p-6 mt-6`} aria-labelledby="hist-title">
                        <h2 id="hist-title" className="text-base font-semibold text-gray-900 dark:text-white mb-3">Change history</h2>
                        {data.history.length === 0 ? <p className="text-sm text-gray-600 dark:text-gray-400">No changes yet.</p> : (
                            <ol className="flex flex-col gap-4 text-sm">
                                {data.history.map((h) => (
                                    <li key={h._id}>
                                        <p className="text-xs text-gray-600 dark:text-gray-400">{formatDateTime(h.changedAt)} · {h.changedBy}</p>
                                        <ul className="mt-1">
                                            {h.changes.map((c) => <li key={c.field} className="text-gray-900 dark:text-white">{FIELD_LABEL[c.field] || c.field}: {show(c.from)} → <strong>{show(c.to)}</strong></li>)}
                                        </ul>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default PreorderSettings;
