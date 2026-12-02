import { afterEach, describe, expect, test } from "bun:test";
import { GET } from "./route";
import { installFakeGateway } from "@/test/helpers/fake-gateway";

const PROPERTY = { roomtypes: [{ id: 11, name: "Deluxe", is_active: true, is_virtual: false }] };

describe("playground room types", () => {
    let gateway;
    const savedEnv = process.env.APP_ENV;
    afterEach(() => {
        gateway?.restore();
        if (savedEnv === undefined) delete process.env.APP_ENV;
        else process.env.APP_ENV = savedEnv;
    });

    const get = async (env, query, property = PROPERTY) => {
        process.env.APP_ENV = env;
        gateway = installFakeGateway({ "/Get_BE_Token": "token", "/Get_Exposed_Property": property });
        const response = await GET(new Request(`http://localhost/api/widget/room-types?${new URLSearchParams(query)}`));
        return { status: response.status, body: response.status === 404 ? null : await response.json() };
    };

    test("in testing, are the looked-up property's room types", async () => {
        const { status, body } = await get("testing", { aname: "", perma_link: "", id: "42" });

        expect([status, body]).toEqual([200, { roomTypes: [{ id: "11", name: "Deluxe" }] }]);
        expect(gateway.requests.at(-1).body).toMatchObject({ aname: "", perma_link: "", id: 42 });
    });

    test("an ID that isn't a positive whole number is refused before asking the gateway", async () => {
        const { status } = await get("testing", { aname: "a35", id: "abc" });

        expect([status, gateway.requests.length]).toEqual([400, 0]);
    });

    test("a failed lookup answers 502", async () => {
        const { status } = await get("testing", { aname: "a35", id: "1" }, () => {
            throw new Error("network down");
        });

        expect(status).toBe(502);
    });

    test("outside testing, the route doesn't exist and the gateway is never asked", async () => {
        const { status } = await get("production", { aname: "a35", id: "1" });

        expect([status, gateway.requests.length]).toEqual([404, 0]);
    });
});
