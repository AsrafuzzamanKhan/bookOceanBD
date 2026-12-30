import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import Header from "../components/Shared/Header/Header";
import Footer from "../components/Shared/Footer/Footer";
import VerifyEmailBanner from "../components/Shared/VerifyEmailBanner/VerifyEmailBanner";
import { Helmet } from "react-helmet-async";


const Roots = () => {
    const location = useLocation()

    const noHeaderFooter = location.pathname.includes('login') || location.pathname.includes('signup')
    // checkout gets a stripped-down header and footer (no sale banner,
    // search, categories or newsletter) so nothing distracts from ordering
    const isCheckout = location.pathname.replace(/\/+$/, '') === '/checkout'

    return (
        <div>
            <Helmet>
                <title>Online Book Shop in Bangladesh | Book Ocean BD</title>
                <meta name="description" content="Buy original print books online in Bangladesh – fiction, classics, manga, Islamic books and Amazon pre-orders. Cash on delivery across the country. Shop now!" />
            </Helmet>
            {/* keyboard users: jump past the header straight to the page */}
            <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:text-gray-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:outline focus:outline-2 focus:outline-blue-600">
                Skip to content
            </a>
            {noHeaderFooter || <Header simple={isCheckout} />}
            <ScrollRestoration />
            <main id="main-content" tabIndex={-1} className="outline-none">
                <Outlet></Outlet>
            </main>
            {noHeaderFooter || <Footer simple={isCheckout} />}
            <VerifyEmailBanner />
        </div>
    );
};

export default Roots;