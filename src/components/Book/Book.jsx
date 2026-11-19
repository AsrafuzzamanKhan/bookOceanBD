import { useParams } from "react-router-dom";
import useBookData from "../../hooks/useBookData";
import BookListing from "../BookListing/BookListing";
import { getCategoryMeta } from "../../utils/categoryMeta";
import { normalizeCategory } from "../../utils/category";

// /books/:category and /authorbooks/:author
const Book = () => {
    const { category, author } = useParams();
    const [booksData] = useBookData();

    if (author) {
        const count = booksData.filter((b) => b.author === author).length;
        return (
            <BookListing
                author={author}
                headingLabel={author}
                title={`Books by ${author} - Buy Online in Bangladesh | Book Ocean BD`}
                description={`Shop ${count ? `${count} ` : ''}original books by ${author} at Book Ocean BD. Authentic print editions with cash on delivery across Bangladesh.`}
                canonicalPath={`/authorbooks/${encodeURIComponent(author)}/`}
            />
        );
    }

    const slug = normalizeCategory(category);
    const count = booksData.filter((b) => normalizeCategory(b.category) === slug).length;
    const { title, description } = getCategoryMeta(slug, count);
    return (
        <BookListing
            category={slug}
            headingLabel={slug}
            title={title}
            description={description}
            canonicalPath={`/books/${encodeURIComponent(slug)}/`}
        />
    );
};

export default Book;
