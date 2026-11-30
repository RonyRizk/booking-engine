import { afterEach, expect, test } from "bun:test";
import BookedPage from "./page";
import { installFakeGateway } from "@/test/helpers/fake-gateway";
import { renderServer } from "@/test/helpers/render";

const PROPERTY = { id: 42, perma_link: "demo-hotel", is_be_enabled: true };
const PAYMENT_LINK = { b: "80347800505", e: "guest@example.com", lang: "fr", mode: "payment", due_amount: "250.5" };

let gateway;
afterEach(() => {
    gateway?.restore();
});

const open = ({ property = PROPERTY, searchParams = PAYMENT_LINK } = {}) => {
    gateway = installFakeGateway({ "/Get_BE_Token": "token", "/Get_Exposed_Property": property });
    return BookedPage({ params: { domain: "test.bookingmystay.com", id: "a35" }, searchParams });
};
const redirectOf = (promise) => promise.then(() => null, (error) => error.digest ?? String(error));

test("looks the property up by the aname in the path, not by the domain", async () => {
    await open();

    const lookup = gateway.requests.find((r) => r.endpoint === "/Get_Exposed_Property").body;
    expect([lookup.aname, lookup.perma_link]).toEqual(["a35", ""]);
});

test("a payment link opens the booking's invoice for the due amount", async () => {
    const html = await renderServer(await open());

    expect([
        'a-name="a35"',
        'perma_link="demo-hotel"',
        'booking-nbr="80347800505"',
        'email="guest@example.com"',
        'language="fr"',
        'mode="payment"',
        'due-amount="250.5"',
    ].filter((text) => !html.includes(text))).toEqual([]);
});

test("a property that isn't found says so", async () => {
    expect(await redirectOf(open({ property: null }))).toContain("/iglooroom?status=notfound");
});

test("a property with booking disabled says so", async () => {
    expect(await redirectOf(open({ property: { ...PROPERTY, is_be_enabled: false } }))).toContain("/iglooroom?status=notactive");
});

// Next always passes searchParams; this guards a caller that doesn't.
test("without search params it sends the guest to the property's page, not the domain's root", async () => {
    expect(await redirectOf(open({ searchParams: null }))).toContain(";/a35;");
});
