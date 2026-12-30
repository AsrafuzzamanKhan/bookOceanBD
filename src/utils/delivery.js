// Delivery charges, in taka - the one place they're set. Used by checkout
// (to charge them) and the book page (to show them before checkout).
export const NORMAL_DELIVERY_CHARGE = { dhaka: 80, outside: 100 };
// orders weighing over HEAVY_ORDER_THRESHOLD_GRAMS pay the heavier rate
export const HEAVY_DELIVERY_CHARGE = { dhaka: 100, outside: 120 };
export const HEAVY_ORDER_THRESHOLD_GRAMS = 2000; // 2 kg
