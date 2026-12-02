import { afterEach, describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import WidgetPage from "./page";
import { installFakeGateway } from "@/test/helpers/fake-gateway";

const PROPERTY = { perma_link: "demo-hotel", is_be_enabled: true };

describe("widget playground page", () => {
    let gateway;
    const savedEnv = { APP_ENV: process.env.APP_ENV, SITE_DOMAIN: process.env.SITE_DOMAIN };
    afterEach(() => {
        gateway?.restore();
        for (const [name, value] of Object.entries(savedEnv)) {
            if (value === undefined) delete process.env[name];
            else process.env[name] = value;
        }
    });

    const open = async ({ env, property = PROPERTY, searchParams = {} }) => {
        process.env.APP_ENV = env;
        delete process.env.SITE_DOMAIN;
        gateway = installFakeGateway({ "/Get_BE_Token": "token", "/Get_Exposed_Property": property });
        return WidgetPage({ params: { domain: "a35.bookingmystay.com", id: "a35" }, searchParams });
    };
    const redirectOf = (promise) => promise.then(() => null, (error) => error.digest ?? String(error));

    describe("outside testing", () => {
        test.each(["production", ""])("with APP_ENV=%j it sends the visitor to the property's site", async (env) => {
            const target = await redirectOf(open({ env, searchParams: { position: "fixed" } }));

            expect(target).toContain("https://demo-hotel.bookingmystay.com;");
        });

        test("an unknown property is left to the property page, which knows where to send it", async () => {
            const target = await redirectOf(open({ env: "production", property: null }));

            expect(target).toContain(";/a35;");
        });
    });

    describe("in testing", () => {
        /** The value the playground's filter field `name`, a text field or a select, opens with. */
        const fieldValue = (html, name) => {
            const select = html.match(new RegExp(`<select[^>]*name="${name}"[\\s\\S]*?</select>`))?.[0];
            if (select) return select.match(/<option[^>]*value="([^"]*)"[^>]*selected=""/)?.[1];
            const input = html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0] ?? "";
            return input.match(/value="([^"]*)"/)?.[1];
        };

        test("opens the playground on the route's property, without asking the gateway", async () => {
            const html = renderToStaticMarkup(await open({ env: "testing" }));

            expect([fieldValue(html, "p"), fieldValue(html, "language"), gateway.requests.length]).toEqual(["a35", "en", 0]);
        });

        test("the filters open with the values in the URL", async () => {
            const html = renderToStaticMarkup(await open({ env: "testing", searchParams: { p: "a35,a36", language: "fr", pool: "beirut" } }));

            expect([fieldValue(html, "p"), fieldValue(html, "language"), fieldValue(html, "pool")]).toEqual(["a35,a36", "fr", "beirut"]);
        });
    });
});
