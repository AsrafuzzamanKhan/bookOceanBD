import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { FiAlertTriangle, FiBell, FiCopy, FiCreditCard, FiSearch, FiSettings } from 'react-icons/fi';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { formatTaka } from '../../../utils/price';
import { statusLabel, formatDateTime, AREA_LABEL, adminPreorderPath } from '../../../utils/preorder';
import { StatusBadge } from '../../PreOrder/PreOrderStatus';

const FILTERS = ['requested', 'quoted', 'accepted', 'confirmed', 'ordered', 'arrived', 'out_for_delivery', 'delivered', 'expired', 'declined', 'not_available', 'cancelled'];

const AdminPreorders = () => {
    const [axiosSecure] = useAxiosSecure();
    const [q, setQ] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);

    // search text is sent in the request body, so phone numbers stay out of URLs
    const { data, isPending, isError, refetch, isFetching } = useQuery({
        queryKey: ['admin-preorders', search, status, page],
        placeholderData: keepPreviousData,
        queryFn: async () => (await axiosSecure.post('/admin/preorders/search', { q: search, status, page })).data,
    });
    useEffect(() => { setPage(1); }, [search, status]);

    const chip = (active) => `inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full text-sm font-medium border ${active
        ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white'
        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-gray-400'}`;
    const counts = data?.counts || {};
    const totalAll = Object.values(counts).reduce((a, b) => a + b, 0);
    const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

    return (
        <div className="pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>Pre-orders | Admin</title></Helmet>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pre-orders</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Requests for books that are not listed or out of stock.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link to="/dashboard/preorderGroups" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-900 dark:text-white hover:border-gray-900"><FiCopy aria-hidden="true" /> By book</Link>
                    <Link to="/dashboard/preorderSettings" className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-900 dark:text-white hover:border-gray-900"><FiSettings aria-hidden="true" /> Settings</Link>
                </div>
            </div>

            {data?.paymentsToCheck > 0 && (
                <Link to="/dashboard/preorderPayments" className="mb-4 w-full flex items-center gap-3 rounded-xl border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 min-h-[44px] text-sm text-blue-900 dark:text-blue-200">
                    <FiCreditCard className="shrink-0" aria-hidden="true" />
                    <span><strong>{data.paymentsToCheck}</strong> payment{data.paymentsToCheck === 1 ? '' : 's'} to check.</span>
                </Link>
            )}
            {data?.backInStockReady > 0 && (
                <Link to="/dashboard/backInStock" className="mb-4 w-full flex items-center gap-3 rounded-xl border border-green-300 dark:border-green-800 bg-green-50 dark:bg-green-950/40 px-4 py-3 min-h-[44px] text-sm text-green-900 dark:text-green-200">
                    <FiBell className="shrink-0" aria-hidden="true" />
                    <span><strong>{data.backInStockReady}</strong> book{data.backInStockReady === 1 ? ' is' : 's are'} back in stock with people waiting.</span>
                </Link>
            )}
            {data?.staleCount > 0 && (
                <button type="button" onClick={() => setStatus('requested')} className="mb-4 w-full text-left flex items-center gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
                    <FiAlertTriangle className="shrink-0" aria-hidden="true" />
                    <span><strong>{data.staleCount}</strong> request{data.staleCount === 1 ? ' has' : 's have'} waited more than 24 hours for a quote.</span>
                </button>
            )}

            <form onSubmit={(e) => { e.preventDefault(); setSearch(q.trim()); }} className="flex gap-2 mb-4" role="search">
                <label htmlFor="po-search" className="sr-only">Search pre-orders</label>
                <input id="po-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Number, book, author, name or phone" className="input input-bordered w-full min-w-0 max-w-md text-base" />
                <button type="submit" className="shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold"><FiSearch aria-hidden="true" /> Search</button>
            </form>

            <div className="flex gap-2 w-0 min-w-full overflow-x-auto no-scrollbar pb-1 mb-4" role="group" aria-label="Filter by status">
                <button type="button" aria-pressed={!status} onClick={() => setStatus('')} className={chip(!status)}>All <span className="opacity-70">{totalAll}</span></button>
                {FILTERS.map((s) => (
                    <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
                        {statusLabel(s)} <span className="opacity-70">{counts[s] || 0}</span>
                    </button>
                ))}
            </div>

            {isPending ? (
                <div className="h-64 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" aria-busy="true" aria-label="Loading" />
            ) : isError ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900/60 p-4 text-sm text-red-800 dark:text-red-300">
                    Couldn&apos;t load pre-orders. <button type="button" onClick={() => refetch()} className="min-h-[44px] font-semibold underline">Try again</button>
                </div>
            ) : data.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-gray-600 dark:text-gray-400">
                    {search || status ? 'No pre-orders match.' : 'No pre-order requests yet.'}
                </div>
            ) : (
                <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden ${isFetching ? 'opacity-70' : ''}`}>
                    <table className="w-full text-sm">
                        <caption className="sr-only">Pre-orders, newest first</caption>
                        <thead className="hidden md:table-header-group bg-gray-50 dark:bg-gray-900 text-left text-xs uppercase tracking-wide text-gray-600 dark:text-gray-400">
                            <tr>
                                <th scope="col" className="px-4 py-3">Pre-order</th>
                                <th scope="col" className="px-4 py-3">Book</th>
                                <th scope="col" className="px-4 py-3">Customer</th>
                                <th scope="col" className="px-4 py-3">Status</th>
                                <th scope="col" className="px-4 py-3 text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {data.items.map((p) => (
                                <tr key={p._id} className={`block md:table-row px-4 py-3 md:p-0 ${p.stale ? 'bg-amber-50 dark:bg-amber-950/30' : ''}`}>
                                    <td className="block md:table-cell md:px-4 md:py-3 align-top">
                                        <Link to={adminPreorderPath(p._id)} className="inline-flex items-center min-h-[44px] font-mono font-semibold text-blue-700 dark:text-blue-300 hover:underline">{p.number}</Link>
                                        <div className="text-xs text-gray-600 dark:text-gray-400">{formatDateTime(p.createdAt)}</div>
                                        {p.stale && <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300"><FiAlertTriangle aria-hidden="true" /> Waiting over 24h</div>}
                                    </td>
                                    <td className="block md:table-cell md:px-4 md:py-3 align-top text-gray-900 dark:text-white max-w-xs">
                                        <span className="line-clamp-2 break-words">{p.bookText}</span>
                                        {p.quantity > 1 && <span className="text-xs text-gray-600 dark:text-gray-400">× {p.quantity}</span>}
                                    </td>
                                    <td className="block md:table-cell md:px-4 md:py-3 align-top text-gray-800 dark:text-gray-200">
                                        {p.customerName}
                                        <div className="text-xs text-gray-600 dark:text-gray-400">{p.phone} · {AREA_LABEL[p.area]}</div>
                                    </td>
                                    <td className="block md:table-cell md:px-4 md:py-3 align-top">
                                        <div className="flex flex-wrap gap-1">
                                            <StatusBadge status={p.status} />
                                            {p.delayed && ['accepted', 'confirmed', 'ordered'].includes(p.status) && <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Delayed</span>}
                                            {p.refundOverdue && <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200">Refund overdue</span>}
                                        </div>
                                    </td>
                                    <td className="block md:table-cell md:px-4 md:py-3 align-top md:text-right tabular-nums text-gray-900 dark:text-white">{p.total != null ? formatTaka(p.total) : <span className="text-gray-500">—</span>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {data && pages > 1 && (
                <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
                    <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-[44px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-50">Previous</button>
                    <span className="text-gray-600 dark:text-gray-400">Page {page} of {pages}</span>
                    <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="min-h-[44px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-50">Next</button>
                </nav>
            )}
        </div>
    );
};

export default AdminPreorders;
