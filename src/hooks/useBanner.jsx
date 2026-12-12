import { useQuery } from "@tanstack/react-query";
import { cachedQueryOptions, writeCache } from "../utils/localCache";

// Home page hero/promo banners - cached in localStorage like the book list
const useBanner = () => {
    const { data: bannerData = [], isLoading: loading, refetch } = useQuery({
        queryKey: ['bannerData'],
        queryFn: async () => {
            const res = await fetch("https://book-ocean-bd-server.vercel.app/banners")
            if (!res.ok) throw new Error(`Banners request failed: ${res.status}`)
            const data = await res.json()
            writeCache('bannerData', data)
            return data
        },
        ...cachedQueryOptions('bannerData'),
    })

    return [bannerData, loading, refetch];
};

export default useBanner;
