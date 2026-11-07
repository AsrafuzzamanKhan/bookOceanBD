import PropTypes from 'prop-types';
import logo from '../../../assets/logo/navlogo.png';

// Loading placeholder for the dashboard, shaped like a dashboard page
// (title, stat cards, table) so the screen doesn't jump when the real
// page appears.
//
// fullScreen: used before the dashboard layout itself exists (while the
// login is being checked) - draws the same black top bar so the layout
// doesn't shift when the real dashboard replaces it.
const Bar = ({ className = '' }) => (
    <div className={`rounded bg-gray-200 dark:bg-gray-700 ${className}`} />
);
Bar.propTypes = { className: PropTypes.string };

const DashboardSkeleton = () => (
    <div className="container mx-auto px-4 pt-24 lg:pt-2 pb-12 animate-pulse" role="status" aria-label="Loading dashboard">
        {/* page title */}
        <Bar className="h-7 w-48 mb-2" />
        <Bar className="h-4 w-72 max-w-full mb-8" />

        {/* stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5">
                    <Bar className="h-9 w-9 rounded-lg mb-4" />
                    <Bar className="h-6 w-20 mb-2" />
                    <Bar className="h-3 w-24" />
                </div>
            ))}
        </div>

        {/* table */}
        <div className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                <Bar className="h-5 w-40" />
            </div>
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-4 border-b last:border-b-0 border-gray-100 dark:border-gray-700">
                    <Bar className="h-10 w-10 rounded-lg shrink-0" />
                    <div className="flex-1 min-w-0">
                        <Bar className="h-3.5 w-1/2 mb-2" />
                        <Bar className="h-3 w-1/3" />
                    </div>
                    <Bar className="hidden sm:block h-6 w-20 rounded-full" />
                    <Bar className="h-8 w-16 rounded-lg" />
                </div>
            ))}
        </div>
        <span className="sr-only">Loading...</span>
    </div>
);

const DashboardLoading = ({ fullScreen = false }) => {
    if (!fullScreen) return <DashboardSkeleton />;
    return (
        <div className="min-h-screen bg-white dark:bg-gray-950">
            <div className="w-full bg-black py-3 lg:py-4 px-2 fixed lg:relative top-0 z-40 lg:mb-[30px] flex items-center min-h-[64px]">
                <div className="w-12 h-12 rounded-lg bg-slate-800" />
                <div className="flex-1 px-2">
                    <img src={logo} alt="Book Ocean BD" className="mx-auto w-64" />
                </div>
            </div>
            <DashboardSkeleton />
        </div>
    );
};

DashboardLoading.propTypes = { fullScreen: PropTypes.bool };

export default DashboardLoading;
