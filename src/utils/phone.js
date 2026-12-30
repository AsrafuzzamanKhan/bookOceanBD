// Bangladeshi mobile numbers, shared by checkout and the pre-order forms.
// Spaces, dashes, dots and brackets are dropped and the +880 / 880 country
// code is turned back into the leading 0, so we always store the local
// 01XXXXXXXXX form the backend and couriers expect. Letters are left in
// place so they still fail validation.
export const normalizeBdPhone = (value) => {
    let phone = String(value ?? '').replace(/[\s\-().]/g, '').replace(/^\+/, '');
    if (/^00880/.test(phone)) phone = phone.slice(2);
    if (/^880\d{10}$/.test(phone)) phone = `0${phone.slice(3)}`;
    return phone;
};
// 11 digits starting 01[3-9] (013/017 Grameenphone, 014 Banglalink,
// 015 Teletalk, 016 Airtel, 018 Robi, 019 Banglalink)
export const BD_MOBILE = /^01[3-9]\d{8}$/;
