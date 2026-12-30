// "Tell me when it's back": out-of-stock books. Saves the customer's
// contact details once per book; an admin contacts them when stock returns.
import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useForm } from 'react-hook-form';
import { FiBell, FiCheckCircle } from 'react-icons/fi';
import useAuth from '../../hooks/useAuth';
import useAxiosSecure from '../../hooks/useAxiosSecure';
import { normalizeBdPhone, BD_MOBILE } from '../../utils/phone';
import { labelClass, hintClass, inputClass, primaryBtn, Required, FieldError, ErrorBox, applyServerErrors } from '../PreOrder/formParts';

const NotifyMe = ({ bookId, bookName }) => {
    const { user, loading } = useAuth();
    const [axiosSecure] = useAxiosSecure();
    const [open, setOpen] = useState(false);
    const [done, setDone] = useState(null); // 'saved' | 'already'
    const [formError, setFormError] = useState('');
    const doneRef = useRef(null);
    const nameRef = useRef(null);

    const { register, handleSubmit, setError, getValues, setValue, formState: { errors, isSubmitting } } = useForm({
        shouldFocusError: true,
        reValidateMode: 'onChange',
        defaultValues: { name: '', phone: '', email: '', website: '' },
    });

    // saved details for logged-in customers (only fills empty fields)
    useEffect(() => {
        if (!open || loading || !user?.email) return;
        let cancelled = false;
        if (!getValues('email')) setValue('email', user.email);
        axiosSecure.get('/users/profile').then(({ data }) => {
            if (cancelled || !data) return;
            if (!getValues('name') && (data.name || user.displayName)) setValue('name', data.name || user.displayName);
            if (!getValues('phone') && data.phone) setValue('phone', normalizeBdPhone(data.phone));
        }).catch(() => { /* the form still works without saved details */ });
        return () => { cancelled = true; };
    }, [open, loading, user?.email, user?.displayName, axiosSecure, getValues, setValue]);

    useEffect(() => {
        if (!done || !doneRef.current) return;
        doneRef.current.scrollIntoView({ block: 'nearest' });
        doneRef.current.focus({ preventScroll: true });
    }, [done]);
    useEffect(() => { if (open && !done) nameRef.current?.focus(); }, [open, done]);

    const onSubmit = async (data) => {
        setFormError('');
        try {
            const { data: res } = await axiosSecure.post(`/books/${bookId}/notify-me`, {
                name: data.name, phone: normalizeBdPhone(data.phone), email: data.email.trim(), website: data.website,
            });
            setDone(res.already ? 'already' : 'saved');
        } catch (err) {
            if (err?.response?.data?.code === 'in_stock') {
                setFormError('Good news: this book is in stock now. Please reload the page to order it.');
                return;
            }
            setFormError(applyServerErrors(err, setError));
        }
    };

    if (done) {
        return (
            <div ref={doneRef} tabIndex={-1} role="status" className="mt-3 flex gap-3 rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/30 p-4 outline-none">
                <FiCheckCircle className="mt-0.5 shrink-0 text-lg text-green-700 dark:text-green-400" aria-hidden="true" />
                <p className="text-sm text-gray-900 dark:text-gray-100">
                    {done === 'already'
                        ? <>You&apos;re already on the list for this book. We&apos;ll contact you when it&apos;s back.</>
                        : <>Thanks! We&apos;ll contact you when <strong>{bookName}</strong> is back in stock.</>}
                </p>
            </div>
        );
    }

    const { ref: nameRegRef, ...nameReg } = register('name', {
        required: 'Enter your name.',
        validate: (v) => v.trim().length >= 2 || 'Enter your name.',
        maxLength: { value: 60, message: 'Use 60 characters or fewer.' },
    });

    return (
        <div className="mt-3">
            {!open ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-expanded="false"
                    aria-controls="notify-form"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm font-semibold text-gray-900 dark:text-white hover:border-gray-500"
                >
                    <FiBell aria-hidden="true" /> Tell me when it&apos;s back
                </button>
            ) : (
                <form id="notify-form" onSubmit={handleSubmit(onSubmit)} noValidate aria-labelledby="notify-title" className="relative rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 flex flex-col gap-4">
                    <div>
                        <h2 id="notify-title" className="text-base font-semibold text-gray-900 dark:text-white">Tell me when it&apos;s back</h2>
                        <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">We&apos;ll contact you once, when this book is in stock again.</p>
                    </div>
                    <div>
                        <label htmlFor="nm-name" className={labelClass}>Your name<Required /></label>
                        <input id="nm-name" type="text" autoComplete="name" maxLength={60}
                            aria-invalid={errors.name ? 'true' : 'false'} aria-describedby={errors.name ? 'nm-name-error' : undefined}
                            className={inputClass(errors.name)} {...nameReg}
                            ref={(el) => { nameRegRef(el); nameRef.current = el; }} />
                        <FieldError id="nm-name-error" message={errors.name?.message} />
                    </div>
                    <div>
                        <label htmlFor="nm-phone" className={labelClass}>Mobile number<Required /></label>
                        <input id="nm-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="01XXXXXXXXX"
                            aria-invalid={errors.phone ? 'true' : 'false'} aria-describedby={errors.phone ? 'nm-phone-error' : 'nm-phone-hint'}
                            className={inputClass(errors.phone)}
                            {...register('phone', {
                                required: 'Enter your mobile number.',
                                validate: (v) => BD_MOBILE.test(normalizeBdPhone(v)) || 'Enter a valid Bangladeshi mobile number, e.g. 01712345678.',
                            })} />
                        {errors.phone
                            ? <FieldError id="nm-phone-error" message={errors.phone.message} />
                            : <p id="nm-phone-hint" className={hintClass}>We&apos;ll call or message you on this number.</p>}
                    </div>
                    <div>
                        <label htmlFor="nm-email" className={labelClass}>Email <span className="font-normal text-gray-600 dark:text-gray-400">(optional)</span></label>
                        <input id="nm-email" type="email" autoComplete="email" maxLength={254}
                            aria-invalid={errors.email ? 'true' : 'false'} aria-describedby={errors.email ? 'nm-email-error' : undefined}
                            className={inputClass(errors.email)}
                            {...register('email', {
                                validate: (v) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email address, or leave it empty.',
                            })} />
                        <FieldError id="nm-email-error" message={errors.email?.message} />
                    </div>
                    {/* spam trap: hidden from people and screen readers */}
                    <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                        <label htmlFor="nm-website">Website</label>
                        <input id="nm-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
                    </div>
                    {formError && <ErrorBox>{formError}</ErrorBox>}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button type="submit" disabled={isSubmitting} className={primaryBtn}>{isSubmitting ? 'Saving...' : 'Notify me'}</button>
                        <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-3 text-sm font-semibold text-blue-700 dark:text-blue-300">Cancel</button>
                    </div>
                </form>
            )}
        </div>
    );
};

NotifyMe.propTypes = { bookId: PropTypes.string.isRequired, bookName: PropTypes.string.isRequired };

export default NotifyMe;
