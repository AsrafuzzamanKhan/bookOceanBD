// One way to show a price everywhere: "৳4,212".
// Rounds to whole taka (the shop never charges paisa) and adds thousands
// separators. Anything that isn't a number shows as ৳0 rather than "৳NaN".
export const formatTaka = (amount) =>
    `৳${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;
