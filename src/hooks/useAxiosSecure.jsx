import axios from 'axios';
import useAuth from './useAuth';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../utils/api';



const axiosSecure = axios.create({
    baseURL: API_BASE,
});

const useAxiosSecure = () => {
    const navigate = useNavigate();
    const { logOut } = useAuth()

    // request interceptor to add authorization header for every secure call to teh api
    axiosSecure.interceptors.request.use(function (config) {
        const token = localStorage.getItem('access-token')
        // console.log('request stopped by interceptors', token)
        config.headers.authorization = `Bearer ${token}`;
        return config;
    }, function (error) {
        // Do something with request error
        return Promise.reject(error);
    });


    // intercepts 401 and 403 status
    axiosSecure.interceptors.response.use(function (response) {
        return response;
    }, async (error) => {
        // error.response is undefined for anything that never got an HTTP
        // response at all (offline, timeout, CORS, DNS failure, a cold
        // server) - reading .status off it unconditionally threw a fresh
        // TypeError in exactly those cases, masking the real error and
        // breaking the promise chain for every caller of axiosSecure
        const status = error.response?.status;
        // only 401 (missing/expired login) means "logged out". A 403 just
        // means "not allowed to do this" (e.g. a non-admin opening an admin
        // page) - logging the user out for that sent them back to the login
        // page right after signing in.
        if (status === 401 && localStorage.getItem('access-token')) {
            await logOut();
            navigate('/login');
        }
        return Promise.reject(error);
    })


    return [axiosSecure]
};

export default useAxiosSecure;

// useEffect(() => {
//     axiosSecure.interceptors.request.use((config) => {
//         const token = localStorage.getItem('access-token');
//         if (token) {
//             config.headers.Authorization = `Bearer ${token}`
//         }
//         return config;
//     });
//     axiosSecure.interceptors.response.use((response) => response, async (error) => {

//         if (error.response && (error.response.status === 401 || error.response.status === 403)) {
//             await logOut();
//             navigate('/login')
//         }
//         return Promise.reject(error)

//     })
// }, [logOut, navigate])