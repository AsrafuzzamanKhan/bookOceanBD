import BookListing from "../BookListing/BookListing"
import useBookData from "../../hooks/useBookData"

// /books - every book in the catalogue
const Books = () => {
    const [booksData] = useBookData()
    return (
        <BookListing
            title="All Books - Buy Original Books Online in Bangladesh | Book Ocean BD"
            description={`Browse ${booksData.length ? `${booksData.length.toLocaleString()} ` : ''}original print books - fiction, classics, manga, Islamic and more. Cash on delivery anywhere in Bangladesh.`}
            canonicalPath="/books/"
        />
    )
}

export default Books
