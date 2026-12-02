import { NextResponse } from "next/server";
import { logApiError } from "@/logger";
import { getExposedProperty } from "@/lib/actions";
import { isTestingEnvironment } from "@/lib/app-env";
import { roomTypeOptions } from "@/lib/widget-playground";

export const dynamic = "force-dynamic";

/**
 * The room types of the property the `/[id]/widget` playground shows, looked up by the
 * `aname`, `perma_link` and `id` that `propertyLookup` gives. The playground is a testing
 * tool, so elsewhere this route doesn't exist.
 */
export async function GET(req) {
    if (!isTestingEnvironment()) return new Response(null, { status: 404 });

    const params = new URL(req.url).searchParams;
    const id = Number(params.get("id") ?? 1);
    if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "id must be a positive whole number" }, { status: 400 });

    try {
        const property = await getExposedProperty({ aName: params.get("aname") ?? "", perma_link: params.get("perma_link") ?? "", id });
        return NextResponse.json({ roomTypes: roomTypeOptions(property) });
    } catch (error) {
        logApiError(error, req);
        return NextResponse.json({ error: "Couldn't load the property's room types" }, { status: 502 });
    }
}
