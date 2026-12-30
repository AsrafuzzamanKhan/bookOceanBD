import { FiGlobe, FiRotateCcw, FiShield, FiTruck } from "react-icons/fi";

// Slim trust bar under the hero: four short promises in one row (2x2 on
// phones), one icon style. Same facts as the FAQ further down the page.
const ITEMS = [
    { icon: FiShield, title: 'Original books', text: 'Imported print editions' },
    { icon: FiTruck, title: 'Cash on delivery', text: 'Available across Bangladesh' },
    { icon: FiGlobe, title: 'Pre-order from Amazon', text: "We'll check price and availability" },
    { icon: FiRotateCcw, title: '5-day returns', text: 'For wrong or faulty items' },
];

const Services = () => (
    <section aria-label="Why shop with us" className="bg-white dark:bg-gray-900 border-y border-gray-200 dark:border-gray-800">
        <ul className="container mx-auto px-4 2xl:px-0 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 py-4 md:py-5">
            {ITEMS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300" aria-hidden="true">
                        <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">{title}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-snug">{text}</p>
                    </div>
                </li>
            ))}
        </ul>
    </section>
);

export default Services;
