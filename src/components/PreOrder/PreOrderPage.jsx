import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiChevronRight, FiHome, FiSearch } from 'react-icons/fi';
import { API_BASE } from '../../utils/api';
import { cleanField } from '../../utils/bookFields';
import PreOrderRequestForm from './PreOrderRequestForm';
import PreOrderRules from './PreOrderRules';
import usePreorderSettings from './usePreorderSettings';
import { card } from './formParts';

const arrivalText = (s) =>
    s?.arrivalMinWeeks && s?.arrivalMaxWeeks ? `${s.arrivalMinWeeks}–${s.arrivalMaxWeeks} weeks` : '';

const PreOrderPage = () => {
    const [params] = useSearchParams();
    const searchText = (params.get('q') || '').slice(0, 300);
    const bookId = /^[a-f0-9]{24}$/i.test(params.get('book') || '') ? params.get('book') : '';
    const { data: settings } = usePreorderSettings();

    // details of an out-of-stock catalogue book, to fill in the form
    const { data: book } = useQuery({
        queryKey: ['book', bookId],
        enabled: !!bookId,
        queryFn: async () => {
            const res = await fetch(`${API_BASE}/books/${bookId}`);
            if (!res.ok) throw new Error('book');
            return res.json();
        },
    });

    const arrival = arrivalText(settings);
    const advanceRange = `${settings?.advancePercentMin ?? 20}–${settings?.advancePercentMax ?? 50}%`;
    const steps = [
        { title: 'Send a request', text: 'Tell us the book. It’s free and not an order.' },
        { title: 'Get a quote', text: `We reply with the price, delivery charge and arrival time. It’s valid for ${settings?.quoteValidDays ?? 3} days.` },
        { title: 'Accept the quote', text: `Accept the quote and rules, then pay an advance of ${advanceRange} by bKash or Nagad.` },
        { title: 'We order and deliver', text: 'We order your book and tell you when it arrives. Pay the rest on delivery.' },
    ];
    const faqs = [
        { q: 'Does a request cost anything?', a: 'No. A request is free and is not an order. You only decide after you see the quote.' },
        { q: 'Where do the books come from?', a: 'We bring books from Amazon USA, UK and India.' },
        { q: 'What does the price include?', a: 'The price we quote is final, in Bangladeshi taka, and includes currency conversion and shipping. We convert at the exchange rate on the day we set the price.' },
        { q: 'How long does a pre-order take?', a: arrival ? `Most pre-orders arrive in about ${arrival}. Your quote shows the estimated arrival dates for your book, and we tell you about any delay.` : 'Your quote shows the estimated arrival dates for your book, and we tell you about any delay.' },
        { q: 'Do I pay in advance?', a: `Yes. To pre-order any book, you have to pay an advance of ${advanceRange} of the book price by bKash or Nagad (Send Money). We tell you the exact amount with your quote. The rest is paid in cash on delivery.` },
        { q: 'Can I cancel?', a: `Yes, for free until your pre-order is confirmed (we confirm it once we receive your advance). After that, the order cannot be cancelled, exchanged or switched to another book. The only exceptions: if we cannot get the book, or it is more than 14 days later than the latest estimated date, you get a full refund of any money paid.` },
        { q: 'Can I return a pre-ordered book?', a: 'If the book is damaged or wrong, tell us within 3 days of delivery and send photos, and we will accept a return. If we cannot get the book, you get a full refund of any money paid. Pre-ordered books cannot be returned for a change of mind.' },
        { q: 'How do I check my request?', a: 'Use your pre-order number and phone number on the status page. If you are logged in, you will also find it under My pre-orders.' },
    ];

    const initialBookText = book ? cleanField(book.name) || '' : searchText;
    const initialAuthor = book ? cleanField(book.author) || '' : '';

    return (
        <div className="pt-header pb-12 bg-gray-50 dark:bg-gray-900 min-h-screen">
            <Helmet>
                <title>Pre-order a book | Book Ocean BD</title>
                <meta name="description" content="Can't find a book? Send a free request and we'll check the price and availability for you. Cash on delivery across Bangladesh." />
                <link rel="canonical" href="https://bookoceanbd.com/pre-order" />
            </Helmet>

            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <nav aria-label="Breadcrumb" className="pt-2">
                    <ol className="flex flex-wrap items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                        <li><Link to="/" aria-label="Home" className="inline-flex items-center min-h-[44px] hover:text-gray-900 dark:hover:text-white"><FiHome size={15} /></Link></li>
                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                        <li className="text-gray-900 dark:text-gray-200 font-medium" aria-current="page">Pre-order</li>
                    </ol>
                </nav>

                <header className="mt-2 mb-6">
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Pre-order a book</h1>
                    <p className="mt-2 text-gray-700 dark:text-gray-300 max-w-2xl">
                        Can&apos;t find a book? We&apos;ll check the price and availability for you.
                        {arrival && <> Most pre-orders arrive in about {arrival}.</>}
                    </p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
                    <div className="lg:col-span-3 min-w-0">
                        {book && (
                            <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">
                                This book is out of stock. Send a request and we&apos;ll check if we can get it for you.
                            </p>
                        )}
                        {searchText && !book && (
                            <p className="mb-3 inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                                <FiSearch aria-hidden="true" /> We filled in your search. Change it if needed.
                            </p>
                        )}
                        <PreOrderRequestForm initialBookText={initialBookText} initialAuthor={initialAuthor} bookId={book ? bookId : ''} />
                    </div>

                    <aside className="lg:col-span-2 flex flex-col gap-6 lg:sticky lg:top-[calc(var(--header-h-now,var(--header-h))+1.5rem)]">
                        <section className={`${card} p-5 sm:p-6`} aria-labelledby="how-title">
                            <h2 id="how-title" className="text-lg font-semibold text-gray-900 dark:text-white">How it works</h2>
                            <ol className="mt-4 flex flex-col gap-4">
                                {steps.map((s, i) => (
                                    <li key={s.title} className="flex gap-3">
                                        <span className="shrink-0 w-8 h-8 rounded-full bg-gray-900 text-white dark:bg-white dark:text-gray-900 flex items-center justify-center text-sm font-bold" aria-hidden="true">{i + 1}</span>
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white">{s.title}</h3>
                                            <p className="text-sm text-gray-700 dark:text-gray-300">{s.text}</p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>
                        <div className={`${card} p-5 flex flex-wrap items-center justify-between gap-3`}>
                            <p className="text-sm text-gray-700 dark:text-gray-300">Already sent a request?</p>
                            <Link to="/pre-order/status" className="inline-flex items-center min-h-[44px] px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-900 dark:text-white hover:border-gray-900 dark:hover:border-gray-300">
                                Find my pre-order
                            </Link>
                        </div>
                    </aside>
                </div>

                <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className={`${card} p-5 sm:p-6`}>
                        {settings?.rules
                            ? <PreOrderRules rules={settings.rules} />
                            : <p className="text-sm text-gray-600 dark:text-gray-400">Loading the pre-order rules...</p>}
                    </div>
                    <section className={`${card} p-5 sm:p-6`} aria-labelledby="faq-title">
                        <h2 id="faq-title" className="text-lg font-semibold text-gray-900 dark:text-white">Questions</h2>
                        <div className="mt-2 divide-y divide-gray-200 dark:divide-gray-700">
                            {faqs.map((f) => (
                                <details key={f.q} className="group">
                                    <summary className="flex items-center justify-between gap-3 min-h-[48px] py-2 cursor-pointer list-none font-medium text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
                                        {f.q}
                                        <FiChevronRight className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
                                    </summary>
                                    <p className="pb-3 text-sm text-gray-700 dark:text-gray-300">{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default PreOrderPage;
