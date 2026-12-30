import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import useAdmin from "../../../hooks/useAdmin";
import useAuth from "../../../hooks/useAuth";
import usePendingOrders from "../../../hooks/usePendingOrders";
import { showSuccessToast, showErrorToast } from "../../../utils/toast";
import NotificationBell from "../../Shared/NotificationBell/NotificationBell";
import ThemeToggle from "../../Shared/ThemeToggle/ThemeToggle";
import {
    FiBell, FiBookOpen, FiChevronDown, FiCopy, FiEdit3, FiClock, FiCreditCard, FiExternalLink, FiFileText, FiGrid, FiImage, FiLayers,
    FiLogOut, FiMenu, FiPackage, FiPlusSquare, FiSettings, FiShoppingBag, FiUser, FiUsers, FiX,
} from "react-icons/fi";
import logoSvg from '../../../assets/logo/navlogo.png'

// Sidebar menus. `badge: 'pending'` shows the live pending-order count.
const ADMIN_MENU = [
    {
        heading: 'Overview',
        items: [
            { to: '/dashboard/adminhome', label: 'Dashboard', icon: FiGrid },
            { to: '/dashboard/allOrders', label: 'All Orders', icon: FiShoppingBag, badge: 'pending' },
            { to: '/dashboard/preorders', label: 'Pre-orders', icon: FiPackage },
            { to: '/dashboard/preorderGroups', label: 'Pre-orders by book', icon: FiCopy },
            { to: '/dashboard/preorderPayments', label: 'Payments to check', icon: FiCreditCard },
            { to: '/dashboard/preorderSettings', label: 'Pre-order settings', icon: FiSettings },
        ],
    },
    {
        heading: 'Catalogue',
        items: [
            { to: '/dashboard/addBook', label: 'Add Book', icon: FiPlusSquare },
            { to: '/dashboard/manageBooks', label: 'Manage Books', icon: FiBookOpen },
            { to: '/dashboard/bookDrafts', label: 'Book drafts', icon: FiEdit3 },
            { to: '/dashboard/backInStock', label: 'Back in stock', icon: FiBell },
            { to: '/dashboard/addBanner', label: 'Add Banner', icon: FiImage },
            { to: '/dashboard/manageBanner', label: 'Manage Banners', icon: FiLayers },
        ],
    },
    {
        heading: 'People',
        items: [
            { to: '/dashboard/allUsers', label: 'All Users', icon: FiUsers },
            { to: '/dashboard/myProfile', label: 'My Profile', icon: FiUser },
        ],
    },
];

// profile before order history - the account overview is the natural
// landing point, orders are a sub-page from there
const CUSTOMER_MENU = [
    {
        heading: 'My account',
        items: [
            { to: '/dashboard/myProfile', label: 'My Profile', icon: FiUser },
            { to: '/dashboard/orderHistory', label: 'Order History', icon: FiFileText },
            { to: '/dashboard/myPreorders', label: 'My pre-orders', icon: FiPackage },
        ],
    },
];

const Avatar = ({ user, size = 'w-8 h-8' }) => (
    <span className={`${size} rounded-full overflow-hidden bg-gray-700 text-white flex items-center justify-center shrink-0`}>
        {user?.photoURL
            ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            : <span className="text-sm font-semibold">{(user?.displayName || user?.email || '?').charAt(0).toUpperCase()}</span>}
    </span>
);
Avatar.propTypes = { user: PropTypes.object, size: PropTypes.string };

const DashboardLayout = () => {
    const [isAdmin, isAdminLoading] = useAdmin()
    const { user, logOut } = useAuth()
    const { pendingCount } = usePendingOrders()
    const navigate = useNavigate()
    const [drawerOpen, setDrawerOpen] = useState(false)
    const closeDrawer = () => setDrawerOpen(false)

    const handleLogOut = () => {
        closeDrawer()
        logOut()
            .then(() => {
                showSuccessToast('You have successfully logged out')
                navigate('/')
            })
            .catch((err) => showErrorToast('Could not log out', err.message))
    }

    const menu = isAdmin ? ADMIN_MENU : CUSTOMER_MENU
    const linkClass = ({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${isActive
            ? 'bg-white/10 text-white'
            : 'text-gray-400 hover:text-white hover:bg-white/5'}`

    return (
        <div className="drawer">
            <input
                id="my-drawer-3"
                type="checkbox"
                className="drawer-toggle"
                checked={drawerOpen}
                onChange={(e) => setDrawerOpen(e.target.checked)}
            />
            <div className="drawer-content flex flex-col">
                {/* Navbar - same positioning as before (fixed on phones and
                    very wide screens, in-flow in between), since every
                    dashboard page's top padding is built around it */}
                <header className="w-full navbar bg-black text-white min-h-[64px] py-2 lg:py-3 px-3 md:px-5 fixed xl:fixed top-0 z-40 lg:relative lg:mb-[30px] border-b border-white/10 gap-2">
                    <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
                        <label htmlFor="my-drawer-3" className="w-11 h-11 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer shrink-0">
                            <FiMenu size={20} aria-hidden="true" /><span className="sr-only">Open menu</span>
                        </label>
                        <Link to={isAdmin ? '/dashboard/adminhome' : '/'} className="w-[140px] md:w-[180px] shrink-0">
                            <img src={logoSvg} alt="Book Ocean BD" />
                        </Link>
                        {isAdmin && (
                            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-semibold uppercase tracking-wider text-gray-300">
                                Admin
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1 md:gap-2 shrink-0">
                        {isAdmin && pendingCount > 0 && (
                            <Link
                                to="/dashboard/allOrders"
                                className="inline-flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-lg bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 text-sm font-semibold"
                                title={`${pendingCount} pending order${pendingCount === 1 ? '' : 's'}`}
                            >
                                <FiClock size={15} />
                                <span>{pendingCount}</span>
                                <span className="hidden md:inline">pending</span>
                            </Link>
                        )}
                        <Link to="/" className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/10">
                            <FiExternalLink size={15} /> View store
                        </Link>
                        <ThemeToggle />
                        {user?.email && <NotificationBell />}

                        {/* account menu */}
                        <div className="dropdown dropdown-end">
                            <label tabIndex={0} className="flex items-center gap-2 pl-1 pr-1 md:pr-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer">
                                <Avatar user={user} />
                                <span className="hidden md:block text-left leading-tight max-w-[140px]">
                                    <span className="block text-sm font-medium truncate">{user?.displayName || 'Account'}</span>
                                    <span className="block text-[11px] text-gray-400">{isAdmin ? 'Administrator' : 'Customer'}</span>
                                </span>
                                <FiChevronDown size={14} className="hidden md:block text-gray-400" />
                            </label>
                            <div tabIndex={0} className="dropdown-content z-50 mt-3 w-64 rounded-xl shadow-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200">
                                <div className="flex items-center gap-3 p-4 border-b border-gray-100 dark:border-gray-700">
                                    <Avatar user={user} size="w-10 h-10" />
                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-900 dark:text-white truncate">{user?.displayName || 'Welcome'}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                                    </div>
                                </div>
                                <ul className="py-1.5 text-sm">
                                    <li><Link to="/dashboard/myProfile" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiUser size={16} /> My profile</Link></li>
                                    <li><Link to="/" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiExternalLink size={16} /> View store</Link></li>
                                </ul>
                                <div className="border-t border-gray-100 dark:border-gray-700 py-1.5">
                                    <button onClick={handleLogOut} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                                        <FiLogOut size={16} /> Log out
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page content here */}
                <Outlet></Outlet>
            </div>

            {/* sidebar */}
            <div className="drawer-side z-50">
                <label htmlFor="my-drawer-3" className="drawer-overlay"><span className="sr-only">Close menu</span></label>
                <aside className="w-72 min-h-full bg-gray-950 text-white flex flex-col border-r border-white/10">
                    <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
                        <Link to="/" onClick={closeDrawer} className="w-[150px]"><img src={logoSvg} alt="Book Ocean BD" /></Link>
                        <button onClick={closeDrawer} aria-label="Close menu" className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-gray-400 hover:text-white">
                            <FiX size={18} />
                        </button>
                    </div>

                    <nav className="flex-1 overflow-y-auto px-3 py-4">
                        {isAdminLoading ? (
                            // placeholder rows until we know which menu to show
                            <div className="flex flex-col gap-2 animate-pulse" aria-hidden="true">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                                        <div className="w-5 h-5 rounded bg-gray-800" />
                                        <div className="h-3.5 w-32 rounded bg-gray-800" />
                                    </div>
                                ))}
                            </div>
                        ) : menu.map((group) => (
                            <div key={group.heading} className="mb-5">
                                <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500">{group.heading}</p>
                                <ul className="flex flex-col gap-0.5">
                                    {group.items.map(({ to, label, icon: Icon, badge }) => (
                                        <li key={to}>
                                            <NavLink to={to} onClick={closeDrawer} className={linkClass}>
                                                <Icon size={18} className="shrink-0" />
                                                <span className="flex-1">{label}</span>
                                                {badge === 'pending' && pendingCount > 0 && (
                                                    <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-gray-900 text-xs font-bold flex items-center justify-center">
                                                        {pendingCount}
                                                    </span>
                                                )}
                                            </NavLink>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </nav>

                    {/* account + logout */}
                    <div className="border-t border-white/10 p-3">
                        <div className="flex items-center gap-3 px-2 py-2 mb-1">
                            <Avatar user={user} size="w-9 h-9" />
                            <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{user?.displayName || 'Account'}</p>
                                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                            </div>
                        </div>
                        <Link to="/" onClick={closeDrawer} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5">
                            <FiExternalLink size={18} /> View store
                        </Link>
                        <button onClick={handleLogOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10">
                            <FiLogOut size={18} /> Log out
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default DashboardLayout;
