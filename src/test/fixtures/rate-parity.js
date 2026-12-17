const channel = (channel_name, nightly_price, lowest_room_name, offer_url) => ({
    channel_name,
    nightly_price,
    is_official_site: false,
    currency_iso: "EUR",
    lowest_room_name,
    offer_url,
});

/** The body BLC posts for one undercut property: the sample of Trello #164. */
export const rateParityAlert = (overrides = {}) => ({
    ac_id: 235,
    aname: "A235",
    property_name: "Theo Sunset Bay Hotel",
    country: "Cyprus",
    currency_iso: "EUR",
    currency_symbol: "€",
    run_date: "2026-12-14",
    run_date_display: "14-Dec-2026   08:26",
    checkin_date: "2026-12-20",
    checkout_date: "2026-12-23",
    los_nights: 3,
    dates_display: "20-Dec-2026 > 23-Dec-2026  3 nights",
    direct_nightly: 90.0,
    direct_room_name: "Double or Twin Room Inland View",
    lowest_ota_nightly: 88.0,
    lowest_ota_name: "Expedia.com",
    lowest_ota_room_name: "Double or Twin Room",
    pct_higher: 2.3,
    channels: [
        { ...channel("Your website", 90.0, "Double or Twin Room Inland View", null), is_official_site: true },
        channel("Expedia.com", 88.0, "Double or Twin Room", "https://expedia.example/offer?a=1&b=2"),
        channel("Hotels.com", 88.0, "Double or Twin Room", "https://hotels.example/offer"),
        channel("Agoda", 88.0, null, "https://agoda.example/offer"),
        channel("Booking.com", 90.0, "Double or Twin Room", "https://booking.example/offer"),
        channel("Trip.com", 109.0, null, "https://trip.example/offer"),
    ],
    ...overrides,
});
