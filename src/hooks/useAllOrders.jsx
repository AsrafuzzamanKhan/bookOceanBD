import { useQuery } from '@tanstack/react-query'

import useAxiosSecure from './useAxiosSecure';
import useAuth from './useAuth';


const useAllOrders = () => {
    const { user, loading } = useAuth()
    const [axiosSecure] = useAxiosSecure()
    const { data: allOrder = [], refetch, isLoading } = useQuery({
        queryKey: ['allOrder'],
        enabled: !loading && !!user?.email,

        queryFn: async () => {
            const res = await axiosSecure(`/allOrders`)
            return res.data;
            // return res.json();
        },
    })
    return [allOrder, refetch, isLoading]
};

export default useAllOrders;