import React from 'react'
import { formatAmount } from '@/lib/utils'
import EmailLink from '../components/EmailLink'
import EmailText from '../components/EmailText'

const PRIMARY = "#0071ec";
/** The hotel's own website stands out; the channels below it stay neutral. */
const OWN_COLOR = PRIMARY;
const CHANNEL_COLOR = "#64748b";
const TRACK_COLOR = "#e8eef6";

const isWebUrl = (url) => /^https?:\/\//i.test(url ?? "");

/**
 * A horizontal bar for the hotel's website, then one for each channel selling it for less.
 * Bars start at zero, so that a small difference looks small. They are table cells, since
 * Outlook draws neither SVG nor sized `div`s.
 *
 * @param {object} props
 * @param {object} props.alert - The body of the request, as `RateParityAlertSchema` parses it.
 */
export default function RateBars({ alert, i18n }) {
    const { t, dir } = i18n;
    const own = alert.direct_nightly;
    const money = (amount) => formatAmount(amount, alert.currency_symbol || alert.currency_iso);
    const cheaper = alert.channels.filter((channel) => !channel.is_official_site && channel.nightly_price < own);
    return (
        <Card dir={dir}>
            <EmailText style={styles.heading}>{t("Lcz_RateParityChart")}</EmailText>
            <Bar dir={dir} name={t("Lcz_RateParityYourWebsite")} price={money(own)} percent={100} color={OWN_COLOR} room={alert.direct_room_name} />
            {cheaper.map(({ channel_name, nightly_price, lowest_room_name, offer_url }) => (
                <Bar
                    key={channel_name}
                    dir={dir}
                    name={isWebUrl(offer_url) ? <EmailLink href={offer_url} style={styles.link}>{channel_name}</EmailLink> : channel_name}
                    price={money(nightly_price)}
                    less={t("Lcz_RateParityLess", money(own - nightly_price))}
                    percent={Number(((nightly_price / own) * 100).toFixed(2))}
                    color={CHANNEL_COLOR}
                    room={lowest_room_name}
                />
            ))}
        </Card>
    )
}

const Card = ({ dir, children }) => (
    <table role="presentation" dir={dir} width="100%" cellPadding="0" cellSpacing="0" border="0" style={styles.card}>
        <tbody>
            <tr>
                <td style={styles.cardContent}>{children}</td>
            </tr>
        </tbody>
    </table>
)

function Bar({ dir, name, price, less, percent, color, room }) {
    const [start, end] = dir === "rtl" ? ["right", "left"] : ["left", "right"];
    return (
        <table role="presentation" dir={dir} width="100%" cellPadding="0" cellSpacing="0" border="0" style={styles.row}>
            <tbody>
                <tr>
                    <td align={start} style={{ ...styles.label, textAlign: start }}>
                        <div style={styles.name}>{name}</div>
                        {room && <div style={styles.room}>{room}</div>}
                    </td>
                    <td align={end} style={{ ...styles.label, ...styles.value, textAlign: end }}>
                        <div style={styles.price}>{price}</div>
                        {less && <div style={styles.less}><span style={styles.badge}>{less}</span></div>}
                    </td>
                </tr>
                <tr>
                    <td colSpan={2}>
                        <table role="presentation" dir={dir} width="100%" cellPadding="0" cellSpacing="0" border="0" bgcolor={TRACK_COLOR} style={styles.track}>
                            <tbody>
                                <tr>
                                    <td bgcolor={color} width={`${percent}%`} height="10" style={{ ...styles.bar, backgroundColor: color }}>&nbsp;</td>
                                    {percent < 100 && <td height="10" style={styles.bar}>&nbsp;</td>}
                                </tr>
                            </tbody>
                        </table>
                    </td>
                </tr>
            </tbody>
        </table>
    )
}

// Outlook ignores the rounded corners and draws the same chart with square ones.
const styles = {
    card: {
        marginTop: "24px",
        marginBottom: "24px",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        borderCollapse: "separate",
    },
    cardContent: {
        padding: "20px 20px 4px",
    },
    heading: {
        marginBottom: "20px",
        fontSize: "16px",
        fontWeight: "bold",
        color: "#0f172a",
    },
    row: {
        marginBottom: "20px",
    },
    label: {
        verticalAlign: "top",
        paddingBottom: "8px",
    },
    value: {
        whiteSpace: "nowrap",
    },
    name: {
        fontSize: "14px",
        lineHeight: "20px",
        fontWeight: "600",
        color: "#0f172a",
    },
    link: {
        color: PRIMARY,
        textDecoration: "none",
    },
    room: {
        fontSize: "12px",
        lineHeight: "18px",
        color: "#64748b",
    },
    price: {
        fontSize: "16px",
        lineHeight: "20px",
        fontWeight: "bold",
        color: "#0f172a",
    },
    less: {
        paddingTop: "4px",
        lineHeight: "18px",
    },
    badge: {
        display: "inline-block",
        padding: "0 8px",
        borderRadius: "9px",
        backgroundColor: "#fdecec",
        fontSize: "12px",
        lineHeight: "18px",
        fontWeight: "600",
        color: "#b42318",
    },
    track: {
        backgroundColor: TRACK_COLOR,
        borderRadius: "5px",
        borderCollapse: "separate",
    },
    bar: {
        height: "10px",
        lineHeight: "10px",
        fontSize: "1px",
        borderRadius: "5px",
    },
}
