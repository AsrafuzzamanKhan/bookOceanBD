import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";

const useAdmin = () => {
    const { user, loading } = useAuth()
    const [axiosSecure] = useAxiosSecure();
    // use axios secure with react query 
    // only ask the server once someone is signed in - asking with no user
    // got a 401, which the axiosSecure interceptor treats as "logged out"
    // and redirects to /login, even on the public home page
    const hasUser = !!user?.email
    const { data: isAdmin, isPending } = useQuery({
        queryKey: ['isAdmin', user?.email],
        enabled: !loading && hasUser,
        queryFn: async () => {
            const res = await axiosSecure.get(`/users/admin/${user?.email}`);
            // console.log('is admin respond', res);
            return res.data?.admin
        }
    })
    // a disabled query stays "pending" forever, so with no user we're
    // simply done loading (and not an admin)
    const isAdminLoading = loading || (hasUser && isPending)
    return [hasUser ? isAdmin : false, isAdminLoading]
};

export default useAdmin;