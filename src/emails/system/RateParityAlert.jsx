import React from 'react'
import EmailContainer from '../components/EmailContainer'
import SystemHeader from './SystemHeader'
import EmailText from '../components/EmailText'
import RateBars from './RateBars'

/**
 * Tells a hotel that other channels sell it on Google Hotels for less than its own website.
 *
 * @param {object} props
 * @param {object} props.alert - The body of the request, as `RateParityAlertSchema` parses it.
 */
export default function RateParityAlert({ alert, i18n, connectedMpo }) {
    const { t, lang, dir, formatDate } = i18n;
    const nights = t.plural(alert.los_nights, "Lcz_Night", "Lcz_Nights");
    return (
        <EmailContainer lang={lang} dir={dir} connectedMpo={connectedMpo}>
            <SystemHeader name={alert.property_name} connectedMpo={connectedMpo} />
            <EmailText color='red' variant='title'>{t("Lcz_RateParityAlert")}</EmailText>
            <EmailText>{t("Lcz_RateParityPctHigher", alert.pct_higher, alert.lowest_ota_name)}</EmailText>
            <EmailText>
                <b>{t("Lcz_StayDates")}:</b> {formatDate(alert.checkin_date, "dmy")} – {formatDate(alert.checkout_date, "dmy")} ({alert.los_nights} {nights})
                <br />
                <b>{t("Lcz_RateParityCheckedOn")}:</b> {alert.run_date_display}
            </EmailText>
            <RateBars alert={alert} i18n={i18n} />
        </EmailContainer>
    )
}
