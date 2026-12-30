import { useMemo } from "react";
import PropTypes from "prop-types";
import useBookData from "../../hooks/useBookData";
import BookSlider from "../BookSlider/BookSlider";
import { categoryPath, normalizeCategory } from "../../utils/category";
import { cleanField, isBuyable } from "../../utils/bookFields";

const MAX = 10;
const authorKey = (value) => cleanField(value).toLowerCase().replace(/\s+/g, ' ');

// Books related to the one on the page: same author first, then same
// category; books you can order now ahead of out-of-stock ones; never the
// book itself; at most 10. Swipe or use the arrows - it doesn't auto-scroll.
const RelatedBooks = ({ book }) => {
    const [booksData] = useBookData()

    const related = useMemo(() => {
        if (!book) return [];
        const author = authorKey(book.author);
        const category = normalizeCategory(book.category);
        return booksData
            .filter((b) => b._id !== book._id)
            .map((b) => ({
                b,
                sameAuthor: !!author && authorKey(b.author) === author,
                sameCategory: !!category && normalizeCategory(b.category) === category,
            }))
            .filter(({ sameAuthor, sameCategory }) => sameAuthor || sameCategory)
            // stable sort: in stock first, then same author before same category
            .sort((x, y) =>
                (Number(isBuyable(y.b)) - Number(isBuyable(x.b)))
                || (Number(y.sameAuthor) - Number(x.sameAuthor)))
            .slice(0, MAX)
            .map(({ b }) => b);
    }, [booksData, book]);

    if (!related.length) return null;
    const category = cleanField(book?.category);

    return (
        <BookSlider
            title="Related books"
            data={related}
            viewAllTo={category ? categoryPath(category) : '/books'}
            viewAllLabel={category ? 'View all' : 'All books'}
        />
    );
};

RelatedBooks.propTypes = {
    book: PropTypes.shape({
        _id: PropTypes.string,
        author: PropTypes.string,
        category: PropTypes.string,
    }),
};

export default RelatedBooks;
