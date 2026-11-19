import { useMemo } from "react";
import useBookData from "./useBookData";
import { normalizeCategory } from "../utils/category";

// Every category with its book count, most books first. Shared by the
// navbar, the phone menu and the category sidebar so they always agree.
const useCategories = () => {
    const [booksData, loading] = useBookData();
    const categories = useMemo(() => {
        const counts = {};
        booksData.forEach((b) => {
            const c = normalizeCategory(b.category);
            if (c) counts[c] = (counts[c] || 0) + 1;
        });
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .map(([slug, count]) => ({ slug, count, label: slug.replace(/\b\w/g, (ch) => ch.toUpperCase()) }));
    }, [booksData]);
    return { categories, total: booksData.length, loading };
};

export default useCategories;
