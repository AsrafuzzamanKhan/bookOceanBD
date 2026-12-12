// Ask the image host for a right-sized, modern-format copy instead of the
// original upload. Cloudinary does this from the URL alone: inserting
// "f_auto,q_auto,w_640" after /upload/ returns a WebP/AVIF about 640px wide
// - a 1.4 MB PNG cover becomes ~85 KB. Other hosts (imgbb, Open Library)
// can't resize, so their URLs are returned unchanged.
//
// Widths used on the site: 320 (book cards), 640 (book page cover),
// 900 (banners), 1400 (zoomed cover).
export const optimizedImage = (url, width = 640) => {
    if (typeof url !== 'string' || !url) return url;
    const marker = '/image/upload/';
    if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return url;
    const [base, rest] = url.split(marker);
    // already transformed (e.g. "f_auto,..." or "w_..."): leave it alone
    if (/^[a-z]{1,3}_[^/]+\//.test(rest) && !/^v\d+\//.test(rest)) return url;
    return `${base}${marker}f_auto,q_auto,c_limit,w_${width}/${rest}`;
};
