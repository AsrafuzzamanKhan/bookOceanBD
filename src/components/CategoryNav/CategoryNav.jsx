import { NavLink } from "react-router-dom";
import PropTypes from "prop-types";
import useCategories from "../../hooks/useCategories";

// Desktop category sidebar (home hero + book listing pages).
// sticky: follows the scroll next to a long book grid (listing pages);
// on the home page it sits beside the hero slider at the slider's height.
const itemClass = ({ isActive }) =>
    `group flex items-center justify-between gap-2 pl-3 pr-2 py-2 rounded-lg text-sm border-l-2 ${isActive
        ? 'border-brand bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold'
        : 'border-transparent text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/60 hover:text-gray-900 dark:hover:text-white'}`;

const countClass = 'shrink-0 min-w-[28px] text-center text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 group-[.active]:bg-blue-100';

const CategoryNav = ({ sticky = false }) => {
    const { categories, total, loading } = useCategories();

    return (
        <aside className={`hidden lg:block w-[230px] shrink-0 ${sticky ? 'lg:sticky lg:self-start' : ''}`} style={sticky ? { top: 'calc(var(--header-h-now, var(--header-h, 8rem)) + 1rem)' } : undefined}>
            <nav
                aria-label="Book categories"
                className={`flex flex-col rounded-xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 ${sticky ? 'max-h-[calc(100vh-var(--header-h-now,8rem)-2rem)]' : 'h-[450px]'}`}
            >
                <div className="px-4 pt-4 pb-3 border-b border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Categories</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{loading ? 'Loading...' : `${categories.length} categories · ${total.toLocaleString()} books`}</p>
                </div>
                <ul className="flex flex-col gap-0.5 p-2 overflow-y-auto scrollbar-thin scrollbar-webkit">
                    <li>
                        <NavLink to="/books" end className={itemClass}>
                            <span>All books</span>
                            <span className={countClass}>{total || ''}</span>
                        </NavLink>
                    </li>
                    {loading && Array.from({ length: 8 }).map((_, i) => (
                        <li key={i} className="h-8 mx-1 my-0.5 rounded-lg bg-gray-100 dark:bg-gray-700 animate-pulse" aria-hidden="true" />
                    ))}
                    {categories.map(({ slug, label, count }) => (
                        <li key={slug}>
                            <NavLink to={`/books/${slug}`} className={itemClass}>
                                <span className="truncate">{label}</span>
                                <span className={countClass}>{count}</span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
        </aside>
    );
};

CategoryNav.propTypes = {
    sticky: PropTypes.bool,
};

export default CategoryNav;
