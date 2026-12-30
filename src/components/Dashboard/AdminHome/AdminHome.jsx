import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
    eachDayOfInterval, eachMonthOfInterval, endOfDay, format, isWithinInterval,
    parse, startOfDay, startOfMonth, subDays, subMonths,
} from 'date-fns';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import useBookData from '../../../hooks/useBookData';
import { showSuccessToast, showErrorToast } from '../../../utils/toast';
import { STATUS_META } from '../../../utils/orderStatus';
import {
    FiAlertTriangle, FiArrowRight, FiBookOpen, FiClock, FiDownload, FiDollarSign,
    FiPackage, FiPlus, FiShoppingBag, FiTrendingUp, FiUsers,
} from 'react-icons/fi';

// Admin overview page: KPIs for the selected period, a revenue chart,
// order status breakdown, orders waiting for action, recent orders, best
// sellers, low stock, and the daily sales report (with CSV export).
//
// Revenue everywhere on this page counts DELIVERED orders only - this is
// cash on delivery, so money isn't collected until the book is delivered.

// rolling periods (not calendar week/month) so the numbers never reset to
// zero on the first day of a week or month
const PERIODS = [
    { key: 'week', label: 'Last 7 days', days: 7 },
    { key: 'month', label: 'Last 30 days', days: 30 },
    { key: 'all', label: 'All time' },
];

// same threshold the server uses for low-stock alerts (googleSheetSync.js)
const LOW_STOCK_THRESHOLD = 5;

// orders are stored with date as 'yyyy-MM-dd HH:mm:ss' (see Checkout.jsx)
const parseOrderDate = (dateStr) => {
    const parsed = parse(dateStr || '', 'yyyy-MM-dd HH:mm:ss', new Date());
    return isNaN(parsed) ? null : parsed;
};

// same short 4-digit reference the customer sees in emails/notifications
const orderNumber = (order) => {
    try {
        return `#${(BigInt(`0x${order._id}`) % 10000n).toString().padStart(4, '0')}`;
    } catch {
        return '#----';
    }
};

const money = (n) => `৳${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

const formatOrderDate = (dateStr) => {
    const d = parseOrderDate(dateStr);
    return d ? format(d, 'd MMM yyyy, h:mm a') : dateStr || '';
};

// ---------- small building blocks ----------

const Card = ({ children, className = '' }) => (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl ${className}`}>
        {children}
    </div>
);
Card.propTypes = { children: PropTypes.node, className: PropTypes.string };

const CardHeader = ({ title, subtitle, action }) => (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
        <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
            {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        {action}
    </div>
);
CardHeader.propTypes = { title: PropTypes.node, subtitle: PropTypes.node, action: PropTypes.node };

const ViewAll = ({ to, children = 'View all' }) => (
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0">
        {children} <FiArrowRight size={14} />
    </Link>
);
ViewAll.propTypes = { to: PropTypes.string.isRequired, children: PropTypes.node };

const Skeleton = ({ className = '' }) => (
    <div className={`animate-pulse rounded bg-gray-200 dark:bg-gray-700 ${className}`} />
);
Skeleton.propTypes = { className: PropTypes.string };

const StatusBadge = ({ status }) => {
    const meta = STATUS_META[status];
    if (!meta) {
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 capitalize">{status || 'unknown'}</span>;
    }
    const Icon = meta.icon;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${meta.badge}`}>
            <Icon size={12} /> {meta.label}
        </span>
    );
};
StatusBadge.propTypes = { status: PropTypes.string };

const KpiCard = ({ label, value, hint, icon: Icon, loading, to, highlight }) => {
    const body = (
        <>
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${highlight ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                    <Icon size={18} />
                </span>
            </div>
            {loading ? (
                <Skeleton className="h-8 w-28 mt-3" />
            ) : (
                <p className="text-2xl md:text-[28px] font-bold text-gray-900 dark:text-white mt-2 tabular-nums">{value}</p>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{hint}</p>
        </>
    );
    return to ? (
        <Link to={to} className="block bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 hover:border-gray-300 dark:hover:border-gray-600">
            {body}
        </Link>
    ) : (
        <Card className="p-5">{body}</Card>
    );
};
KpiCard.propTypes = {
    label: PropTypes.string, value: PropTypes.node, hint: PropTypes.node, icon: PropTypes.elementType,
    loading: PropTypes.bool, to: PropTypes.string, highlight: PropTypes.bool,
};

// Single-series bar chart (revenue per day / month). One hue, thin bars with
// rounded tops, a light grid, and a hover tooltip per bar.
const RevenueChart = ({ data, loading }) => {
    const [hover, setHover] = useState(null);
    if (loading) return <Skeleton className="h-56 w-full" />;

    const max = Math.max(...data.map((d) => d.revenue), 0);
    // round the top gridline up to a "nice" number
    const step = max > 0 ? Math.pow(10, Math.floor(Math.log10(max))) : 1;
    const top = max > 0 ? Math.ceil(max / step) * step : 1000;
    const gridValues = [top, top / 2, 0];
    const labelEvery = Math.ceil(data.length / 8);
    const hovered = hover !== null ? data[hover] : null;

    return (
        <div className="relative">
            <div className="flex gap-3 h-56">
                {/* y axis */}
                <div className="flex flex-col justify-between text-[11px] text-gray-400 dark:text-gray-500 tabular-nums py-0 w-12 text-right shrink-0">
                    {gridValues.map((v) => <span key={v} className="-translate-y-1.5 first:translate-y-0 last:translate-y-0">{money(v)}</span>)}
                </div>
                {/* plot */}
                <div className="relative flex-1 border-b border-gray-200 dark:border-gray-700">
                    {gridValues.slice(0, -1).map((v, i) => (
                        <div key={v} className="absolute inset-x-0 border-t border-dashed border-gray-100 dark:border-gray-700/70" style={{ top: `${i * 50}%` }} />
                    ))}
                    <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
                        {data.map((d, i) => (
                            <div
                                key={d.key}
                                className="relative flex-1 h-full flex items-end justify-center cursor-default"
                                onMouseEnter={() => setHover(i)}
                                aria-label={`${d.label}: ${money(d.revenue)}, ${d.orders} orders`}
                            >
                                <div
                                    className={`w-full max-w-[28px] rounded-t ${hover === i ? 'bg-blue-700 dark:bg-blue-300' : 'bg-brand dark:bg-blue-400'}`}
                                    style={{ height: d.revenue > 0 ? `max(${(d.revenue / top) * 100}%, 3px)` : '0' }}
                                />
                            </div>
                        ))}
                    </div>
                    {hovered && (
                        <div
                            className="absolute z-10 -top-2 -translate-x-1/2 -translate-y-full pointer-events-none bg-gray-900 text-white dark:bg-white dark:text-gray-900 rounded-md px-3 py-2 text-xs shadow-lg whitespace-nowrap"
                            style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
                        >
                            <p className="font-semibold">{hovered.label}</p>
                            <p className="tabular-nums">{money(hovered.revenue)} &middot; {hovered.orders} order{hovered.orders === 1 ? '' : 's'}</p>
                        </div>
                    )}
                </div>
            </div>
            {/* x axis */}
            <div className="flex gap-[2px] ml-[60px] mt-2 text-[11px] text-gray-400 dark:text-gray-500">
                {data.map((d, i) => (
                    <span key={d.key} className="flex-1 text-center truncate">{i % labelEvery === 0 ? d.short : ''}</span>
                ))}
            </div>
        </div>
    );
};
RevenueChart.propTypes = { data: PropTypes.array.isRequired, loading: PropTypes.bool };

// ---------- page ----------

const AdminHome = () => {
    const [axiosSecure] = useAxiosSecure();
    const [booksData, booksLoading] = useBookData();

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: async () => (await axiosSecure.get('/admin-stats')).data,
    });

    const { data: orders = [], isLoading: ordersLoading, refetch: refetchOrders } = useQuery({
        queryKey: ['adminHomeRecentOrders'],
        queryFn: async () => (await axiosSecure.get('/allOrders')).data,
    });

    // newest first everywhere on this page
    const ordersNewestFirst = useMemo(() => orders.slice().reverse(), [orders]);
    const recentOrders = ordersNewestFirst.slice(0, 6);
    const pendingOrders = useMemo(() => ordersNewestFirst.filter((o) => o.status === 'pending'), [ordersNewestFirst]);
    const deliveredOrders = useMemo(() => orders.filter((o) => o.status === 'delivered'), [orders]);

    // ---- order actions ----
    const [actioningId, setActioningId] = useState(null);
    const runAction = (order, path, successMsg, failMsg) => {
        setActioningId(order._id);
        axiosSecure.patch(`/orders/${path}/${order._id}`)
            .then(() => {
                showSuccessToast(successMsg);
                refetchOrders();
            })
            .catch((err) => showErrorToast(failMsg, err.response?.data?.message || err.message))
            .finally(() => setActioningId(null));
    };
    const handleApprove = (order) => runAction(order, 'approve-order', 'Order approved', 'Failed to approve');
    const handleCancel = (order) => runAction(order, 'cancel-order', 'Order canceled', 'Failed to cancel');

    // ---- selected period ----
    const [period, setPeriod] = useState('week');
    const periodRange = useMemo(() => {
        const days = PERIODS.find((p) => p.key === period)?.days;
        if (!days) return null;
        const now = new Date();
        return { start: startOfDay(subDays(now, days - 1)), end: endOfDay(now) };
    }, [period]);
    const inPeriod = (order) => {
        if (!periodRange) return true;
        const d = parseOrderDate(order.date);
        return d && isWithinInterval(d, periodRange);
    };
    const periodDelivered = deliveredOrders.filter(inPeriod);
    const periodAllOrders = orders.filter(inPeriod);
    const periodRevenue = periodDelivered.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const avgOrderValue = periodDelivered.length ? periodRevenue / periodDelivered.length : 0;
    const periodLabel = { week: 'last 7 days', month: 'last 30 days', all: 'all time' }[period];

    // ---- chart: revenue per day (week/month) or per month (all time) ----
    const chartData = useMemo(() => {
        const now = new Date();
        if (period === 'all') {
            const months = eachMonthOfInterval({ start: subMonths(startOfMonth(now), 11), end: now });
            return months.map((m) => {
                const key = format(m, 'yyyy-MM');
                const matches = deliveredOrders.filter((o) => (o.date || '').startsWith(key));
                return {
                    key,
                    label: format(m, 'MMMM yyyy'),
                    short: format(m, 'MMM'),
                    revenue: matches.reduce((s, o) => s + (o.totalAmount || 0), 0),
                    orders: matches.length,
                };
            });
        }
        const days = eachDayOfInterval(periodRange);
        return days.map((d) => {
            const key = format(d, 'yyyy-MM-dd');
            const matches = deliveredOrders.filter((o) => (o.date || '').startsWith(key));
            return {
                key,
                label: format(d, 'EEE, d MMM'),
                short: period === 'week' ? format(d, 'EEE') : format(d, 'd MMM'),
                revenue: matches.reduce((s, o) => s + (o.totalAmount || 0), 0),
                orders: matches.length,
            };
        });
    }, [period, periodRange, deliveredOrders]);

    // ---- order status breakdown (selected period, all statuses) ----
    const statusCounts = useMemo(() => {
        const counts = { pending: 0, approve: 0, delivered: 0, canceled: 0 };
        periodAllOrders.forEach((o) => { if (counts[o.status] !== undefined) counts[o.status] += 1; });
        return counts;
    }, [periodAllOrders]);
    const statusTotal = Object.values(statusCounts).reduce((a, b) => a + b, 0);
    const STATUS_BAR = { pending: 'bg-amber-400', approve: 'bg-blue-500', delivered: 'bg-green-500', canceled: 'bg-red-400' };

    // ---- best sellers (delivered orders, all time, by copies sold) ----
    const topBooks = useMemo(() => {
        const byBook = new Map();
        deliveredOrders.forEach((o) => (o.cart || []).forEach((item) => {
            const id = item.bookId || item.name;
            if (!id) return;
            const qty = Number(item.quantity) || 1;
            const entry = byBook.get(id) || { id, name: item.name, author: item.author, image: item.image, copies: 0, revenue: 0 };
            entry.copies += qty;
            entry.revenue += (Number(item.discountPrice) || 0) * qty;
            byBook.set(id, entry);
        }));
        return Array.from(byBook.values()).sort((a, b) => b.copies - a.copies).slice(0, 5);
    }, [deliveredOrders]);

    // ---- low stock ----
    const lowStock = useMemo(() => (
        booksData
            .filter((b) => typeof b.quantity === 'number' && b.quantity <= LOW_STOCK_THRESHOLD)
            .sort((a, b) => a.quantity - b.quantity)
    ), [booksData]);

    // ---- daily sales report ----
    const dailyBreakdown = useMemo(() => {
        const byDate = new Map();
        deliveredOrders.forEach((order) => {
            const [datePart] = (order.date || '').split(' ');
            if (!datePart) return;
            const entry = byDate.get(datePart) || { date: datePart, orders: 0, revenue: 0 };
            entry.orders += 1;
            entry.revenue += order.totalAmount || 0;
            byDate.set(datePart, entry);
        });
        return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
    }, [deliveredOrders]);
    const [selectedDate, setSelectedDate] = useState('');
    const selectedDayData = dailyBreakdown.find((d) => d.date === selectedDate);

    const handleDownloadCsv = () => {
        const header = 'Date,Orders,Revenue\n';
        const rows = dailyBreakdown.map((d) => `${d.date},${d.orders},${d.revenue}`).join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `book-ocean-bd-daily-sales-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const ActionButtons = ({ order, full }) => (
        <div className={`flex gap-2 ${full ? 'w-full' : ''}`}>
            <button
                onClick={() => handleApprove(order)}
                disabled={actioningId === order._id}
                className={`${full ? 'flex-1' : ''} px-3 py-1.5 rounded-md text-xs font-semibold bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 disabled:opacity-50`}
            >
                {actioningId === order._id ? <span className="loading loading-spinner loading-xs" /> : 'Approve'}
            </button>
            <button
                onClick={() => handleCancel(order)}
                disabled={actioningId === order._id}
                className={`${full ? 'flex-1' : ''} px-3 py-1.5 rounded-md text-xs font-semibold border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50`}
            >
                Cancel
            </button>
        </div>
    );
    ActionButtons.propTypes = { order: PropTypes.object, full: PropTypes.bool };

    const th = 'px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400';
    const td = 'px-5 py-3.5 text-sm text-gray-700 dark:text-gray-200 align-middle';

    return (
        <div className="container mx-auto">
            <Helmet>
                <title>Book Ocean BD || Admin Home</title>
            </Helmet>
            <div className="mb-[30px] pt-28 md:pt-28 lg:pt-0 xl:pt-24 min-h-screen px-3 lg:px-0">

                {/* page header */}
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mt-1">Dashboard</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Here&apos;s how your store is doing.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1" role="tablist" aria-label="Period">
                            {PERIODS.map((p) => (
                                <button
                                    key={p.key}
                                    role="tab"
                                    aria-selected={period === p.key}
                                    onClick={() => setPeriod(p.key)}
                                    className={`px-3 py-1.5 rounded-md text-sm font-medium ${period === p.key
                                        ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                        <Link to="/dashboard/addBook" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-brand hover:bg-brand-hover text-white">
                            <FiPlus size={16} /> Add book
                        </Link>
                    </div>
                </div>

                {/* pending orders alert - the first thing an admin sees */}
                {!ordersLoading && pendingOrders.length > 0 && (
                    <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-5 py-4">
                        <span className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <FiClock size={20} />
                        </span>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 dark:text-white">
                                {pendingOrders.length} order{pendingOrders.length === 1 ? ' is' : 's are'} waiting for your approval
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                                Latest: {orderNumber(pendingOrders[0])} from {pendingOrders[0].data?.name || 'a customer'} &middot; {money(pendingOrders[0].totalAmount)} &middot; {formatOrderDate(pendingOrders[0].date)}
                            </p>
                        </div>
                        <a href="#pending-orders" className="inline-flex justify-center items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 shrink-0">
                            Review orders <FiArrowRight size={14} />
                        </a>
                    </div>
                )}

                {/* KPIs */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
                    <KpiCard
                        label="Revenue"
                        icon={FiDollarSign}
                        loading={ordersLoading}
                        value={money(periodRevenue)}
                        hint={`Delivered orders, ${periodLabel}`}
                    />
                    <KpiCard
                        label="Delivered orders"
                        icon={FiPackage}
                        loading={ordersLoading}
                        value={periodDelivered.length.toLocaleString()}
                        hint={`${periodAllOrders.length.toLocaleString()} orders placed ${periodLabel}`}
                    />
                    <KpiCard
                        label="Average order value"
                        icon={FiTrendingUp}
                        loading={ordersLoading}
                        value={money(avgOrderValue)}
                        hint={`Per delivered order, ${periodLabel}`}
                    />
                    <KpiCard
                        label="Awaiting action"
                        icon={FiClock}
                        loading={ordersLoading}
                        value={pendingOrders.length.toLocaleString()}
                        hint={pendingOrders.length ? 'Pending orders to approve or cancel' : 'All caught up'}
                        to="/dashboard/allOrders"
                        highlight={pendingOrders.length > 0}
                    />
                </div>

                {/* store totals */}
                <Card className="mb-6 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-gray-700">
                    {[
                        { label: 'Books in catalogue', value: stats?.products, icon: FiBookOpen, to: '/dashboard/manageBooks' },
                        { label: 'Customers', value: stats?.users, icon: FiUsers, to: '/dashboard/allUsers' },
                        { label: 'Orders (all time)', value: stats?.orders, icon: FiShoppingBag, to: '/dashboard/allOrders' },
                        { label: 'Revenue (all time)', value: stats ? money(stats.revenue) : undefined, icon: FiDollarSign },
                    ].map(({ label, value, icon: Icon, to }) => {
                        const inner = (
                            <div className="flex items-center gap-3 px-5 py-4">
                                <Icon size={18} className="text-gray-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{label}</p>
                                    {statsLoading
                                        ? <Skeleton className="h-5 w-16 mt-1" />
                                        : <p className="text-base font-semibold text-gray-900 dark:text-white tabular-nums">{typeof value === 'number' ? value.toLocaleString() : (value ?? '-')}</p>}
                                </div>
                            </div>
                        );
                        return to
                            ? <Link key={label} to={to} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">{inner}</Link>
                            : <div key={label}>{inner}</div>;
                    })}
                </Card>

                {/* chart + status breakdown */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
                    <Card className="xl:col-span-2">
                        <CardHeader
                            title="Revenue"
                            subtitle={period === 'all' ? 'Delivered orders per month, last 12 months' : `Delivered orders per day, ${periodLabel}`}
                            action={<span className="text-lg font-bold text-gray-900 dark:text-white tabular-nums">{money(chartData.reduce((s, d) => s + d.revenue, 0))}</span>}
                        />
                        <div className="px-5 pb-5 pt-6">
                            <RevenueChart data={chartData} loading={ordersLoading} />
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="Orders by status" subtitle={`All orders placed ${periodLabel}`} />
                        <div className="px-5 pb-5">
                            {ordersLoading ? (
                                <Skeleton className="h-40 w-full" />
                            ) : (
                                <>
                                    <p className="text-3xl font-bold text-gray-900 dark:text-white tabular-nums">{statusTotal.toLocaleString()}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">orders</p>
                                    {statusTotal > 0 && (
                                        <div className="flex h-2.5 rounded-full overflow-hidden gap-[2px] mb-5" aria-hidden="true">
                                            {Object.entries(statusCounts).filter(([, n]) => n > 0).map(([status, n]) => (
                                                <div key={status} className={STATUS_BAR[status]} style={{ width: `${(n / statusTotal) * 100}%` }} />
                                            ))}
                                        </div>
                                    )}
                                    <ul className="space-y-3">
                                        {Object.entries(statusCounts).map(([status, n]) => {
                                            const meta = STATUS_META[status];
                                            return (
                                                <li key={status} className="flex items-center justify-between text-sm">
                                                    <span className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
                                                        <span className={`w-2.5 h-2.5 rounded-sm ${STATUS_BAR[status]}`} />
                                                        {meta.label}
                                                    </span>
                                                    <span className="tabular-nums text-gray-900 dark:text-white font-medium">
                                                        {n.toLocaleString()}
                                                        <span className="text-gray-400 font-normal ml-2 w-10 inline-block text-right">
                                                            {statusTotal ? `${Math.round((n / statusTotal) * 100)}%` : '0%'}
                                                        </span>
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </>
                            )}
                        </div>
                    </Card>
                </div>

                {/* pending orders */}
                <Card className="mb-6 overflow-hidden scroll-mt-28">
                    <span id="pending-orders" className="block relative -top-28" aria-hidden="true" />
                    <CardHeader
                        title={<span className="flex items-center gap-2">Orders awaiting action
                            {pendingOrders.length > 0 && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">{pendingOrders.length}</span>}
                        </span>}
                        subtitle="Approve to confirm the order and email the customer their invoice"
                        action={<ViewAll to="/dashboard/allOrders">All orders</ViewAll>}
                    />
                    {ordersLoading ? (
                        <div className="px-5 pb-5 space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                    ) : pendingOrders.length === 0 ? (
                        <div className="px-5 pb-6 text-sm text-gray-500 dark:text-gray-400">No pending orders right now - you&apos;re all caught up.</div>
                    ) : (
                        <>
                            <div className="hidden lg:block overflow-x-auto border-t border-gray-200 dark:border-gray-700">
                                <table className="w-full">
                                    <thead className="bg-gray-50 dark:bg-gray-900/40">
                                        <tr>
                                            <th className={th}>Order</th>
                                            <th className={th}>Customer</th>
                                            <th className={th}>Placed</th>
                                            <th className={`${th} text-right`}>Items</th>
                                            <th className={`${th} text-right`}>Total</th>
                                            <th className={`${th} text-right`}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {pendingOrders.map((order) => (
                                            <tr key={order._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                                                <td className={`${td} font-semibold text-gray-900 dark:text-white`}>{orderNumber(order)}</td>
                                                <td className={td}>
                                                    <p className="font-medium text-gray-900 dark:text-white">{order.data?.name}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{order.data?.phone}{order.data?.area ? ` · ${order.data.area === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}` : ''}</p>
                                                </td>
                                                <td className={`${td} text-gray-500 dark:text-gray-400`}>{formatOrderDate(order.date)}</td>
                                                <td className={`${td} text-right tabular-nums`}>{order.orderQuantity}</td>
                                                <td className={`${td} text-right font-semibold text-gray-900 dark:text-white tabular-nums`}>{money(order.totalAmount)}</td>
                                                <td className={`${td} text-right`}><div className="flex justify-end"><ActionButtons order={order} /></div></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="lg:hidden divide-y divide-gray-100 dark:divide-gray-700 border-t border-gray-200 dark:border-gray-700">
                                {pendingOrders.map((order) => (
                                    <div key={order._id} className="p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-gray-900 dark:text-white truncate">{orderNumber(order)} &middot; {order.data?.name}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{formatOrderDate(order.date)} &middot; {order.orderQuantity} item{order.orderQuantity === 1 ? '' : 's'}</p>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900 dark:text-white shrink-0 tabular-nums">{money(order.totalAmount)}</span>
                                        </div>
                                        <div className="mt-3"><ActionButtons order={order} full /></div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </Card>

                {/* recent orders + best sellers / low stock */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
                    <Card className="xl:col-span-2 overflow-hidden">
                        <CardHeader title="Recent orders" subtitle="The latest orders across all statuses" action={<ViewAll to="/dashboard/allOrders" />} />
                        {ordersLoading ? (
                            <div className="px-5 pb-5 space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                        ) : recentOrders.length === 0 ? (
                            <div className="px-5 pb-6 text-sm text-gray-500 dark:text-gray-400">No orders yet.</div>
                        ) : (
                            <div className="overflow-x-auto border-t border-gray-200 dark:border-gray-700">
                                <table className="w-full">
                                    <thead className="bg-gray-50 dark:bg-gray-900/40">
                                        <tr>
                                            <th className={th}>Order</th>
                                            <th className={th}>Customer</th>
                                            <th className={`${th} hidden md:table-cell`}>Placed</th>
                                            <th className={th}>Status</th>
                                            <th className={`${th} text-right`}>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {recentOrders.map((order) => (
                                            <tr key={order._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
                                                <td className={`${td} font-semibold text-gray-900 dark:text-white`}>{orderNumber(order)}</td>
                                                <td className={`${td} max-w-[160px] truncate`}>{order.data?.name}</td>
                                                <td className={`${td} hidden md:table-cell text-gray-500 dark:text-gray-400`}>{formatOrderDate(order.date)}</td>
                                                <td className={td}><StatusBadge status={order.status} /></td>
                                                <td className={`${td} text-right font-semibold text-gray-900 dark:text-white tabular-nums`}>{money(order.totalAmount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>

                    <div className="flex flex-col gap-4">
                        <Card>
                            <CardHeader title="Best sellers" subtitle="Copies delivered, all time" />
                            <div className="px-5 pb-4">
                                {ordersLoading ? (
                                    <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                                ) : topBooks.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 pb-2">No delivered orders yet.</p>
                                ) : (
                                    <ol className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {topBooks.map((book, i) => (
                                            <li key={book.id} className="flex items-center gap-3 py-2.5">
                                                <span className="w-5 text-xs font-semibold text-gray-400 tabular-nums">{i + 1}</span>
                                                {book.image
                                                    ? <img src={book.image} alt="" className="w-8 h-11 object-cover rounded bg-gray-100 dark:bg-gray-700 shrink-0" loading="lazy" />
                                                    : <div className="w-8 h-11 rounded bg-gray-100 dark:bg-gray-700 shrink-0" />}
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate capitalize">{book.name}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{book.author}</p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-white tabular-nums">{book.copies}</p>
                                                    <p className="text-[11px] text-gray-400">sold</p>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </Card>

                        <Card>
                            <CardHeader
                                title={<span className="flex items-center gap-2"><FiAlertTriangle className="text-amber-500" size={16} /> Low stock</span>}
                                subtitle={`${LOW_STOCK_THRESHOLD} copies or fewer`}
                                action={<ViewAll to="/dashboard/manageBooks">Manage</ViewAll>}
                            />
                            <div className="px-5 pb-4">
                                {booksLoading ? (
                                    <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
                                ) : lowStock.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 pb-2">Everything is well stocked.</p>
                                ) : (
                                    <>
                                        <ul className="divide-y divide-gray-100 dark:divide-gray-700 max-h-64 overflow-y-auto">
                                            {lowStock.slice(0, 8).map((book) => (
                                                <li key={book._id}>
                                                    <Link to={`/dashboard/updateBook/?id=${book._id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-blue-600">
                                                        <span className="text-sm text-gray-800 dark:text-gray-200 truncate capitalize">{book.name}</span>
                                                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums ${book.quantity === 0
                                                            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                                                            {book.quantity === 0 ? 'Out of stock' : `${book.quantity} left`}
                                                        </span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                        {lowStock.length > 8 && (
                                            <p className="text-xs text-gray-500 dark:text-gray-400 pt-2">+ {lowStock.length - 8} more</p>
                                        )}
                                    </>
                                )}
                            </div>
                        </Card>
                    </div>
                </div>

                {/* daily sales report */}
                <Card className="overflow-hidden">
                    <CardHeader
                        title="Daily sales report"
                        subtitle="Delivered orders per day - click a row or pick a date to look one up"
                        action={
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="px-3 py-1.5 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 outline-none"
                                    aria-label="Look up a date"
                                />
                                {selectedDate && (
                                    <button onClick={() => setSelectedDate('')} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Clear</button>
                                )}
                                <button
                                    onClick={handleDownloadCsv}
                                    disabled={dailyBreakdown.length === 0}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    <FiDownload size={14} /> Export CSV
                                </button>
                            </div>
                        }
                    />

                    {selectedDate && (
                        <div className="mx-5 mb-4 rounded-lg bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between text-sm">
                            <span className="text-gray-500 dark:text-gray-400">{format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'EEEE, d MMMM yyyy')}</span>
                            {selectedDayData ? (
                                <span className="font-semibold text-gray-900 dark:text-white tabular-nums">{selectedDayData.orders} order{selectedDayData.orders === 1 ? '' : 's'} &middot; {money(selectedDayData.revenue)}</span>
                            ) : (
                                <span className="text-gray-400">No delivered orders on this date</span>
                            )}
                        </div>
                    )}

                    {ordersLoading ? (
                        <div className="px-5 pb-5 space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
                    ) : dailyBreakdown.length === 0 ? (
                        <div className="px-5 pb-6 text-sm text-gray-500 dark:text-gray-400">No delivered orders yet.</div>
                    ) : (
                        <div className="overflow-y-auto max-h-96 border-t border-gray-200 dark:border-gray-700">
                            <table className="w-full">
                                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900">
                                    <tr>
                                        <th className={th}>Date</th>
                                        <th className={`${th} text-right`}>Orders</th>
                                        <th className={`${th} text-right`}>Revenue</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {dailyBreakdown.map((day) => (
                                        <tr
                                            key={day.date}
                                            onClick={() => setSelectedDate(day.date)}
                                            className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/40 ${selectedDate === day.date ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                                        >
                                            <td className={td}>{format(parse(day.date, 'yyyy-MM-dd', new Date()), 'EEE, d MMM yyyy')}</td>
                                            <td className={`${td} text-right tabular-nums`}>{day.orders}</td>
                                            <td className={`${td} text-right font-semibold text-gray-900 dark:text-white tabular-nums`}>{money(day.revenue)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
};

export default AdminHome;
