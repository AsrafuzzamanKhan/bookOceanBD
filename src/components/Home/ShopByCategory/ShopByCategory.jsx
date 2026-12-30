import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import useCategories from "../../../hooks/useCategories";

// "Shop by category" links on the home page - the same category list (and
// counts) as the header menu, biggest categories first.
const SHOWN = 11;

const ShopByCategory = () => {
    const { categories, total } = useCategories();
    if (!categories.length) return null;

    const chip = 'h-11 inline-flex items-center gap-2 px-4 rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm font-medium text-gray-900 dark:text-white hover:border-brand hover:text-blue-700 dark:hover:border-blue-400 dark:hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

    return (
        <section aria-labelledby="shop-by-category" className="py-8">
            <div className="container mx-auto px-4 2xl:px-0">
                <h2 id="shop-by-category" className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-4">Shop by category</h2>
                <ul className="flex flex-wrap gap-2">
                    {categories.slice(0, SHOWN).map(({ slug, label, count }) => (
                        <li key={slug}>
                            <Link to={`/books/${slug}`} className={chip}>
                                {label}
                                <span className="text-xs text-gray-600 dark:text-gray-400 tabular-nums">{count.toLocaleString('en-US')}</span>
                            </Link>
                        </li>
                    ))}
                    <li>
                        <Link to="/books" className={`${chip} text-blue-700 dark:text-blue-300`}>
                            All books
                            <span className="text-xs text-gray-600 dark:text-gray-400 tabular-nums">{total.toLocaleString('en-US')}</span>
                            <FiArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </li>
                </ul>
            </div>
        </section>
    );
};

export default ShopByCategory;
