import React from 'react'
import RateParityAlert from '../system/RateParityAlert'
import { createLabels, EMAIL_LABELS } from "@/lib/labels";
import { rateParityAlert } from "@/test/fixtures/rate-parity";

export default function RateParityAlertPreview() {
    return (
        <RateParityAlert alert={rateParityAlert()} i18n={createLabels(EMAIL_LABELS, "en")} />
    )
}
