import { errorLogger } from "@/logger";
import InvoicePage from "../../../../components/InvoicePage";
import { getExposedProperty } from "../../../../lib/actions";
import { redirect } from "next/navigation";
import React from "react";

export default async function page({ params, searchParams }) {
  const { e, s, lang, b, mode, due_amount } = searchParams ?? {};
  const aname = params.id
  let property;
  try {
    property = await getExposedProperty({ perma_link: "", aName: aname })
  } catch (error) {
    errorLogger.log(error)
  }

  if (!property) {
    redirect("/iglooroom?status=notfound")
  }
  if (!property?.is_be_enabled) {
    redirect("/iglooroom?status=notactive")
  }
  if (!searchParams) {
    // The domain's own root may be another property: send the guest to this one's page.
    redirect(`/${aname}`)
  }
  return (
    <InvoicePage
      mode={mode}
      dueAmount={due_amount}
      perma_link={property.perma_link}
      aName={aname}
      language={lang}
      email={e}
      bookingNbr={b}
      propertyId={property.id ?? 42}
      status={s}
      headerMessageShown={true}
    />
  );
}
