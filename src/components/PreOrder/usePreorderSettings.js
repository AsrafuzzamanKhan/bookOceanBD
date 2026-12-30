import { useQuery } from '@tanstack/react-query';
import { API_BASE } from '../../utils/api';

// Public pre-order settings (arrival time, quote validity, advance on/off)
// and the current rules text.
const usePreorderSettings = () => useQuery({
    queryKey: ['preorder-settings'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
        const res = await fetch(`${API_BASE}/preorders/settings`);
        if (!res.ok) throw new Error('settings');
        return res.json();
    },
});

export default usePreorderSettings;
