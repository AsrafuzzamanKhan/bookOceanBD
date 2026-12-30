import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiChevronRight } from 'react-icons/fi';
import useAuth from '../../../hooks/useAuth';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import { formatTaka } from '../../../utils/price';
import { formatDate, preorderStatusPath } from '../../../utils/preorder';
import { StatusBadge } from '../../PreOrder/PreOrderStatus';

// Logged-in customer's pre-orders. Each one opens the status page, which
// has the quote, the rules and the next step.
const MyPreorders = () => {
    const { user, loading } = useAuth();
    const [axiosSecure] = useAxiosSecure();
    const { data = [], isPending, isError, refetch } = useQuery({
        queryKey: ['my-preorders', user?.email],
        enabled: !loading && !!user?.email,
        queryFn: async () => (await axiosSecure.get('/preorders/mine')).data,
    });

    return (
        <div className="max-w-4xl pt-24 lg:pt-0 xl:pt-24 pb-16 px-3 md:px-5">
            <Helmet><title>My pre-orders | Book Ocean BD</title></Helmet>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My pre-orders</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Books we&apos;re checking or ordering for you.</p>
                </div>
                <Link to="/pre-order" className="inline-flex items-center min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold">Request a book</Link>
            </div>

            {isPending ? (
                <ul className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
                    {[0, 1, 2].map((i) => <li key={i} className="h-20 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
                </ul>
            ) : isError ? (
                <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300">
                    We couldn&apos;t load your pre-orders.{' '}
                    <button type="button" onClick={() => refetch()} className="min-h-[44px] font-semibold underline">Try again</button>
                </div>
            ) : data.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center">
                    <p className="font-semibold text-gray-900 dark:text-white">No pre-orders yet</p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Can&apos;t find a book? We&apos;ll check the price and availability for you.</p>
                </div>
            ) : (
                <ul className="flex flex-col gap-3">
                    {data.map((p) => (
                        <li key={p.number}>
                            <Link
                                to={preorderStatusPath(p.number)}
                                className="flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-sm font-semibold text-gray-900 dark:text-white">{p.number}</span>
                                        <StatusBadge status={p.status} paymentStatus={p.paymentStatus} />
                                        {p.delayed && ['accepted', 'confirmed', 'ordered'].includes(p.status) && <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Delayed</span>}
                                    </div>
                                    <p className="mt-1 text-sm text-gray-800 dark:text-gray-200 truncate">{p.bookText}{p.quantity > 1 ? ` × ${p.quantity}` : ''}</p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400">
                                        Requested {formatDate(p.createdAt)}
                                        {p.total != null && <> · {formatTaka(p.total)}</>}
                                        {p.status === 'quoted' && p.quoteExpiresAt && <> · Quote valid until {formatDate(p.quoteExpiresAt)}</>}
                                    </p>
                                </div>
                                {p.status === 'quoted' && <span className="hidden sm:inline text-sm font-semibold text-blue-700 dark:text-blue-300">Review quote</span>}
                                <FiChevronRight className="shrink-0 text-gray-500" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default MyPreorders;
