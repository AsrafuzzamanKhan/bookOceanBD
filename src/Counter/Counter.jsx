import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import useBookData from "../hooks/useBookData"
import useCategories from "../hooks/useCategories";
import { cleanField } from "../utils/bookFields";

// "Explore Our Full Collection" band. The real totals are shown straight
// away as plain text (no count-up animation that showed 0 until it ran,
// or nothing at all if it never did). Number size steps down with the box
// width so "2,026+" always fits inside its box with padding.
const Counter = () => {
    const [booksData] = useBookData()
    const { categories } = useCategories()
    // authors counted once each, ignoring case/spacing and missing values
    const authorCount = new Set(
        booksData.map((b) => cleanField(b.author).toLowerCase().replace(/\s+/g, ' ')).filter(Boolean)
    ).size;

    const stats = [
        { label: 'Categories', value: categories.length },
        { label: 'Authors', value: authorCount },
        { label: 'Books', value: booksData.length },
    ];

    return (
        <section className="container mx-auto px-4 2xl:px-0 py-8">
            <div className="rounded-2xl bg-blue-700 dark:bg-blue-800 text-white overflow-hidden">
                <div className="grid lg:grid-cols-2 items-center gap-6 lg:gap-8 px-5 py-8 md:px-8 md:py-10">
                    <div className="text-center lg:text-left">
                        <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight">
                            Explore Our Full Collection
                        </h2>
                        <p className="text-blue-50 mt-2 mb-5 text-sm md:text-base">
                            Thousands of original, verified titles across every genre.
                        </p>
                        <Link
                            to='/books'
                            className="inline-flex justify-center items-center gap-2 h-11 px-5 text-sm font-semibold bg-white text-blue-800 hover:bg-blue-50 rounded-lg duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            View All Books <FiArrowRight size={16} aria-hidden="true" />
                        </Link>
                    </div>
                    <dl className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4">
                        {stats.map(({ label, value }) => (
                            <div key={label} className="min-w-0 flex flex-col items-center justify-center gap-1 rounded-xl bg-white/10 px-2 py-4 sm:py-6">
                                <dt className="order-2 text-xs sm:text-sm font-medium text-blue-50">{label}</dt>
                                <dd className="order-1 text-xl sm:text-3xl lg:text-[1.75rem] xl:text-4xl font-bold tabular-nums leading-none whitespace-nowrap">
                                    {value ? `${value.toLocaleString('en-US')}+` : '—'}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </section>
    )
}

export default Counter
