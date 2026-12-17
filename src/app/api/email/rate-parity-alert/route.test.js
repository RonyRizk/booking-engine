import { afterEach, describe, expect, test } from "bun:test";
import { POST } from "./route";
import { emailRequest, installEmailGateway } from "@/test/fixtures/email";
import { rateParityAlert } from "@/test/fixtures/rate-parity";
import { markedLabels, NON_LATIN_LANGS, rawLabelKeys, untranslatedWords } from "@/test/helpers/localization";
import { visibleText } from "@/test/helpers/render";

describe("rate parity alert email", () => {
    let gateway;
    afterEach(() => gateway?.restore());

    const send = async (body, lang = "en", labels) => {
        gateway = installEmailGateway({ labels });
        const response = await POST(emailRequest("rate-parity-alert", { lang }, { body, headers: { ConnectedUserType: "1" } }));
        return { status: response.status, type: response.headers.get("content-type"), html: await response.text() };
    };
    const textOf = async (...args) => visibleText((await send(...args)).html);

    test("answers with an HTML document", async () => {
        const { status, type, html } = await send(rateParityAlert());

        expect([status, type, /^<!DOCTYPE html/i.test(html)]).toEqual([200, "text/html; charset=utf-8", true]);
    });

    test("tells the hotel by how much which channel undercuts it", async () => {
        const text = await textOf(rateParityAlert());

        expect(
            [
                "Theo Sunset Bay Hotel",
                "Your direct rate is being undercut on Google Hotels",
                "Your website is 2.3% more expensive than the lowest rate, found on Expedia.com.",
            ].filter((expected) => !text.includes(expected)),
        ).toEqual([]);
    });

    test("says which stay was compared, and when", async () => {
        const text = await textOf(rateParityAlert());

        expect(["20-Dec-2026 – 23-Dec-2026 (3 nights)", "14-Dec-2026 08:26"].filter((expected) => !text.includes(expected))).toEqual([]);
    });

    describe("the chart", () => {
        /** Each bar's length, in percent of the chart's width. */
        const barsOf = (html) => [...html.matchAll(/<td[^>]*bgcolor="[^"]+"[^>]*width="([\d.]+)%"/gi)].map(([, width]) => Number(width));
        const channel = (channel_name, nightly_price, rest = {}) => ({ channel_name, nightly_price, is_official_site: false, lowest_room_name: null, offer_url: null, ...rest });

        test("compares the hotel's website with the channels that are cheaper, and only those", async () => {
            const text = await textOf(rateParityAlert());

            expect(text).toContain(
                [
                    "Your website Double or Twin Room Inland View € 90.00",
                    "Expedia.com Double or Twin Room € 88.00 € 2.00 less",
                    "Hotels.com Double or Twin Room € 88.00 € 2.00 less",
                    "Agoda € 88.00 € 2.00 less",
                ].join(" "),
            );
            expect(["Booking.com", "Trip.com"].filter((name) => text.includes(name))).toEqual([]);
        });

        test("draws each price from zero, so a bar is as much shorter as the price is lower", async () => {
            const { html } = await send(rateParityAlert({ direct_nightly: 125, channels: [channel("Agoda", 50), channel("Expedia.com", 100)] }));

            expect(barsOf(html)).toEqual([100, 40, 80]);
        });

        test("links each channel to its offer", async () => {
            const { html } = await send(rateParityAlert());

            expect([...html.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)</g)].map(([, href, name]) => [name, href])).toEqual([
                ["Expedia.com", "https://expedia.example/offer?a=1&amp;b=2"],
                ["Hotels.com", "https://hotels.example/offer"],
                ["Agoda", "https://agoda.example/offer"],
            ]);
        });

        test.each([null, "", "javascript:alert(1)"])("a channel whose offer is %j has no link", async (offer_url) => {
            const { html } = await send(rateParityAlert({ channels: [channel("Agoda", 88, { offer_url })] }));

            expect([visibleText(html).includes("Agoda € 88.00"), /<a\b/.test(html)]).toEqual([true, false]);
        });

        test("a currency without a symbol shows its code", async () => {
            expect(await textOf(rateParityAlert({ currency_symbol: null, currency_iso: "AED" }))).toContain("AED 88.00");
        });
    });

    test.each(NON_LATIN_LANGS)("in %s renders every word from _EMAIL_LABELS or the request", async (lang) => {
        const body = rateParityAlert();
        const { html } = await send(body, lang, markedLabels("_EMAIL_LABELS"));

        expect([untranslatedWords(html, [body]), rawLabelKeys(html)]).toEqual([[], []]);
    });

    test.each([
        ["en", "left"],
        ["ar", "right"],
    ])("in %s the bars start from the %s", async (lang, side) => {
        const { html } = await send(rateParityAlert(), lang);
        const charts = html.match(/<table[^>]*dir="(?:ltr|rtl)"[^>]*>/g);

        expect([new Set(charts.map((table) => table.match(/dir="(\w+)"/)[1])), html.includes(`<td align="${side}"`)]).toEqual([
            new Set([side === "right" ? "rtl" : "ltr"]),
            true,
        ]);
    });

    test.each([
        ["without the property's name", { property_name: "" }],
        ["without channels", { channels: undefined }],
        ["with a date that isn't one", { checkin_date: "20-Dec-2026" }],
        ["where no channel is cheaper than the hotel's website", { direct_nightly: 88 }],
    ])("a request %s answers 400, so that no such alert is sent", async (_name, overrides) => {
        const { status, html } = await send(rateParityAlert(overrides));

        expect([status, JSON.parse(html).error]).toEqual([400, "Validation failed"]);
    });

    test("a request without a token gets no email", async () => {
        gateway = installEmailGateway();
        const request = emailRequest("rate-parity-alert", { lang: "en" }, { body: rateParityAlert() });
        request.headers.delete("Authorization");

        expect((await POST(request)).status).toBe(500);
    });
});
