import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from './useAxiosSecure';
import useAuth from './useAuth';
import useAdmin from './useAdmin';

// Pending (not yet approved/canceled) orders for the admin navbar/sidebar
// badges. Shares its cache key with AdminHome's order list, so both always
// show the same numbers and the orders are only downloaded once. Re-checks
// every minute so a new order shows up without a page reload.
const usePendingOrders = () => {
    const { user, loading } = useAuth();
    const [isAdmin] = useAdmin();
    const [axiosSecure] = useAxiosSecure();

    const { data: orders = [] } = useQuery({
        queryKey: ['adminHomeRecentOrders'],
        enabled: !loading && !!user?.email && !!isAdmin,
        refetchInterval: 60 * 1000,
        queryFn: async () => (await axiosSecure.get('/allOrders')).data,
    });

    const pending = orders.filter((o) => o.status === 'pending');
    return { pendingOrders: pending, pendingCount: pending.length };
};

export default usePendingOrders;
