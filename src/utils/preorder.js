// Shared pre-order labels and helpers (customer pages and admin pages).
import { format } from 'date-fns';

export const PREORDER_STATUS = {
    requested: { label: 'Requested', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
    quoted: { label: 'Quote sent', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
    accepted: { label: 'Accepted', badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' },
    confirmed: { label: 'Confirmed', badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
    ordered: { label: 'Ordered', badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
    arrived: { label: 'Arrived in Bangladesh', badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
    out_for_delivery: { label: 'Out for delivery', badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
    delivered: { label: 'Delivered', badge: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
    not_available: { label: 'Not available', badge: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
    declined: { label: 'Declined', badge: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
    expired: { label: 'Quote expired', badge: 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' },
    cancelled: { label: 'Cancelled', badge: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' },
};
// Links to pages that differ per pre-order put the number/id after "?":
// the live host (Hostinger's CDN) only serves files that exist, so one
// pre-built page (/pre-order/status/index.html) has to serve every number.
export const preorderStatusPath = (number) => `/pre-order/status/?n=${encodeURIComponent(number)}`;
export const adminPreorderPath = (id) => `/dashboard/preorder/?id=${encodeURIComponent(id)}`;

export const statusLabel = (s) => PREORDER_STATUS[s]?.label || s;

export const PAYMENT_STATUS_LABEL = {
    not_required: 'No advance needed',
    awaiting_payment: 'Awaiting payment',
    under_review: 'Pending confirmation',
    paid: 'Paid',
    underpaid: 'Underpaid',
    overpaid: 'Overpaid',
    rejected: 'Payment rejected',
    expired: 'Payment time expired',
    refund_due: 'Refund due',
    refunded: 'Refunded',
};

export const FORMAT_LABEL = { paperback: 'Paperback', hardcover: 'Hardcover', any: 'Any format', other: 'Other' };
export const PAYMENT_METHOD_LABEL = { bkash: 'bKash', nagad: 'Nagad', cash: 'Cash' };
export const AREA_LABEL = { dhaka: 'Inside Dhaka', outside: 'Outside Dhaka' };

export const formatDate = (d) => (d ? format(new Date(d), 'd MMM yyyy') : '');
export const formatDateTime = (d) => (d ? format(new Date(d), 'd MMM yyyy, h:mm a') : '');

// What the customer should expect next, in one sentence.
export const nextStepText = (p) => {
    switch (p.status) {
        case 'requested': return "We're checking the price and availability. We'll contact you soon.";
        case 'quoted': return 'Check the quote below and accept it before it expires.';
        case 'accepted':
            if (!(p.accepted?.advance > 0)) return "Quote accepted. We'll call or message you to confirm your pre-order.";
            switch (p.paymentStatus) {
                case 'under_review': return "Your pre-order is pending confirmation. We'll check your payment, take it off the total and confirm your pre-order.";
                case 'underpaid': return 'Please send the rest of the advance to confirm your pre-order.';
                case 'overpaid': return "We received your payment and will confirm your pre-order soon.";
                case 'rejected': return 'We could not accept your payment. Please see the reason below.';
                case 'expired': return 'The payment time has passed. You can still send the advance, and we will check it.';
                default: return 'Quote accepted. The next step is the advance payment.';
            }
        case 'confirmed': return "Your pre-order is confirmed. We'll tell you when we order the book.";
        case 'ordered': return "We've ordered your book from our supplier.";
        case 'arrived': return "Your book has arrived in Bangladesh. We'll send it out soon.";
        case 'out_for_delivery': return 'Your book is on its way.';
        case 'delivered': return 'Delivered. Enjoy your book!';
        case 'expired': return "This quote has expired. We'll send a new one if the book is still available.";
        case 'declined': return "You declined this quote. Message us if you change your mind.";
        case 'not_available': return "Sorry, we couldn't get this book.";
        case 'cancelled': return 'This pre-order was cancelled.';
        default: return '';
    }
};

// Guest pass: kept for this browser tab only (sessionStorage), never in the URL.
const passKey = (number) => `boc-preorder-pass:${number}`;
export const savePreorderPass = (number, pass) => {
    try { sessionStorage.setItem(passKey(number), pass); } catch { /* storage blocked */ }
};
export const getPreorderPass = (number) => {
    try { return sessionStorage.getItem(passKey(number)) || ''; } catch { return ''; }
};
export const clearPreorderPass = (number) => {
    try { sessionStorage.removeItem(passKey(number)); } catch { /* storage blocked */ }
};

// Accepts an Amazon link or plain text; mirrors the server check so people
// see the problem before sending. The server checks again.
const AMAZON_HOST = /(^|\.)amazon\.(com|in|co\.uk|ca|de|fr|it|es|nl|se|pl|ae|sa|sg|eg|co\.jp|com\.au|com\.mx|com\.br|com\.tr|com\.be)$/i;
const SHORT_HOSTS = ['amzn.to', 'amzn.eu', 'amzn.in', 'a.co'];
export const isAllowedBookText = (text) => {
    const m = String(text || '').match(/(https?:\/\/|www\.)\S+/i);
    if (!m) return true;
    try {
        const url = new URL(m[0].startsWith('www.') ? `https://${m[0]}` : m[0]);
        const host = url.hostname.toLowerCase();
        return ['http:', 'https:'].includes(url.protocol) && (AMAZON_HOST.test(host) || SHORT_HOSTS.includes(host));
    } catch {
        return false;
    }
};
