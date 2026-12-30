import { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import Counter from "../../../Counter/Counter";

import Hero from "../Hero/Hero";
import Services from "../Services/Services";
import ShopByCategory from '../ShopByCategory/ShopByCategory';
import AboutStore from '../AboutStore/AboutStore';
import BookSlider from '../../BookSlider/BookSlider';
import useBookData from '../../../hooks/useBookData';
import { normalizeCategory } from '../../../utils/category';
import { isBuyable } from '../../../utils/bookFields';

const ROW_MAX = 10;
// below this many unseen books, a row tops itself up with books already
// shown higher up rather than looking empty
const ROW_MIN_UNIQUE = 5;

// Takes up to ROW_MAX books for a row, skipping ones an earlier row
// already showed whenever there are enough others to fill it.
const pickRow = (candidates, used) => {
    const fresh = candidates.filter((b) => !used.has(b._id));
    const row = fresh.length >= ROW_MIN_UNIQUE
        ? fresh.slice(0, ROW_MAX)
        : [...fresh, ...candidates.filter((b) => used.has(b._id))].slice(0, ROW_MAX);
    row.forEach((b) => used.add(b._id));
    return row;
};

const Row = ({ tone = 'white', ...props }) => (
    <div className={`py-8 ${tone === 'grey' ? 'bg-gray-50 dark:bg-gray-900' : ''}`}>
        <div className="container mx-auto px-4 2xl:px-0">
            <BookSlider {...props} />
        </div>
    </div>
);

const Home = () => {
    const [booksData] = useBookData();

    // in-stock books only, and no book repeated across rows when avoidable
    const rows = useMemo(() => {
        const used = new Set();
        const buyable = booksData.filter(isBuyable);
        return {
            best: pickRow(buyable.filter((b) => b.best === 'true'), used),
            latest: pickRow(buyable.filter((b) => b.newBook === 'true'), used),
            islamic: pickRow(buyable.filter((b) => normalizeCategory(b.category) === 'islamic'), used),
        };
    }, [booksData]);

    return (
        <>
            {/* SEO only - nothing visible: the home page's canonical URL and
                its single main heading for search engines/screen readers */}
            <Helmet>
                <link rel="canonical" href="https://bookoceanbd.com/" />
            </Helmet>
            <h1 className="sr-only">Online Book Shop in Bangladesh – Buy Original Books</h1>
            <Hero />
            <Services />
            <Row
                tone="grey"
                title="Best Selling Books"
                subtitle="Reader favorites, restocked often"
                note="Order more than two books and get a 5-10% discount."
                viewAllTo="/books?stock=1"
                data={rows.best}
            />
            <ShopByCategory />
            <Row
                tone="grey"
                title="Latest Books"
                subtitle="Freshly added to the catalog"
                viewAllTo="/books?sort=newest"
                data={rows.latest}
            />
            <Row
                title="Islamic Books Collection"
                subtitle="Quran, Hadith, and Islamic literature"
                viewAllTo="/books/islamic"
                data={rows.islamic}
            />
            <Counter />
            <AboutStore />
        </>
    );
};

export default Home;
