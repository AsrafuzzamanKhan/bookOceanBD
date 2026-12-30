// Admin: requests for the same book grouped together, so copies can be
// ordered at once. Confirmed ones can be marked "Ordered" together.
import { useState } from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FiArrowLeft, FiExternalLink, FiInbox } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { showSuccessToast } from '../../../utils/toast';
import { formatTaka } from '../../../utils/price';
import { statusLabel, FORMAT_LABEL, formatDate, PAYMENT_STATUS_LABEL, adminPreorderPath } from '../../../utils/preorder';
import { card, labelClass, textareaClass, primaryBtn, secondaryBtn, ErrorBox } from '../../PreOrder/formParts';
import { StatusBadge } from '../../PreOrder/PreOrderStatus';

const Group = ({ g, onDone }) => {
    const [axiosSecure] = useAxiosSecure();
    const confirmed = g.items.filter((i) => i.status === 'confirmed');
    const [picked, setPicked] = useState(() => confirmed.map((i) => i._id));
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const toggle = (id) => setPicked((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    const copiesPicked = confirmed.filter((i) => picked.includes(i._id)).reduce((s, i) => s + i.quantity, 0);

    const markOrdered = async () => {
        setBusy(true);
        setError('');
        try {
            const { data } = await axiosSecure.post('/admin/preorders/bulk-ordered', { ids: picked, note });
            showSuccessToast(`${data.done.length} marked as ordered${data.skipped.length ? `, ${data.skipped.length} skipped` : ''}`);
            setOpen(false);
            onDone();
        } catch (err) {
            setError(err?.response?.data?.message || "Couldn't save. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    const headingId = `g-${g.key.replace(/[^a-z0-9]/gi, '')}`.slice(0, 60);
    return (
        <li className={`${card} min-w-0 p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 id={headingId} className="text-base font-semibold text-gray-900 dark:text-white break-words">{g.title}</h2>
                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
                        {g.items.length} request{g.items.length === 1 ? '' : 's'} · <strong>{g.copies} cop{g.copies === 1 ? 'y' : 'ies'}</strong>
                        {' · '}{Object.entries(g.counts).map(([s, n]) => `${n} ${statusLabel(s).toLowerCase()}`).join(', ')}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {g.bookRef && <Link to={`/book/x/${g.bookRef.id}`} className="inline-flex items-center gap-1 min-h-[44px] px-2 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">Book page</Link>}
                    {g.amazonUrl && <a href={g.amazonUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 min-h-[44px] px-2 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline">Amazon <FiExternalLink aria-hidden="true" /></a>}
                </div>
            </div>
            <div className="mt-4 w-0 min-w-full overflow-x-auto">
                <table className="w-full text-sm" aria-labelledby={headingId}>
                    <thead>
                        <tr className="text-left text-gray-600 dark:text-gray-400">
                            <th scope="col" className="py-2 pr-3 font-medium"><span className="sr-only">Pick</span></th>
                            <th scope="col" className="py-2 pr-3 font-medium">Pre-order</th>
                            <th scope="col" className="py-2 pr-3 font-medium">Customer</th>
                            <th scope="col" className="py-2 pr-3 font-medium">Copies</th>
                            <th scope="col" className="py-2 pr-3 font-medium">Status</th>
                            <th scope="col" className="py-2 pr-3 font-medium">Price/copy</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {g.items.map((i) => (
                            <tr key={i._id}>
                                <td className="py-1 pr-3">
                                    {i.status === 'confirmed' && (
                                        <label className="inline-flex items-center justify-center w-11 h-11 cursor-pointer">
                                            <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={picked.includes(i._id)} onChange={() => toggle(i._id)} aria-label={`Include ${i.number}`} />
                                        </label>
                                    )}
                                </td>
                                <td className="py-1 pr-3 whitespace-nowrap"><Link to={adminPreorderPath(i._id)} className="inline-flex items-center min-h-[44px] font-mono font-semibold text-blue-700 dark:text-blue-300 hover:underline">{i.number}</Link></td>
                                <td className="py-1 pr-3 text-gray-900 dark:text-white">{i.customerName}<span className="block text-xs text-gray-600 dark:text-gray-400">{formatDate(i.createdAt)}{i.format !== 'any' ? ` · ${FORMAT_LABEL[i.format]}` : ''}</span></td>
                                <td className="py-1 pr-3 tabular-nums text-gray-900 dark:text-white">{i.quantity}</td>
                                <td className="py-1 pr-3"><StatusBadge status={i.status} />{i.status === 'accepted' && i.paymentStatus !== 'not_required' && <span className="block text-xs text-gray-600 dark:text-gray-400">{PAYMENT_STATUS_LABEL[i.paymentStatus]}</span>}</td>
                                <td className="py-1 pr-3 tabular-nums text-gray-900 dark:text-white">{i.unitPrice ? formatTaka(i.unitPrice) : '–'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {confirmed.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    {!open ? (
                        <button type="button" disabled={!picked.length} onClick={() => setOpen(true)} className={secondaryBtn}>
                            Mark {picked.length} confirmed as ordered ({copiesPicked} cop{copiesPicked === 1 ? 'y' : 'ies'})
                        </button>
                    ) : (
                        <div className="flex flex-col gap-3">
                            <div>
                                <label htmlFor={`${headingId}-note`} className={labelClass}>Note for the customers (optional)</label>
                                <textarea id={`${headingId}-note`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className={textareaClass(false)} />
                            </div>
                            {error && <ErrorBox>{error}</ErrorBox>}
                            <div className="flex gap-3">
                                <button type="button" onClick={markOrdered} disabled={busy} className={primaryBtn}>{busy ? 'Saving...' : `Mark ${picked.length} as ordered`}</button>
                                <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-3 text-sm font-semibold text-blue-700 dark:text-blue-300">Cancel</button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </li>
    );
};
Group.propTypes = { g: PropTypes.object.isRequired, onDone: PropTypes.func.isRequired };

const AdminPreorderGroups = () => {
    const [axiosSecure] = useAxiosSecure();
    const queryClient = useQueryClient();
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['admin-preorder-groups'],
        queryFn: async () => (await axiosSecure.post('/admin/preorders/groups', {})).data,
    });
    const onDone = () => {
        refetch();
        queryClient.invalidateQueries({ queryKey: ['admin-preorders'] });
    };
    const groups = data?.groups || [];
    const shared = groups.filter((g) => g.items.length > 1).length;

    return (
        <div className="min-w-0 pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Pre-orders by book | Admin</title></Helmet>
            <Link to="/dashboard/preorders" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline"><FiArrowLeft aria-hidden="true" /> All pre-orders</Link>
            <div className="mt-2 mb-5">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pre-orders by book</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Open requests (not yet ordered) for the same book, so you can order the copies together.{shared > 0 && ` ${shared} book${shared === 1 ? ' has' : 's have'} more than one request.`}</p>
            </div>
            {isPending ? (
                <div className={`${card} h-48 animate-pulse`} aria-busy="true" aria-label="Loading groups" />
            ) : isError ? (
                <div className="flex flex-col gap-3 max-w-lg">
                    <ErrorBox>We couldn&apos;t load the groups.</ErrorBox>
                    <button type="button" onClick={() => refetch()} className={`${secondaryBtn} self-start`}>Try again</button>
                </div>
            ) : groups.length === 0 ? (
                <div className={`${card} p-8 text-center`}>
                    <FiInbox className="mx-auto text-3xl text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <p className="mt-2 font-medium text-gray-900 dark:text-white">No open pre-orders.</p>
                </div>
            ) : (
                <ul className="flex flex-col gap-4">
                    {groups.map((g) => <Group key={`${g.key}-${g.items.length}-${g.counts.confirmed || 0}`} g={g} onDone={onDone} />)}
                </ul>
            )}
        </div>
    );
};

export default AdminPreorderGroups;
