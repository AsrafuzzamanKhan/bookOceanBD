// Admin: people waiting for out-of-stock books ("Tell me when it's back").
// Books that are back in stock come first, with who to contact.
import { useState } from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiBell, FiCheck, FiCopy, FiMail, FiPhone } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast } from '../../../utils/toast';
import { formatDate } from '../../../utils/preorder';
import { card, primaryBtn, secondaryBtn, ErrorBox } from '../../PreOrder/formParts';

const bookUrl = (g) => `/book/${String(g.bookName || 'book').replace(/\s/g, '_')}/${g.bookId}`;

const CopyPhones = ({ phones }) => {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(phones.join('\n'));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard blocked */ }
    };
    return (
        <button type="button" onClick={copy} className={secondaryBtn} aria-label={copied ? 'Phone numbers copied' : `Copy ${phones.length} phone number${phones.length === 1 ? '' : 's'}`}>
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}<span aria-hidden="true">{copied ? 'Copied' : 'Copy numbers'}</span>
        </button>
    );
};
CopyPhones.propTypes = { phones: PropTypes.arrayOf(PropTypes.string).isRequired };

const BookGroup = ({ g, tab, emailReady, onDone }) => {
    const [axiosSecure] = useAxiosSecure();
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');
    const toggle = (id) => setPicked((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    const waiting = tab === 'waiting';
    const toEmail = g.people.filter((p) => p.email && !p.emailedAt).length;

    const markContacted = async (ids) => {
        setBusy('contacted');
        setError('');
        try {
            const { data } = await axiosSecure.post('/admin/back-in-stock/contacted', { ids });
            showSuccessToast(`${data.updated} marked as contacted`);
            setPicked([]);
            onDone();
        } catch (err) {
            setError(err?.response?.data?.message || "Couldn't save. Please try again.");
        } finally {
            setBusy('');
        }
    };
    const sendEmails = async () => {
        setBusy('email');
        setError('');
        try {
            const { data } = await axiosSecure.post('/admin/back-in-stock/email', { bookId: g.bookId });
            showSuccessToast(`${data.sent} email${data.sent === 1 ? '' : 's'} sent${data.failed ? `, ${data.failed} failed` : ''}`);
            onDone();
        } catch (err) {
            setError(err?.response?.data?.message || "Couldn't send the emails.");
        } finally {
            setBusy('');
        }
    };

    const headingId = `bis-${g.bookId}`;
    return (
        <li className={`${card} p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 id={headingId} className="text-base font-semibold text-gray-900 dark:text-white break-words">
                        {g.deleted ? g.bookName : <Link to={bookUrl(g)} className="inline-flex items-center min-h-[44px] hover:underline">{g.bookName}</Link>}
                    </h2>
                    {g.author && <p className="text-sm text-gray-600 dark:text-gray-400">{g.author}</p>}
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                        {g.deleted ? (
                            <span className="font-semibold text-gray-700 dark:text-gray-300">Book removed from the shop</span>
                        ) : g.inStock ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-green-700 dark:text-green-400"><span className="w-2 h-2 rounded-full bg-green-600" aria-hidden="true" /> Back in stock{g.quantity ? ` (${g.quantity})` : ''}</span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-400"><span className="w-2 h-2 rounded-full bg-red-500" aria-hidden="true" /> Still out of stock</span>
                        )}
                        <span className="text-gray-700 dark:text-gray-300">· {g.people.length} {waiting ? 'waiting' : 'contacted'}</span>
                    </p>
                </div>
                {waiting && g.inStock && (
                    <div className="flex flex-wrap gap-2">
                        <CopyPhones phones={g.people.map((p) => p.phone)} />
                        {emailReady && toEmail > 0 && (
                            <button type="button" onClick={sendEmails} disabled={!!busy} className={secondaryBtn}>
                                <FiMail aria-hidden="true" /> {busy === 'email' ? 'Sending...' : `Email ${toEmail}`}
                            </button>
                        )}
                    </div>
                )}
            </div>

            <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700" aria-labelledby={headingId}>
                {g.people.map((p) => (
                    <li key={p._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                        {waiting && (
                            <label className="inline-flex items-center justify-center w-11 h-11 -ml-2 cursor-pointer">
                                <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={picked.includes(p._id)} onChange={() => toggle(p._id)} aria-label={`Select ${p.name}`} />
                            </label>
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="font-medium text-gray-900 dark:text-white">{p.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                                Asked {formatDate(p.createdAt)}
                                {p.emailedAt && ` · emailed ${formatDate(p.emailedAt)}`}
                                {p.contactedAt && ` · contacted ${formatDate(p.contactedAt)}`}
                            </p>
                        </div>
                        <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1.5 min-h-[44px] font-mono text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline"><FiPhone aria-hidden="true" />{p.phone}</a>
                        {p.email && <span className="text-sm text-gray-700 dark:text-gray-300 break-all">{p.email}</span>}
                    </li>
                ))}
            </ul>

            {error && <div className="mt-3"><ErrorBox>{error}</ErrorBox></div>}
            {waiting && (
                <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" disabled={!picked.length || !!busy} onClick={() => markContacted(picked)} className={secondaryBtn}>
                        {busy === 'contacted' ? 'Saving...' : `Mark ${picked.length || ''} selected as contacted`.replace('  ', ' ')}
                    </button>
                    {g.inStock && (
                        <button type="button" disabled={!!busy} onClick={() => markContacted(g.people.map((p) => p._id))} className={primaryBtn}>
                            Mark all {g.people.length} as contacted
                        </button>
                    )}
                </div>
            )}
        </li>
    );
};
BookGroup.propTypes = { g: PropTypes.object.isRequired, tab: PropTypes.string.isRequired, emailReady: PropTypes.bool, onDone: PropTypes.func.isRequired };

const AdminBackInStock = () => {
    const [axiosSecure] = useAxiosSecure();
    const queryClient = useQueryClient();
    const [tab, setTab] = useState('waiting');
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['admin-back-in-stock', tab],
        queryFn: async () => (await axiosSecure.post('/admin/back-in-stock/list', { status: tab })).data,
    });
    const onDone = () => {
        queryClient.invalidateQueries({ queryKey: ['admin-back-in-stock'] });
        queryClient.invalidateQueries({ queryKey: ['admin-preorders'] });
    };
    const groups = data?.groups || [];
    const ready = groups.filter((g) => g.inStock).length;
    const tabBtn = (on) => `inline-flex items-center min-h-[44px] px-4 rounded-full border text-sm font-semibold ${on
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-400'}`;

    return (
        <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Back in stock | Admin</title></Helmet>
            <div className="mb-5">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Back in stock</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    People who asked to be told when a book is back. {tab === 'waiting' && ready > 0 && <strong className="text-gray-900 dark:text-white">{ready} book{ready === 1 ? ' is' : 's are'} back in stock: contact them now.</strong>}
                </p>
                {data && !data.emailReady && (
                    <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">Email isn&apos;t set up on the server, so please call or message them.</p>
                )}
            </div>
            <div className="flex gap-2 mb-5" role="group" aria-label="Show">
                <button type="button" aria-pressed={tab === 'waiting'} onClick={() => setTab('waiting')} className={tabBtn(tab === 'waiting')}>Waiting</button>
                <button type="button" aria-pressed={tab === 'contacted'} onClick={() => setTab('contacted')} className={tabBtn(tab === 'contacted')}>Contacted</button>
            </div>
            {isPending ? (
                <div className={`${card} h-48 animate-pulse`} aria-busy="true" aria-label="Loading" />
            ) : isError ? (
                <div className="flex flex-col gap-3 max-w-lg">
                    <ErrorBox>We couldn&apos;t load the list.</ErrorBox>
                    <button type="button" onClick={() => refetch()} className={`${secondaryBtn} self-start`}>Try again</button>
                </div>
            ) : groups.length === 0 ? (
                <div className={`${card} p-8 text-center`}>
                    <FiBell className="mx-auto text-3xl text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <p className="mt-2 font-medium text-gray-900 dark:text-white">{tab === 'waiting' ? 'Nobody is waiting right now.' : 'Nobody contacted yet.'}</p>
                </div>
            ) : (
                <ul className="flex flex-col gap-4">
                    {groups.map((g) => <BookGroup key={`${g.bookId}-${g.people.length}`} g={g} tab={tab} emailReady={!!data.emailReady} onDone={onDone} />)}
                </ul>
            )}
        </div>
    );
};

export default AdminBackInStock;
