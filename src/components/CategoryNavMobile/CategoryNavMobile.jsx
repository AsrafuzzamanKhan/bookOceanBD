import { Link, NavLink } from "react-router-dom";
import PropTypes from "prop-types";
import { FiBookOpen, FiChevronRight, FiFileText, FiGrid, FiLogIn, FiLogOut, FiMessageCircle, FiPackage, FiPhone, FiX } from "react-icons/fi";
import useCategories from "../../hooks/useCategories";
import logo from "../../assets/logo/navlogo.png";
import useTheme from "../../hooks/useTheme";
import { FiMonitor, FiMoon, FiSun } from "react-icons/fi";

const THEMES = [
    { value: "light", label: "Light", icon: FiSun },
    { value: "dark", label: "Dark", icon: FiMoon },
    { value: "system", label: "System", icon: FiMonitor },
];

// Phone menu (slides in from the left; opened from the navbar's menu button).
const CategoryNavMobile = ({ onClose, user, isAdmin, onLogOut }) => {
    const { categories, total } = useCategories();
    const { theme, setTheme } = useTheme();
    const close = () => onClose();

    const row = ({ isActive }) =>
        `flex items-center justify-between gap-3 px-3 min-h-[44px] rounded-lg text-[15px] ${isActive
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold'
            : 'text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

    return (
        <nav aria-label="Menu" className="w-full h-full flex flex-col bg-white dark:bg-gray-900">
            {/* header */}
            <div className="flex items-center justify-between gap-3 px-4 h-16 bg-black shrink-0">
                <Link to="/" onClick={close} className="w-[150px]"><img src={logo} alt="Book Ocean BD" /></Link>
                <button onClick={close} aria-label="Close menu" className="w-11 h-11 flex items-center justify-center rounded-full text-white hover:bg-white/10">
                    <FiX size={22} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto">
                {/* account */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                    {user?.email ? (
                        <div className="flex items-center gap-3">
                            <span className="w-11 h-11 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200 font-semibold shrink-0">
                                {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" /> : (user.displayName || user.email).charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                                <p className="font-semibold text-gray-900 dark:text-white truncate">{user.displayName || 'Welcome back'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                            </div>
                        </div>
                    ) : (
                        <Link to="/login" onClick={close} className="flex items-center justify-center gap-2 h-11 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold">
                            <FiLogIn /> Sign in or create account
                        </Link>
                    )}
                    {user?.email && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <Link to={isAdmin ? '/dashboard/adminhome' : '/dashboard/orderHistory'} onClick={close} className="flex items-center justify-center gap-2 h-11 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-800 dark:text-gray-200">
                                {isAdmin ? <><FiGrid /> Dashboard</> : <><FiFileText /> My orders</>}
                            </Link>
                            <button onClick={() => { close(); onLogOut(); }} className="flex items-center justify-center gap-2 h-11 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium text-red-600 dark:text-red-400">
                                <FiLogOut /> Log out
                            </button>
                        </div>
                    )}
                </div>

                {/* shop */}
                <div className="p-3">
                    <NavLink to="/books" end onClick={close} className={row}>
                        <span className="flex items-center gap-3"><FiBookOpen className="text-gray-400" /> All books</span>
                        <span className="text-xs text-gray-400">{total || ''}</span>
                    </NavLink>
                    <NavLink to="/pre-order" onClick={close} className={row}>
                        <span className="flex items-center gap-3"><FiPackage className="text-gray-400" /> Pre-order a book</span>
                    </NavLink>
                    <p className="px-3 pt-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Categories</p>
                    <ul className="flex flex-col gap-0.5">
                        {categories.map(({ slug, label, count }) => (
                            <li key={slug}>
                                <NavLink to={`/books/${slug}`} onClick={close} className={row}>
                                    <span className="truncate">{label}</span>
                                    <span className="flex items-center gap-1 text-xs text-gray-400 shrink-0">{count} <FiChevronRight /></span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* theme - the header has no room for this switch on phones */}
            <div className="shrink-0 border-t border-gray-100 dark:border-gray-800 px-3 pt-3">
                <p id="menu-theme-label" className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">Theme</p>
                <div role="radiogroup" aria-labelledby="menu-theme-label" className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                    {THEMES.map(({ value, label, icon: Icon }) => (
                        <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={theme === value}
                            onClick={() => setTheme(value)}
                            className={`h-11 flex items-center justify-center gap-1.5 rounded-md text-sm font-medium ${theme === value ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-700 dark:text-gray-300'}`}
                        >
                            <Icon size={15} aria-hidden="true" /> {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* help */}
            <div className="shrink-0 border-t border-gray-100 dark:border-gray-800 p-3 grid grid-cols-2 gap-2">
                <a href="tel:+8801568175528" className="flex items-center justify-center gap-2 h-11 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm font-medium text-gray-800 dark:text-gray-200">
                    <FiPhone /> Call us
                </a>
                <a href="https://m.me/bookoceanbd" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 h-11 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm font-medium text-gray-800 dark:text-gray-200">
                    <FiMessageCircle /> Messenger
                </a>
            </div>
        </nav>
    );
};

CategoryNavMobile.propTypes = {
    onClose: PropTypes.func.isRequired,
    user: PropTypes.object,
    isAdmin: PropTypes.bool,
    onLogOut: PropTypes.func,
};

export default CategoryNavMobile;
