import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Helmet } from "react-helmet-async";
import { FiChevronRight, FiHome } from "react-icons/fi";
import pages from "../../content/sitePages.json";

// About / Contact / Terms / Privacy. The text lives in content/sitePages.json,
// which the build script also uses for the static (no-JavaScript) and
// Markdown versions of these pages - edit it there, in one place.
const InfoPage = ({ page }) => {
    const data = pages[page];
    const others = Object.entries(pages).filter(([key]) => key !== page);

    return (
        <section className="pt-header pb-16 bg-gray-50 dark:bg-gray-950/40 min-h-screen">
            <Helmet>
                <title>{data.metaTitle}</title>
                <meta name="description" content={data.description} />
                <link rel="canonical" href={`https://bookoceanbd.com${data.path}/`} />
            </Helmet>
            <div className="container mx-auto px-4 lg:px-0 max-w-3xl">
                <nav aria-label="Breadcrumb">
                    <ol className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                        <li><Link to="/" aria-label="Home" className="flex hover:text-gray-900 dark:hover:text-white"><FiHome size={15} /></Link></li>
                        <li aria-hidden="true"><FiChevronRight size={14} /></li>
                        <li className="text-gray-900 dark:text-gray-200 font-medium" aria-current="page">{data.title}</li>
                    </ol>
                </nav>

                <h1 className="mt-4 text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">{data.title}</h1>
                <p className="mt-3 text-lg text-gray-600 dark:text-gray-300">{data.intro}</p>

                <div className="mt-8 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700">
                    {data.sections.map((section) => (
                        <div key={section.heading} className="p-6 md:p-8">
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{section.heading}</h2>
                            {section.paragraphs.map((text) => (
                                <p key={text} className="mt-2 text-[15px] leading-7 text-gray-700 dark:text-gray-300">
                                    {section.link ? (
                                        <a href={section.link} target={section.link.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">{text}</a>
                                    ) : text}
                                </p>
                            ))}
                        </div>
                    ))}
                </div>

                <nav aria-label="More information" className="mt-8 flex flex-wrap gap-2">
                    {others.map(([key, other]) => (
                        <Link key={key} to={other.path} className="px-3.5 py-1.5 rounded-full text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-300">
                            {other.title}
                        </Link>
                    ))}
                </nav>
            </div>
        </section>
    );
};

InfoPage.propTypes = { page: PropTypes.oneOf(['about', 'contact', 'terms', 'privacy']).isRequired };

export default InfoPage;
