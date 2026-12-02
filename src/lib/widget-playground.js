/**
 * The `/[id]/widget` playground's filters: the `<ir-widget>` props, kept as the strings
 * the filter inputs edit and the query string carries.
 */

/** Where the widget sits: `fixed` floats it over the page, `block` keeps it in the flow. */
export const POSITIONS = ["block", "fixed"];

const DEFAULT_FILTERS = {
    p: "",
    perma_link: "",
    propertyId: "",
    language: "en",
    position: "block",
    roomTypeId: "",
    aff: "",
    delay: "",
    pool: "",
    l: "",
};

/**
 * The filters a playground URL sets; the property defaults to the route's own `aname`.
 *
 * @param {Record<string, string | string[] | undefined>} searchParams
 * @param {{ aname: string }} route
 */
export const filtersFromSearchParams = (searchParams, { aname }) => {
    const filters = { ...DEFAULT_FILTERS, p: aname };
    for (const name of Object.keys(DEFAULT_FILTERS)) {
        const value = [searchParams?.[name]].flat()[0];
        if (typeof value === "string") filters[name] = value.trim();
    }
    if (!POSITIONS.includes(filters.position)) filters.position = DEFAULT_FILTERS.position;
    return filters;
};

/** igloorooms language codes written right to left. */
const RTL_LANGUAGES = ["ar", "he", "fa", "ur"];

/** Whether the widget's text in `language` (an igloorooms code) runs right to left. */
export const isRtlLanguage = (language) => RTL_LANGUAGES.includes(language?.trim().toLowerCase());

/** The HTML attribute each filter sets: Stencil's dash-case of the prop, as the widget's readme lists them. */
const ATTRIBUTE_NAMES = { propertyId: "property-id", roomTypeId: "room-type-id" };

/**
 * The `<ir-widget>` attributes the filters set. A blank filter is left out so the
 * widget keeps its own default.
 *
 * @param {ReturnType<typeof filtersFromSearchParams>} filters
 * @returns {Record<string, string>}
 */
export const widgetAttributes = (filters) =>
    Object.fromEntries(
        Object.entries(filters)
            .filter(([, value]) => value !== "")
            .map(([name, value]) => [ATTRIBUTE_NAMES[name] ?? name, value]),
    );

/**
 * The query string that reopens the playground with these filters, e.g. `?language=fr`.
 * Values matching the route's defaults are left out, so the defaults give `""`.
 *
 * @param {ReturnType<typeof filtersFromSearchParams>} filters
 * @param {{ aname: string }} route
 */
export const searchFromFilters = (filters, route) => {
    const defaults = filtersFromSearchParams({}, route);
    const query = new URLSearchParams(Object.entries(filters).filter(([name, value]) => value !== defaults[name])).toString();
    return query ? `?${query}` : "";
};

/**
 * The property the widget shows, as `Get_Exposed_Property` looks it up, so the playground
 * can list its room types. A single aname comes first, as in the widget; a permalink or
 * an ID is read without one. Several anames make a property picker, with no one property.
 *
 * @param {ReturnType<typeof filtersFromSearchParams>} filters
 * @returns {{ aname: string, perma_link: string, id: number } | null}
 */
export const propertyLookup = ({ p, perma_link, propertyId }) => {
    const anames = p.split(",").map((aname) => aname.trim()).filter(Boolean);
    if (anames.length > 1) return null;
    const id = Number(propertyId);
    const hasId = propertyId !== "" && Number.isInteger(id) && id > 0;
    if (!anames.length && !perma_link && !hasId) return null;
    return { aname: anames[0] ?? "", perma_link, id: hasId ? id : 1 };
};

/**
 * The room types a guest can book, as the room-type picker offers them: active ones only,
 * and no virtual ones.
 *
 * @param {{ roomtypes?: { id: number, name: string, is_active?: boolean, is_virtual?: boolean }[] | null } | null} property
 * @returns {{ id: string, name: string }[]}
 */
export const roomTypeOptions = (property) =>
    (property?.roomtypes ?? []).filter(({ is_active, is_virtual }) => is_active === true && is_virtual !== true).map(({ id, name }) => ({ id: String(id), name }));

/** `value` as it sits between an attribute's double quotes. */
export const escapeAttribute = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

/**
 * An element's opening and closing tags, as a site's HTML would carry them. `multiline`
 * puts each attribute on its own line, for a tag with many.
 *
 * @param {string} tag
 * @param {Record<string, string>} attributes
 * @param {{ multiline?: boolean }} [options]
 */
export const htmlMarkup = (tag, attributes, { multiline = false } = {}) => {
    const separator = multiline ? "\n    " : " ";
    const attributeText = Object.entries(attributes)
        .map(([name, value]) => `${separator}${name}="${escapeAttribute(value)}"`)
        .join("");
    return `<${tag}${attributeText}${multiline && attributeText ? "\n" : ""}></${tag}>`;
};

/** The `<script>` a site loads once so its `<ir-widget>` tags turn into the widget. */
export const WIDGET_SCRIPT = { tag: "script", attributes: { type: "module", src: "https://www.igloorooms.com/be.js" } };

/**
 * The `<ir-widget>` tag these filters produce, one attribute per line, to paste into a site.
 *
 * @param {ReturnType<typeof filtersFromSearchParams>} filters
 */
export const widgetMarkup = (filters) => htmlMarkup("ir-widget", widgetAttributes(filters), { multiline: true });
