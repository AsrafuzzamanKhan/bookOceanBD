// Copy-ready customer messages (English) for the admin page.
// Built from the pre-order itself; nothing is sent automatically.
import { format } from 'date-fns';

const SITE = 'https://bookoceanbd.com';
const taka = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;
const day = (d) => (d ? format(new Date(d), 'd MMM yyyy') : '');
const METHOD = { bkash: 'bKash', nagad: 'Nagad', cash: 'cash' };

export const MESSAGE_TYPES = [
    { id: 'quote', label: 'Quote' },
    { id: 'payment', label: 'Payment needed' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'delayed', label: 'Delayed' },
    { id: 'arrived', label: 'Arrived' },
    { id: 'cancelled', label: 'Cancelled' },
    { id: 'refunded', label: 'Refunded' },
];

// the message that fits the pre-order's current state
export const suggestedMessage = (p) => {
    if (p.paymentStatus === 'refunded') return 'refunded';
    if (['cancelled', 'not_available'].includes(p.status)) return 'cancelled';
    if (p.status === 'quoted') return 'quote';
    if (p.status === 'accepted' && p.accepted?.advance > 0 && ['awaiting_payment', 'expired', 'rejected', 'underpaid'].includes(p.paymentStatus)) return 'payment';
    if (['arrived', 'out_for_delivery'].includes(p.status)) return 'arrived';
    if (p.delay && ['accepted', 'confirmed', 'ordered'].includes(p.status)) return 'delayed';
    if (['confirmed', 'ordered'].includes(p.status)) return 'confirmed';
    return 'quote';
};

// returns { en } or { missing: 'reason' } when the pre-order lacks what the message needs
export const buildMessage = (type, p, settings = {}) => {
    const name = p.customer?.name || '';
    const book = p.request?.bookRef?.name || p.request?.bookText || '';
    const no = p.number;
    const link = `${SITE}/pre-order/status/?n=${no}`; // reload-safe on Hostinger, see utils/preorder.js
    const q = p.accepted || (p.quote ? { ...p.quote.amounts, arrivalFrom: p.quote.arrivalFrom, arrivalTo: p.quote.arrivalTo } : null);
    const from = p.delay?.arrivalFrom || q?.arrivalFrom;
    const to = p.delay?.arrivalTo || q?.arrivalTo;
    const received = p.payment?.received || 0;
    const hi = `Hello ${name},`;
    const sign = '\n\nBook Ocean BD\n01568175528';

    switch (type) {
        case 'quote': {
            if (!p.quote) return { missing: 'Send a quote first.' };
            const a = p.quote.amounts;
            const adv = a.advance > 0;
            return {
                en: `${hi}\nHere is the quote for your pre-order ${no}: ${book}.\nBook price: ${taka(a.subtotal)}\nDelivery: ${taka(a.deliveryCharge)}\nTotal: ${taka(a.total)}${adv ? `\nAdvance (${a.advancePercent}%) by bKash or Nagad: ${taka(a.advance)}\nOn delivery: ${taka(a.dueOnDelivery)}` : ''}\nEstimated arrival: ${day(p.quote.arrivalFrom)} – ${day(p.quote.arrivalTo)}\nPlease accept it by ${day(p.quote.expiresAt)}: ${link}${sign}`,
            };
        }
        case 'payment': {
            if (!(p.accepted?.advance > 0)) return { missing: 'This pre-order has no advance to pay.' };
            const due = Math.max(0, p.accepted.advance - received);
            const nums = [settings.bkashNumber && `bKash: ${settings.bkashNumber}`, settings.nagadNumber && `Nagad: ${settings.nagadNumber}`].filter(Boolean).join('\n');
            return {
                en: `${hi}\nTo confirm your pre-order ${no} (${book}), please send the advance of ${taka(due)} by bKash or Nagad (Send Money):\n${nums}\nWrite ${no} as the reference. Then enter the TrxID here: ${link}\nWe will never ask for your PIN or OTP.${sign}`,
            };
        }
        case 'confirmed': {
            if (!q) return { missing: 'There is no accepted quote yet.' };
            const due = (p.accepted?.total ?? q.total) - received;
            return {
                en: `${hi}\nYour pre-order ${no} (${book}) is confirmed.${received ? ` We received your advance of ${taka(received)}.` : ''}\nEstimated arrival: ${day(from)} – ${day(to)}\nAmount due on delivery: ${taka(due)}\nTrack it here: ${link}${sign}`,
            };
        }
        case 'delayed': {
            if (!p.delay) return { missing: 'Report a delay first.' };
            return {
                en: `${hi}\nSorry, your pre-order ${no} (${book}) is delayed. ${p.delay.note}\nNew estimated arrival: ${day(p.delay.arrivalFrom)} – ${day(p.delay.arrivalTo)}\nDetails: ${link}${sign}`,
            };
        }
        case 'arrived': {
            if (!q) return { missing: 'There is no accepted quote yet.' };
            const due = (p.accepted?.total ?? q.total) - received;
            return {
                en: `${hi}\nGood news! Your book ${book} (pre-order ${no}) has arrived in Bangladesh. We'll send it out soon.\nAmount due on delivery: ${taka(due)}${sign}`,
            };
        }
        case 'cancelled': {
            const last = [...(p.history || [])].reverse().find((h) => ['cancelled', 'not_available'].includes(h.to));
            const reason = last?.note ? ` ${last.note}` : '';
            const refundLine = p.paymentStatus === 'refund_due' && p.refund?.dueBy
                ? `\nWe'll refund ${taka(received || p.accepted?.advance)} to the same account by ${day(p.refund.dueBy)}.`
                : '';
            return {
                en: `${hi}\nSorry, your pre-order ${no} (${book}) has been cancelled.${reason}${refundLine}${sign}`,
            };
        }
        case 'refunded': {
            if (!(p.paymentStatus === 'refunded' && p.refund?.amount)) return { missing: 'Record the refund first.' };
            const r = p.refund;
            return {
                en: `${hi}\nWe have refunded ${taka(r.amount)} by ${METHOD[r.method] || r.method} for pre-order ${no} on ${day(r.refundedAt)}.${r.trxId ? ` TrxID: ${r.trxId}.` : ''} Sorry for the trouble.${sign}`,
            };
        }
        default:
            return { missing: 'Unknown message.' };
    }
};
