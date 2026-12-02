import { describe, expect, test } from "bun:test";
import { filtersFromSearchParams, htmlMarkup, isRtlLanguage, propertyLookup, roomTypeOptions, searchFromFilters, WIDGET_SCRIPT, widgetAttributes, widgetMarkup } from "./widget-playground";

describe("widget playground filters", () => {
    test("with no query the widget shows the route's property, inline, in English", () => {
        expect(filtersFromSearchParams({}, { aname: "a35" })).toEqual({
            p: "a35",
            perma_link: "",
            propertyId: "",
            language: "en",
            position: "block",
            roomTypeId: "",
            aff: "",
            delay: "",
            pool: "",
            l: "",
        });
    });

    test("the query sets the widget's props and ignores anything else", () => {
        const filters = filtersFromSearchParams(
            { p: "a35,a36", language: "fr", position: "fixed", propertyId: "2", delay: "0", pool: "beirut", l: "hamra", utm_source: "x" },
            { aname: "a35" },
        );

        expect(filters).toMatchObject({ p: "a35,a36", language: "fr", position: "fixed", propertyId: "2", delay: "0", pool: "beirut", l: "hamra" });
        expect(filters).not.toHaveProperty("utm_source");
    });

    test("a position the widget doesn't know falls back to inline", () => {
        expect(filtersFromSearchParams({ position: "sticky" }, { aname: "a35" }).position).toBe("block");
    });
});

describe("widget attributes", () => {
    test("each filter becomes the attribute the widget reads, under its attribute name", () => {
        const filters = filtersFromSearchParams(
            { p: "a35", perma_link: "demo-hotel", propertyId: "2", language: "fr", position: "fixed", roomTypeId: "10", aff: "aff1", delay: "0", pool: "beirut", l: "hamra" },
            { aname: "a35" },
        );

        expect(widgetAttributes(filters)).toEqual({
            p: "a35",
            perma_link: "demo-hotel",
            "property-id": "2",
            language: "fr",
            position: "fixed",
            "room-type-id": "10",
            aff: "aff1",
            delay: "0",
            pool: "beirut",
            l: "hamra",
        });
    });

    test("a blank filter leaves the widget's own default in place", () => {
        expect(widgetAttributes(filtersFromSearchParams({}, { aname: "a35" }))).toEqual({ p: "a35", language: "en", position: "block" });
    });
});

describe("playground link", () => {
    test("carries only what differs from the route's defaults", () => {
        const filters = { ...filtersFromSearchParams({}, { aname: "a35" }), language: "fr", position: "fixed", pool: "beirut" };

        expect(searchFromFilters(filters, { aname: "a35" })).toBe("?language=fr&position=fixed&pool=beirut");
    });

    test("the defaults give a bare link", () => {
        expect(searchFromFilters(filtersFromSearchParams({}, { aname: "a35" }), { aname: "a35" })).toBe("");
    });

    test("another property than the route's own is kept", () => {
        const filters = { ...filtersFromSearchParams({}, { aname: "a35" }), p: "a35,a36" };

        expect(searchFromFilters(filters, { aname: "a35" })).toBe("?p=a35%2Ca36");
    });

    test("reading the link back gives the same filters", () => {
        const filters = { ...filtersFromSearchParams({}, { aname: "a35" }), p: "", language: "ar", roomTypeId: "10", delay: "0" };
        const searchParams = Object.fromEntries(new URLSearchParams(searchFromFilters(filters, { aname: "a35" })));

        expect(filtersFromSearchParams(searchParams, { aname: "a35" })).toEqual(filters);
    });
});

describe("the property whose room types are offered", () => {
    const lookup = (query) => propertyLookup(filtersFromSearchParams(query, { aname: "a35" }));

    test("is the aname the widget shows", () => {
        expect(lookup({})).toEqual({ aname: "a35", perma_link: "", id: 1 });
    });

    test("without an aname, is found by permalink or ID", () => {
        expect([lookup({ p: "", perma_link: "demo-hotel" }), lookup({ p: "", propertyId: "42" })]).toEqual([
            { aname: "", perma_link: "demo-hotel", id: 1 },
            { aname: "", perma_link: "", id: 42 },
        ]);
    });

    test("is none for a property picker, or when nothing names a property", () => {
        expect([lookup({ p: "a35, a36" }), lookup({ p: "" }), lookup({ p: "", propertyId: "abc" })]).toEqual([null, null, null]);
    });
});

describe("room type options", () => {
    test("list each active, real room type by its ID as the widget takes it", () => {
        const property = {
            roomtypes: [
                { id: 11, name: "Deluxe", is_active: true, is_virtual: false },
                { id: 12, name: "Suite", is_active: false, is_virtual: false },
                { id: 13, name: "Any room", is_active: true, is_virtual: true },
                { id: 14, name: "Unknown state" },
            ],
        };

        expect(roomTypeOptions(property)).toEqual([{ id: "11", name: "Deluxe" }]);
    });

    test("are none for an unknown property", () => {
        expect([roomTypeOptions(null), roomTypeOptions({ roomtypes: null })]).toEqual([[], []]);
    });
});

describe("widget markup", () => {
    test("puts each attribute on its own line", () => {
        expect(widgetMarkup(filtersFromSearchParams({}, { aname: "a35" }))).toBe('<ir-widget\n    p="a35"\n    language="en"\n    position="block"\n></ir-widget>');
    });

    test("escapes quotes so the tag stays valid", () => {
        expect(widgetMarkup({ ...filtersFromSearchParams({}, { aname: "a35" }), aff: 'a"b' })).toContain('aff="a&quot;b"');
    });
});

describe("widget script", () => {
    test("is the module script that defines the widget", () => {
        expect(htmlMarkup(WIDGET_SCRIPT.tag, WIDGET_SCRIPT.attributes)).toBe('<script type="module" src="https://www.igloorooms.com/be.js"></script>');
    });
});

describe("text direction", () => {
    test("arabic and hebrew run right to left, other languages left to right", () => {
        expect(["ar", "he", "AR", "en", "fr", "ua", ""].map(isRtlLanguage)).toEqual([true, true, true, false, false, false, false]);
    });
});
