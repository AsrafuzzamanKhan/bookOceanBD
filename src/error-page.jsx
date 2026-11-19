import { Link, isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { FiBookOpen, FiHome, FiMessageCircle } from "react-icons/fi";
import navlogo from "./assets/logo/navlogo.png";

// Shown for unknown addresses (404) and for unexpected crashes. A 404 is
// the common case (old or mistyped link), so it gets a friendly "page not
// found" with ways back into the shop instead of a raw error message.
export default function ErrorPage() {
    const error = useRouteError();
    const notFound = isRouteErrorResponse(error) && error.status === 404;
    if (!notFound) console.error(error);

    return (
        <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
            <Helmet>
                <title>{notFound ? 'Page not found' : 'Something went wrong'} | Book Ocean BD</title>
                <meta name="robots" content="noindex" />
            </Helmet>
            <header className="bg-black py-4 px-4">
                <Link to="/" className="block w-[150px] md:w-[180px] mx-auto"><img src={navlogo} alt="Book Ocean BD" /></Link>
            </header>
            <main className="flex-1 flex items-center justify-center px-4 py-16">
                <div className="max-w-md text-center">
                    <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">{notFound ? '404' : 'Error'}</p>
                    <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
                        {notFound ? "We couldn't find that page" : 'Something went wrong'}
                    </h1>
                    <p className="mt-3 text-gray-600 dark:text-gray-300">
                        {notFound
                            ? 'The link may be old or mistyped. The book you were looking for might still be in our shop.'
                            : 'Please try again. If it keeps happening, message us and we\'ll help.'}
                    </p>
                    <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                        <Link to="/" className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold">
                            <FiHome aria-hidden="true" /> Go to home
                        </Link>
                        <Link to="/books" className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700">
                            <FiBookOpen aria-hidden="true" /> Browse books
                        </Link>
                    </div>
                    <a href="https://m.me/bookoceanbd" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                        <FiMessageCircle aria-hidden="true" /> Message us on Messenger
                    </a>
                </div>
            </main>
        </div>
    );
}
