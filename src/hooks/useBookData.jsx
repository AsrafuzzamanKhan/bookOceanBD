import { useQuery } from "@tanstack/react-query";
import { cachedQueryOptions, writeCache } from "../utils/localCache";

// The whole public book list. Returning visitors get it instantly from
// localStorage (see utils/localCache.js); it's refreshed in the background
// once it's older than the app-wide staleTime (5 minutes, main.jsx).
// enabled: false waits to fetch until it turns true (the header search box
// loads the list only once someone clicks into it).
const useBookData = ({ enabled = true } = {}) => {
  const { data: booksData = [], isLoading: loading, refetch } = useQuery({
    queryKey: ['booksData'],
    queryFn: async () => {
      const res = await fetch("https://book-ocean-bd-server.vercel.app/books")
      if (!res.ok) throw new Error(`Books request failed: ${res.status}`)
      const data = await res.json()
      writeCache('booksData', data)
      return data
    },
    ...cachedQueryOptions('booksData'),
    enabled,
  })

  return [booksData, loading, refetch];
};

export default useBookData;
