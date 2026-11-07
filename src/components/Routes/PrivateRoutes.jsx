import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import DashboardLoading from "../Shared/DashboardLoading/DashboardLoading";


const PrivateRoutes = ({ children }) => {
    const { user, loading } = useAuth()
    const location = useLocation()
    if (loading) {
        return <DashboardLoading fullScreen />
    }
    if (user) {
        return children
    }
    return <Navigate to='/login' state={{ from: location }} replace></Navigate>
};

export default PrivateRoutes;