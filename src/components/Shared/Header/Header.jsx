import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { FiArrowLeft, FiChevronDown, FiFileText, FiGrid, FiLogIn, FiLogOut, FiMapPin, FiMenu, FiPackage, FiPhone, FiShoppingCart, FiUser } from 'react-icons/fi';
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

// how many categories get their own link in the shop strip
// (all of them are in the "All" menu)
const TOP_CATEGORIES = 5;

// two-line text buttons in the main bar ("Hello, Asif / Account & Orders")
const blockBtn = "relative flex items-center min-h-[44px] min-w-[44px] justify-center sm:justify-start px-2 rounded border border-transparent hover:border-white/60 text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400";
const stripLink = "shrink-0 inline-flex items-center h-11 px-2.5 rounded border border-transparent hover:border-white/60 text-[13px] text-white whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400";

// Sale strip wording by date (the visitor's own clock):
//   1-31 December -> "Year End Sale"
//   1-10 January  -> "New Year Sale"
//   any other day -> "Sale"
// The discount range is the same all year.
const saleBannerText = (now = new Date()) => {
    const month = now.getMonth(); // 0 = January
    const day = now.getDate();
    const title = month === 11 ? 'Year End Sale' : (month === 0 && day <= 10) ? 'New Year Sale' : 'Sale';
    return { title, detail: 'Up to 30% off books' };
};

// simple: the stripped-down checkout header - logo, "Back to cart" and a
// help phone number only, so nothing pulls the customer away mid-order.
// The cart drawer below still renders, so "Back to cart" can open it.
const Header = ({ simple = false }) => {
    const { user, logOut } = useContext(AuthContext)
    const [menuOpen, setMenuOpen] = useState(false);
    const { isOpen, setIsOpen } = useContext(CartContext);
    const navigate = useNavigate()
    const location = useLocation()
    const [cart] = useCart()
    const [isAdmin] = useAdmin()
    const { categories } = useCategories()
    const cartCount = cart?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0

    // The header is fixed, so pages need to start below it. Publish its real
    // height as --header-h (used by the .pt-header class and the sticky
    // category sidebar) instead of every page guessing a padding value.
    const headerRef = useRef(null);
    // Once the page is scrolled, the sale banner folds away (animated) so the
    // fixed header takes less room; logo, search, cart and the category row stay.
    const [scrolled, setScrolled] = useState(false);
    const scrolledRef = useRef(false);
    useEffect(() => {
        if (simple) return;
        const onScroll = () => {
            // hysteresis so it doesn't flicker around one exact position
            const y = window.scrollY;
            const next = scrolledRef.current ? y > 24 : y > 96;
            if (next !== scrolledRef.current) {
                scrolledRef.current = next;
                setScrolled(next);
            }
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [simple]);
    // Two heights are published:
    //  --header-h     the full header (banner open): page padding, so the
    //                 layout never jumps when the banner folds away;
    //  --header-h-now what is on screen right now: sticky things (category
    //                 sidebar, book cover) sit directly under it. The
    //                 ResizeObserver fires every frame of the fold animation,
    //                 so they slide along with the header.
    const bannerRef = useRef(null);
    useLayoutEffect(() => {
        const el = headerRef.current;
        if (!el) return;
        const root = document.documentElement.style;
        const update = () => {
            const now = el.offsetHeight;
            const wrap = bannerRef.current;
            const full = wrap ? now - wrap.offsetHeight + (wrap.firstElementChild?.firstElementChild?.offsetHeight || 0) : now;
            root.setProperty('--header-h', `${full}px`);
            root.setProperty('--header-h-now', `${now}px`);
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, [simple]);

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
    // strip links get a thin outline on hover, like a shop's department bar
    const catLink = ({ isActive }) =>
        `${stripLink} relative ${isActive ? 'after:absolute after:inset-x-2.5 after:bottom-1 after:h-0.5 after:bg-blue-400' : ''}`;
    const firstName = (user?.displayName || '').split(' ')[0];

    return (
        <>
            <header ref={headerRef} className="fixed top-0 inset-x-0 z-40 bg-black text-white">
                {simple ? (
                <div className="max-w-6xl mx-auto px-4 sm:px-6">
                    <div className="h-16 flex items-center justify-between gap-2">
                        <Link to="/" className="w-[150px] sm:w-[180px] md:w-[190px] lg:w-[170px] h-11 flex items-center shrink-0 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400" aria-label="Book Ocean BD home">
                            <img src={logoSvg} alt="Book Ocean BD" />
                        </Link>
                        <div className="flex items-center gap-1 sm:gap-2">
                            <a
                                href="tel:+8801568175528"
                                aria-label="Need help? Call 01568175528"
                                className="inline-flex items-center gap-2 h-11 px-3 rounded-lg text-sm text-gray-200 hover:text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
                            >
                                <FiPhone size={16} aria-hidden="true" />
                                <span className="hidden sm:inline">01568175528</span>
                            </a>
                            <button
                                type="button"
                                onClick={() => setIsOpen(true)}
                                className="inline-flex items-center gap-2 h-11 px-3 rounded-lg text-sm font-medium text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
                            >
                                <FiArrowLeft size={16} aria-hidden="true" /> Back to cart
                            </button>
                        </div>
                    </div>
                </div>
                ) : (<>
                {/* sale announcement - light gradient strip; the wording follows
                    the date (see saleBannerText above). It sits inside the fixed
                    header, so the measured --header-h grows with it. */}
                <div
                    ref={bannerRef}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${scrolled ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`}
                    {...(scrolled ? { inert: '', 'aria-hidden': true } : {})}
                >
                <div className="min-h-0 overflow-hidden">
                <Link
                    to="/books"
                    className="flex items-center justify-center min-h-[32px] py-1 bg-gradient-to-r from-amber-50 via-rose-50 to-sky-50 dark:from-amber-950/60 dark:via-rose-950/50 dark:to-sky-950/60 text-gray-900 dark:text-gray-100 text-center text-xs sm:text-[13px] font-medium px-3 border-b border-amber-100 dark:border-white/10 hover:from-amber-100 hover:via-rose-100 hover:to-sky-100 dark:hover:from-amber-900/60 dark:hover:to-sky-900/60 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
                >
                    <span>
                        <span className="font-bold text-rose-800 dark:text-rose-300">{saleBannerText().title}</span>
                        <span className="mx-1.5 text-gray-500 dark:text-gray-400" aria-hidden="true">·</span>
                        {saleBannerText().detail}
                        <span className="ml-2 font-semibold underline underline-offset-2">Shop now →</span>
                    </span>
                </Link>
                </div>
                </div>
                {/* main bar: logo, delivery note, search, account, orders, cart */}
                <div className="container mx-auto px-4 2xl:px-0">
                    <div className="h-14 lg:h-16 flex items-center gap-2 lg:gap-4">
                        <Link to="/" className="w-[150px] sm:w-[180px] md:w-[190px] lg:w-[170px] h-11 flex items-center shrink-0 rounded px-1 -mx-1 border border-transparent hover:border-white/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400" aria-label="Book Ocean BD home">
                            <img src={logoSvg} alt="Book Ocean BD" />
                        </Link>

                        <div className="hidden xl:flex items-center gap-1.5 shrink-0 px-2 py-1 rounded border border-transparent text-white">
                            <FiMapPin size={18} aria-hidden="true" className="mt-2.5" />
                            <p className="leading-tight">
                                <span className="block text-[11px] text-gray-300">Cash on delivery</span>
                                <span className="block text-[13px] font-bold">All of Bangladesh</span>
                            </p>
                        </div>

                        <div className="hidden lg:block flex-1 min-w-0">
                            <SearchForm variant="bar" />
                        </div>

                        <div className="ml-auto lg:ml-0 flex items-center gap-0.5 lg:gap-1 shrink-0">
                            {/* account */}
                            <div className="dropdown dropdown-end">
                                <div tabIndex={0} role="button" aria-label={user?.email ? `Account and orders${firstName ? `, signed in as ${firstName}` : ''}` : 'Sign in or create an account'} className={blockBtn}>
                                    <FiUser size={20} aria-hidden="true" className="sm:hidden" />
                                    <span className="hidden sm:block text-left leading-tight" aria-hidden="true">
                                        <span className="block text-[11px] text-gray-300 max-w-[9rem] truncate">Hello, {user?.email ? (firstName || 'there') : 'sign in'}</span>
                                        <span className="flex items-center gap-0.5 text-[13px] font-bold">Account &amp; Orders <FiChevronDown size={14} /></span>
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
                                                <li><Link to="/dashboard/myPreorders" className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-700"><FiPackage size={16} /> My pre-orders</Link></li>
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

                            <Link to="/dashboard/orderHistory" className={`${blockBtn} hidden lg:flex`}>
                                <span className="text-left leading-tight">
                                    <span className="block text-[11px] text-gray-300">Your</span>
                                    <span className="block text-[13px] font-bold">Orders</span>
                                </span>
                            </Link>

                            <div className="hidden sm:block"><ThemeToggle /></div>
                            {user?.email && <NotificationBell />}

                            {/* cart */}
                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
                                className={`${blockBtn} gap-1`}
                            >
                                <span className="relative">
                                    <FiShoppingCart size={26} aria-hidden="true" />
                                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 min-w-[20px] h-5 px-1 flex items-center justify-center rounded-full bg-brand text-white text-xs font-bold" aria-hidden="true">
                                        {cartCount}
                                    </span>
                                </span>
                                <span className="hidden lg:block self-end text-[13px] font-bold" aria-hidden="true">Cart</span>
                            </button>
                        </div>
                    </div>

                    {/* search (phones and tablets) */}
                    <div className="lg:hidden pb-2.5">
                        <SearchForm variant="bar" />
                    </div>
                </div>

                {/* shop strip: "All" opens the full menu; quick links scroll
                    sideways on phones and stay visible while scrolling */}
                <div className="bg-gray-800 dark:bg-gray-900 border-t border-white/5">
                    <nav aria-label="Popular categories" className="container mx-auto px-2 2xl:px-0 h-11 flex items-center gap-0.5 overflow-x-auto no-scrollbar">
                        <button
                            type="button"
                            onClick={() => setMenuOpen(true)}
                            aria-expanded={menuOpen}
                            aria-label="Open menu: all categories"
                            className={`${stripLink} font-bold gap-1.5`}
                        >
                            <FiMenu size={20} aria-hidden="true" /> All
                        </button>
                        <NavLink to="/pre-order" className={(s) => `${catLink(s)} font-semibold text-amber-300 hover:text-amber-200`}>Pre-order a book</NavLink>
                        <NavLink to="/books" end className={catLink}>All books</NavLink>
                        <Link to="/books?sort=newest" className={stripLink}>New arrivals</Link>
                        <Link to="/books?stock=1" className={stripLink}>In stock</Link>
                        {topCategories.map(({ slug, label }) => (
                            <NavLink key={slug} to={`/books/${slug}`} className={catLink}>{label}</NavLink>
                        ))}
                        <NavLink to="/contact" className={catLink}>Customer service</NavLink>
                    </nav>
                </div>
                </>)}
            </header>

            {/* phone menu: backdrop + panel. inert while closed: the panel is
                only slid off-screen, so without this keyboard/screen-reader
                users would still tab through every hidden link */}
            <div
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
                className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />
            <div
                {...(!menuOpen && { inert: '' })}
                aria-hidden={!menuOpen}
                role="dialog"
                aria-label="Menu"
                className={`fixed top-0 bottom-0 left-0 z-50 w-[85%] max-w-sm transition-transform duration-300 ${menuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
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
                className={`fixed top-0 bottom-0 right-0 z-50 w-full max-w-[420px] bg-white dark:bg-gray-900 transition-transform duration-300 ${isOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full'}`}
            >
                <Cart />
            </div>
        </>
    );
};

Header.propTypes = {
    simple: PropTypes.bool,
};

export default Header;
