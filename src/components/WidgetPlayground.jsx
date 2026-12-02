"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { CheckIcon, CopyIcon, LoaderCircleIcon } from "@/components/icons";
import { Input } from "@/components/input";
import { NativeSelect, NativeSelectOption } from "@/components/native-select";
import { escapeAttribute, filtersFromSearchParams, htmlMarkup, isRtlLanguage, POSITIONS, propertyLookup, searchFromFilters, WIDGET_SCRIPT, widgetAttributes } from "@/lib/widget-playground";

/** The languages the widget offers, by igloorooms code (`ua` is Ukrainian). */
const LANGUAGES = [
    { code: "en", name: "English" },
    { code: "fr", name: "French" },
    { code: "ar", name: "Arabic" },
    { code: "de", name: "German" },
    { code: "es", name: "Spanish" },
    { code: "it", name: "Italian" },
    { code: "el", name: "Greek" },
    { code: "ru", name: "Russian" },
    { code: "ua", name: "Ukrainian" },
    { code: "pl", name: "Polish" },
    { code: "he", name: "Hebrew" },
];

/** How long the widget may take to render before the preview says it didn't load. */
const WIDGET_TIMEOUT_MS = 20000;

/** The filters, grouped the way the panel shows them. `select` fields are drop-downs, the rest text. */
const SECTIONS = [
    {
        title: "Property",
        fields: [
            { name: "p", label: "Property aname" },
            { name: "perma_link", label: "Permalink" },
            { name: "propertyId", label: "Property ID", inputMode: "numeric" },
        ],
    },
    {
        title: "Display",
        fields: [
            { name: "language", label: "Language", select: "language" },
            { name: "delay", label: "Fade-in delay (ms)", inputMode: "numeric" },
        ],
    },
    {
        title: "Booking",
        fields: [{ name: "roomTypeId", label: "Room type", select: "roomType" }, { name: "aff", label: "Affiliate" }],
    },
    {
        title: "Level-2 search",
        fields: [
            { name: "pool", label: "Pool" },
            { name: "l", label: "Cities" },
        ],
    },
];

const LEGEND_CLASS = "float-left mb-3 w-full text-xs font-semibold uppercase tracking-wide text-muted-foreground";

/** Identifies the property the widget shows, so the room types reload only when it changes. */
const lookupKeyOf = (filters) => JSON.stringify(propertyLookup(filters));

/**
 * Filters beside a live `<ir-widget>`: each change remounts the widget with the new props
 * and keeps them in the page's URL, so the address bar is a shareable link to this setup.
 *
 * @param {{ aname: string, initialFilters: ReturnType<typeof filtersFromSearchParams> }} props
 */
export default function WidgetPlayground({ aname, initialFilters }) {
    const [filters, setFilters] = useState(initialFilters);
    // The text fields are uncontrolled; a new key redraws them from `filters`.
    const [formKey, setFormKey] = useState(0);
    const attributes = JSON.stringify(widgetAttributes(filters));
    const widget = useWidgetPreview(attributes);
    const roomTypes = useRoomTypes(lookupKeyOf(filters));

    const show = (next) => {
        setFilters(next);
        window.history.replaceState(null, "", `${location.pathname}${searchFromFilters(next, { aname })}`);
    };
    const apply = (form) => {
        const next = filtersFromSearchParams(Object.fromEntries(new FormData(form)), { aname });
        // A room type belongs to its property: another property starts from all its rooms.
        if (lookupKeyOf(next) !== lookupKeyOf(filters)) next.roomTypeId = "";
        show(next);
    };
    const reset = () => {
        show(filtersFromSearchParams({}, { aname }));
        setFormKey((key) => key + 1);
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-100 text-foreground lg:grid lg:grid-cols-[22rem_minmax(0,1fr)]">
            {/* First in the page so phones show the widget before the filters. */}
            <main className="flex min-w-0 flex-col gap-5 p-4 sm:p-6 lg:col-start-2 lg:row-start-1 lg:p-8">
                <section className="relative min-h-80 overflow-hidden rounded-xl border border-border bg-slate-50 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] bg-[length:16px_16px] p-4 shadow-sm sm:p-6">
                    <div ref={widget.ref} />
                    {filters.position === "fixed" && widget.status === "ready" && (
                        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
                            The floating widget is pinned to the page itself, not to this frame.
                        </p>
                    )}
                    {widget.status !== "ready" && (
                        <div className="absolute inset-0 grid place-items-center bg-white/70 p-6 backdrop-blur-[1px]">
                            {widget.status === "loading" ? (
                                <span role="status" className="flex items-center gap-2 text-sm text-slate-600">
                                    <LoaderCircleIcon className="size-5 animate-spin text-sky-600" />
                                    Loading widget…
                                </span>
                            ) : (
                                <div role="alert" className="flex max-w-sm flex-col items-center gap-3 text-center text-sm text-slate-600">
                                    <p>The widget didn&apos;t load. Check the property and the widget script, then try again.</p>
                                    <Button variant="outline" onClick={widget.reload}>
                                        Reload widget
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <CodeBlock title="Script" tag={WIDGET_SCRIPT.tag} attributes={WIDGET_SCRIPT.attributes} />
                <CodeBlock title="Embed code" tag="ir-widget" attributes={JSON.parse(attributes)} multiline />
            </main>

            <aside className="border-t border-border bg-background lg:sticky lg:top-0 lg:col-start-1 lg:row-start-1 lg:h-screen lg:overflow-y-auto lg:border-r lg:border-t-0">
                <form
                    key={formKey}
                    className="flex min-h-full flex-col"
                    onSubmit={(event) => {
                        event.preventDefault();
                        apply(event.currentTarget);
                    }}
                >
                    <div className="flex items-center justify-between border-b border-border py-3 pl-5 pr-3">
                        <h2 className="text-base font-semibold">Filters</h2>
                        <Button variant="ghost" size="sm" onClick={reset}>
                            Reset
                        </Button>
                    </div>

                    <div className="flex-1 divide-y divide-slate-100">
                        <fieldset className="px-5 py-5">
                            <legend className={LEGEND_CLASS}>Position</legend>
                            <div className="clear-both grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                                {POSITIONS.map((position) => (
                                    <label key={position} className="cursor-pointer">
                                        <input
                                            type="radio"
                                            name="position"
                                            value={position}
                                            className="peer sr-only"
                                            defaultChecked={filters.position === position}
                                            onChange={(event) => apply(event.currentTarget.form)}
                                        />
                                        <span className="block rounded-md px-3 py-1 text-center text-sm text-slate-600 transition peer-checked:bg-background peer-checked:font-medium peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                                            {position === "fixed" ? "Floating" : "Inline"}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        {SECTIONS.map(({ title, fields }) => (
                            <fieldset key={title} className="px-5 py-5">
                                <legend className={LEGEND_CLASS}>{title}</legend>
                                <div className="clear-both flex flex-col gap-4">
                                    {fields.map(({ name, label, inputMode, select }) =>
                                        select === "language" ? (
                                            <LanguageField key={name} name={name} label={label} value={filters[name]} onChange={(event) => apply(event.currentTarget.form)} />
                                        ) : select === "roomType" ? (
                                            <RoomTypeField
                                                key={name}
                                                name={name}
                                                label={label}
                                                value={filters[name]}
                                                roomTypes={roomTypes}
                                                onChange={(event) => apply(event.currentTarget.form)}
                                            />
                                        ) : (
                                            <label key={name} className="flex flex-col gap-1.5">
                                                <span className="text-sm font-medium text-slate-700">{label}</span>
                                                <Input
                                                    name={name}
                                                    inputMode={inputMode}
                                                    autoComplete="off"
                                                    spellCheck={false}
                                                    defaultValue={filters[name]}
                                                    onBlur={(event) => apply(event.currentTarget.form)}
                                                />
                                            </label>
                                        ),
                                    )}
                                </div>
                            </fieldset>
                        ))}
                    </div>

                    <div className="sticky bottom-0 border-t border-border bg-background/95 px-5 py-4 backdrop-blur">
                        <Button type="submit" size="lg" className="w-full">
                            Apply
                        </Button>
                    </div>
                </form>
            </aside>
        </div>
    );
}

/** A copyable HTML tag, shown coloured as HTML but never run on this page. */
function CodeBlock({ title, tag, attributes, multiline = false }) {
    return (
        <section className="overflow-hidden rounded-xl bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pl-4 pr-2">
                <h2 className="text-sm font-medium text-slate-300">{title}</h2>
                <CopyButton text={htmlMarkup(tag, attributes, { multiline })} />
            </div>
            <pre className="overflow-x-auto px-4 py-3 font-mono text-[0.8rem] leading-relaxed">
                <HtmlCode tag={tag} attributes={attributes} multiline={multiline} />
            </pre>
        </section>
    );
}

/** `htmlMarkup(tag, attributes, { multiline })`, spelled out with colours, so what's shown is what's copied. */
function HtmlCode({ tag, attributes, multiline }) {
    const entries = Object.entries(attributes);
    const separator = multiline ? "\n    " : " ";
    const punctuation = (text) => <span className="text-slate-500">{text}</span>;
    const tagName = <span className="text-sky-400">{tag}</span>;

    return (
        <code className="text-slate-100">
            {punctuation("<")}
            {tagName}
            {entries.map(([name, value]) => (
                <Fragment key={name}>
                    {separator}
                    <span className="text-sky-200">{name}</span>
                    {punctuation("=")}
                    <span className="text-orange-300">&quot;{escapeAttribute(value)}&quot;</span>
                </Fragment>
            ))}
            {multiline && entries.length ? "\n" : ""}
            {punctuation("></")}
            {tagName}
            {punctuation(">")}
        </code>
    );
}

/**
 * Mounts a fresh `<ir-widget>` with `attributes` (a JSON object) and reports when it has rendered.
 * The widget reads its props once when it loads, and a fixed one moves itself to <body>,
 * out of React's reach: so every change mounts a new element by hand and removes the old one.
 */
function useWidgetPreview(attributes) {
    const ref = useRef(null);
    const [status, setStatus] = useState("loading");
    const [mount, setMount] = useState(0);

    useEffect(() => {
        setStatus("loading");
        const widget = document.createElement("ir-widget");
        const props = JSON.parse(attributes);
        for (const [name, value] of Object.entries(props)) widget.setAttribute(name, value);
        // A site sets `dir` on its own page; here the widget gets it itself, which also holds once a floating one moves to <body>.
        widget.dir = isRtlLanguage(props.language) ? "rtl" : "ltr";
        ref.current.appendChild(widget);

        let current = true;
        const timeout = setTimeout(() => current && setStatus("failed"), WIDGET_TIMEOUT_MS);
        customElements
            .whenDefined("ir-widget")
            // Stencil resolves componentOnReady once the element has rendered.
            .then(() => widget.componentOnReady?.())
            .then(
                () => {
                    if (!current) return;
                    clearTimeout(timeout);
                    setStatus("ready");
                },
                () => current && setStatus("failed"),
            );
        return () => {
            current = false;
            clearTimeout(timeout);
            widget.remove();
        };
    }, [attributes, mount]);

    return { ref, status, reload: () => setMount((n) => n + 1) };
}

/**
 * The room types of the property `lookupKey` names (see `lookupKeyOf`), loaded again whenever it changes.
 *
 * @returns {{ status: "none" | "loading" | "ready" | "failed", options: { id: string, name: string }[], retry: () => void }}
 */
function useRoomTypes(lookupKey) {
    const [result, setResult] = useState({ key: null, status: "loading", options: [] });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const lookup = JSON.parse(lookupKey);
        if (!lookup) return;
        const request = new AbortController();
        setResult({ key: lookupKey, status: "loading", options: [] });
        fetch(`/api/widget/room-types?${new URLSearchParams({ aname: lookup.aname, perma_link: lookup.perma_link, id: String(lookup.id) })}`, {
            signal: request.signal,
        })
            .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`room types answered ${response.status}`))))
            .then(
                ({ roomTypes }) => setResult({ key: lookupKey, status: "ready", options: roomTypes }),
                () => !request.signal.aborted && setResult({ key: lookupKey, status: "failed", options: [] }),
            );
        // A newer property's request supersedes this one.
        return () => request.abort();
    }, [lookupKey, attempt]);

    const retry = () => setAttempt((n) => n + 1);
    if (JSON.parse(lookupKey) === null) return { status: "none", options: [], retry };
    // Until this property's answer arrives, the previous property's room types don't apply.
    if (result.key !== lookupKey) return { status: "loading", options: [], retry };
    return { status: result.status, options: result.options, retry };
}

/** The language select. A code a link carries that isn't listed stays selectable, so it isn't lost. */
function LanguageField({ name, label, value, onChange }) {
    const known = LANGUAGES.some(({ code }) => code === value);
    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor="widget-language" className="text-sm font-medium text-slate-700">
                {label}
            </label>
            <NativeSelect id="widget-language" name={name} value={value} onChange={onChange} className="w-full">
                {!known && <NativeSelectOption value={value}>{value || "Widget default"}</NativeSelectOption>}
                {LANGUAGES.map(({ code, name: languageName }) => (
                    <NativeSelectOption key={code} value={code}>
                        {languageName}
                    </NativeSelectOption>
                ))}
            </NativeSelect>
        </div>
    );
}

/** The room-type select, listing the room types of the property the widget shows. */
function RoomTypeField({ name, label, value, roomTypes, onChange }) {
    const { status, options, retry } = roomTypes;
    const known = options.some((option) => option.id === value);

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor="widget-room-type" className="flex items-center justify-between text-sm font-medium text-slate-700">
                {label}
                {status === "loading" && <LoaderCircleIcon className="size-3.5 animate-spin text-muted-foreground" />}
            </label>
            <NativeSelect id="widget-room-type" name={name} value={value} onChange={onChange} aria-busy={status === "loading"} className="w-full">
                <NativeSelectOption value="">Default</NativeSelectOption>
                {value && !known && <NativeSelectOption value={value}>Room type {value}</NativeSelectOption>}
                {options.map(({ id, name: roomTypeName }) => (
                    <NativeSelectOption key={id} value={id}>
                        {roomTypeName}
                    </NativeSelectOption>
                ))}
            </NativeSelect>
            {/* Not a hint: without it a failed load would look like a property with no room types. */}
            {status === "failed" && (
                <small role="alert" className="flex items-center gap-1 text-xs text-destructive">
                    Couldn&apos;t load the room types.
                    <Button variant="link" size="xs" onClick={retry} className="h-auto px-0 text-destructive">
                        Retry
                    </Button>
                </small>
            )}
        </div>
    );
}

/** Copies `text` to the clipboard and says, for a moment, whether it worked. */
function CopyButton({ text }) {
    const [state, setState] = useState(null);

    useEffect(() => {
        if (!state) return;
        const timeout = setTimeout(() => setState(null), 2000);
        return () => clearTimeout(timeout);
    }, [state]);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setState({ copied: true });
        } catch {
            setState({ copied: false });
        }
    };

    return (
        <Button variant="ghost" size="sm" onClick={copy} className="text-slate-300 hover:bg-white/10 hover:text-white">
            {state?.copied ? <CheckIcon className="text-emerald-400" /> : <CopyIcon />}
            <span aria-live="polite">{state ? (state.copied ? "Copied" : "Copy failed") : "Copy code"}</span>
        </Button>
    );
}
