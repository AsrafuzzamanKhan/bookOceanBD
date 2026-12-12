import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
    FiChevronDown, FiFileText, FiGrid, FiLogIn, FiLogOut, FiMenu, FiShoppingBag, FiUser,
} from "react-icons/fi";
import SearchForm from "../../SearchForm/SearchForm";
import CategoryNavMobile from "../../CategoryNavMobile/CategoryNavMobile";
import Cart from "../../Cart/Cart";
import { AuthContext } from "../../../providers/AuthProvider/AuthProvider";
import useCart from "../../../hooks/useCart";
import useCategories from "../../../hooks/useCategories";
import { CartContext } from "../../../providers/CartProvider/CartProvider";
import useAdmin from "../../../hooks/useAdmin";
import logoSvg from '../../../assets/logo/navlogo.png'
import { showSuccessToast } from "../../../utils/toast";
import NotificationBell from "../NotificationBell/NotificationBell";
import ThemeToggle from "../ThemeToggle/ThemeToggle";

// how many categories get their own link in the desktop category row
// (the rest are in the "All categories" menu)
const TOP_CATEGORIES = 5;

const iconBtn = "relative flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10";

const Header = () => {
    const { user, logOut } = useContext(AuthContext)
    const [menuOpen, setMenuOpen] = useState(false);
    const { isOpen, setIsOpen } = useContext(CartContext);
    const navigate = useNavigate()
    const location = useLocation()
    const [cart] = useCart()
    const [isAdmin] = useAdmin()
    const { categories, total } = useCategories()
    const cartCount = cart?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0

    // The header is fixed, so pages need to start below it. Publish its real
    // height as --header-h (used by the .pt-header class and the sticky
    // category sidebar) instead of every page guessing a padding value.
    const headerRef = useRef(null);
    useLayoutEffect(() => {
        const el = headerRef.current;
        if (!el) return;
        const update = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // close the phone menu whenever the page changes
    useEffect(() => { setMenuOpen(false); }, [location.pathname]);

    // Escape closes whichever drawer is open (cart / phone menu)
    useEffect(() => {
        if (!isOpen && !menuOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                setMenuOpen(false);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [isOpen, menuOpen, setIsOpen]);

    const handleLogOut = () => {
        logOut()
            .then(() => {
                showSuccessToast("You have successfully logged out");
                navigate('/')
            })
            .catch((error) => console.error(error));
    }

    const topCategories = categories.slice(0, TOP_CATEGORIES);
    const catLink = ({ isActive }) =>
        `relative h-full flex items-center px-3 text-sm whitespace-nowrap ${isActive
            ? 'text-white after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-blue-400'
            : 'text-gray-300 hover:text-white'}`;
    const firstName = (user?.displayName || '').split(' ')[0];

    return (
        <>
            <header ref={headerRef} className="fixed top-0 inset-x-0 z-40 bg-black text-white">
                {/* main bar */}
                <div className="container mx-auto px-3 lg:px-4 2xl:px-0">
                    <div className="h-16 flex items-center gap-3 lg:gap-6">
                        <div className="flex items-center gap-3 lg:flex-1 min-w-0">
                        <button
                            onClick={() => setMenuOpen(true)}
                            aria-label="Open menu"
                            aria-expanded={menuOpen}
                            className={`${iconBtn} lg:hidden -ml-1.5`}
                        >
                            <FiMenu size={22} />
                        </button>

                        <Link to="/" className="w-[140px] md:w-[190px] shrink-0" aria-label="Book Ocean BD home">
                            <img src={logoSvg} alt="Book Ocean BD" />
                        </Link>
                        </div>

                        <div className="hidden lg:block w-full max-w-xl">
                            <SearchForm />
                        </div>

                        <div className="ml-auto lg:ml-0 lg:flex-1 flex items-center justify-end gap-0.5 md:gap-1 shrink-0">
                            {/* account */}
                            <div className="dropdown dropdown-end">
                                <div tabIndex={0} role="button" aria-label="Account menu" title={user?.email ? (firstName ? `Hello, ${firstName}` : 'Account') : 'Sign in'} className={`${iconBtn} cursor-pointer`}>
                                    <span className="w-8 h-8 rounded-full overflow-hidden bg-gray-800 flex items-center justify-center">
                                        {user?.photoURL
                                            ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                            : <FiUser size={17} />}
                                    </span>
                                </div>
                                <div tabIndex={0} className="dropdown-content z-50 mt-3 w-64 rounded-xl shadow-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200">
                                    {user?.email ? (
                                        <>
                                            <div className="flex items-center gap-3 p-4 border-b border-gray-100 dark:border-gray-700">
                                                <span className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex items-center justify-center shrink-0 font-semibold">
                                                    {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" /> : (user.displayName || user.email).charAt(0).toUpperCase()}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-900 dark:text-white truncate">{user.displayName || 'Welcome back'}</p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
                                                </div>
                                            </div>
                                            <ul className="py-1.5 text-sm">
                                                {isAdmin && (
                                                    <li><Link to="/dashboard/adminhome" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiGrid size={16} /> Admin dashboard</Link></li>
                                                )}
                                                <li><Link to="/dashboard/orderHistory" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiFileText size={16} /> My orders</Link></li>
                                                <li><Link to="/dashboard/myProfile" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiUser size={16} /> My profile</Link></li>
                                            </ul>
                                            <div className="border-t border-gray-100 dark:border-gray-700 py-1.5">
                                                <button onClick={handleLogOut} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                                                    <FiLogOut size={16} /> Log out
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="p-4">
                                            <p className="font-semibold text-gray-900 dark:text-white">Welcome to Book Ocean BD</p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">Sign in to track orders and keep your cart.</p>
                                            <Link to="/login" className="flex items-center justify-center gap-2 h-10 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold">
                                                <FiLogIn size={16} /> Sign in
                                            </Link>
                                            <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-3">
                                                New here? <Link to="/signup" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">Create an account</Link>
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <ThemeToggle />
                            {user?.email && <NotificationBell />}

                            {/* cart */}
                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
                                className={iconBtn}
                            >
                                <span className="relative">
                                    <FiShoppingBag size={20} />
                                    <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-brand text-white text-[11px] font-bold ring-2 ring-black">
                                        {cartCount}
                                    </span>
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* search (phones and tablets) */}
                    <div className="lg:hidden pb-3">
                        <SearchForm />
                    </div>
                </div>

                {/* category row (desktop) */}
                <div className="hidden lg:block border-t border-white/5">
                    <nav aria-label="Popular categories" className="container mx-auto px-4 2xl:px-0 h-10 flex items-center">
                        <div className="dropdown h-full">
                            <div tabIndex={0} role="button" className="h-full flex items-center gap-2 pr-3 mr-2 text-sm font-medium text-gray-200 cursor-pointer hover:text-white">
                                <FiGrid /> All categories <FiChevronDown size={14} />
                            </div>
                            <div tabIndex={0} className="dropdown-content z-50 mt-1 w-[560px] rounded-xl shadow-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3">
                                <div className="grid grid-cols-3 gap-0.5">
                                    <Link to="/books" className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700">
                                        All books <span className="text-xs font-normal text-gray-400">{total || ''}</span>
                                    </Link>
                                    {categories.map(({ slug, label, count }) => (
                                        <Link key={slug} to={`/books/${slug}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700">
                                            <span className="truncate">{label}</span> <span className="text-xs text-gray-400 shrink-0">{count}</span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <NavLink to="/books" end className={catLink}>All books</NavLink>
                        {topCategories.map(({ slug, label }) => (
                            <NavLink key={slug} to={`/books/${slug}`} className={catLink}>{label}</NavLink>
                        ))}
                    </nav>
                </div>
            </header>

            {/* phone menu: backdrop + panel. inert while closed: the panel is
                only slid off-screen, so without this keyboard/screen-reader
                users would still tab through every hidden link */}
            <div
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
                className={`lg:hidden fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />
            <div
                {...(!menuOpen && { inert: '' })}
                aria-hidden={!menuOpen}
                role="dialog"
                aria-label="Menu"
                className={`lg:hidden fixed top-0 bottom-0 left-0 z-50 w-[85%] max-w-sm shadow-2xl transition-transform duration-300 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                <CategoryNavMobile onClose={() => setMenuOpen(false)} user={user} isAdmin={!!isAdmin} onLogOut={handleLogOut} />
            </div>

            {/* cart: backdrop + panel. No explicit height on purpose - top-0 +
                bottom-0 sizes it to the real visible viewport on phones
                (100vh doesn't shrink for the browser's address bar). */}
            <div
                onClick={() => setIsOpen(false)}
                aria-hidden="true"
                className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />
            <div
                {...(!isOpen && { inert: '' })}
                aria-hidden={!isOpen}
                role="dialog"
                aria-label="Shopping cart"
                className={`fixed top-0 bottom-0 right-0 z-50 w-full max-w-[420px] bg-white dark:bg-gray-900 shadow-2xl transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <Cart />
            </div>
        </>
    );
};

export default Header;
