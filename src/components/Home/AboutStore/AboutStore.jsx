import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { FiChevronDown } from "react-icons/fi";
import SectionHeader from "../../Shared/SectionHeader/SectionHeader";

// Short "about the shop" text + FAQ at the bottom of the home page. Mostly
// for search engines (the page had no text saying what the shop is), but
// written for shoppers first. The FAQ is also sent to Google as FAQPage
// structured data - keep FAQS and the visible answers identical.

const POPULAR_CATEGORIES = [
    { slug: 'fiction', label: 'Fiction' },
    { slug: 'classics', label: 'Classics' },
    { slug: 'manga', label: 'Manga' },
    { slug: 'islamic', label: 'Islamic books' },
    { slug: 'fantasy', label: 'Fantasy' },
    { slug: 'non-fiction', label: 'Non-fiction' },
    { slug: 'romance', label: 'Romance' },
    { slug: 'thriller', label: 'Thriller' },
];

const FAQS = [
    {
        q: 'Are your books original?',
        a: 'Yes. All our books are original print editions imported from abroad - no photocopies.',
    },
    {
        q: 'How long does delivery take?',
        a: 'Around 72 hours inside Dhaka and 3-4 days outside Dhaka.',
    },
    {
        q: 'Do you offer cash on delivery?',
        a: 'Yes, cash on delivery is available everywhere in Bangladesh. You pay when your books arrive.',
    },
    {
        q: "Can I pre-order a book that isn't listed?",
        a: "Yes. Send a free pre-order request and we'll check the price and availability for you.",
    },
    {
        q: 'What is your return policy?',
        a: 'If a book arrives damaged or you received the wrong item, you can return it within 5 days.',
    },
];

const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
    })),
};

const AboutStore = () => (
    <section className="py-10" aria-labelledby="about-store-heading">
        <Helmet>
            <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
        </Helmet>
        <div className="container mx-auto px-4 2xl:px-0">
            <div className="grid lg:grid-cols-2 gap-6">
                {/* about */}
                <div className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 md:p-8">
                    <h2 id="about-store-heading" className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">
                        Online book shop in Bangladesh for original books
                    </h2>
                    <div className="mt-4 space-y-3 text-sm md:text-base leading-relaxed text-gray-600 dark:text-gray-300">
                        <p>
                            Book Ocean BD is an online book shop for readers in Bangladesh who want genuine,
                            original print editions - not photocopies. Every book we sell is imported from abroad,
                            from Penguin Classics and box sets to the latest manga volumes and Islamic literature.
                        </p>
                        <p>
                            Order from anywhere in the country with cash on delivery: around 72 hours inside Dhaka
                            and 3-4 days outside Dhaka. Can&apos;t find a book? <Link to="/pre-order" className="font-medium text-blue-700 dark:text-blue-300 underline underline-offset-2">We&apos;ll check the price and availability for you.</Link>
                        </p>
                    </div>
                    <p className="mt-5 mb-3 text-sm font-semibold text-gray-900 dark:text-white">Popular categories</p>
                    <ul className="flex flex-wrap gap-2">
                        {POPULAR_CATEGORIES.map(({ slug, label }) => (
                            <li key={slug}>
                                <Link
                                    to={`/books/${slug}`}
                                    className="h-11 inline-flex items-center px-4 rounded-full text-sm bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                >
                                    {label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* FAQ */}
                <div>
                    <SectionHeader title="Frequently asked questions" subtitle="Ordering, delivery and returns" />
                    <div className="flex flex-col gap-3">
                        {FAQS.map(({ q, a }, i) => (
                            <details
                                key={q}
                                open={i === 0}
                                className="group rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800"
                            >
                                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 font-semibold text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
                                    <h3 className="text-sm md:text-base">{q}</h3>
                                    <FiChevronDown className="shrink-0 text-gray-500 group-open:rotate-180" aria-hidden="true" />
                                </summary>
                                <p className="px-5 pb-4 -mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    </section>
);

export default AboutStore;
