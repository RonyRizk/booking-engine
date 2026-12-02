import { redirect } from "next/navigation";
import { errorLogger } from "@/logger";
import { getExposedProperty } from "@/lib/actions";
import { isTestingEnvironment, siteUrl } from "@/lib/app-env";
import { filtersFromSearchParams } from "@/lib/widget-playground";
import WidgetPlayground from "@/components/WidgetPlayground";

/** The `<ir-widget>` playground: a testing tool, so elsewhere it sends visitors to the property's site. */
export default async function WidgetPage({ params, searchParams }) {
    if (isTestingEnvironment()) {
        return <WidgetPlayground aname={params.id} initialFilters={filtersFromSearchParams(searchParams, { aname: params.id })} />;
    }
    let property = null;
    try {
        property = await getExposedProperty({ perma_link: "", aName: params.id });
    } catch (error) {
        errorLogger.log(error);
    }
    redirect(property?.perma_link ? siteUrl(property.perma_link) : `/${params.id}`);
}
