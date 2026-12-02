import React from 'react'
import InfoDisplay from '../InfoDisplay';
import { getI18n } from '@/lib/printing-i18n';
/**
 * Company information object.
 *
 * @typedef {Object} Company
 * @property {string} name - The company's legal name.
 * @property {string} address - Street address of the company.
 * @property {string} city - City where the company is located.
 * @property {string} postal - Postal/ZIP code.
 * @property {string} phone - Company phone number.
 * @property {string} tax_nbr - Tax identification number.
 *
 * @property {Object} country - Country information.
 * @property {number} country.id - Internal country ID.
 * @property {string} country.code - ISO country code.
 * @property {string} country.name - Country name.
 * @property {?Array} country.cities - City list (if provided).
 * @property {?string} country.currency - Currency code.
 * @property {?string} country.flag - Flag URL or identifier.
 * @property {number} country.gmt_offset - GMT offset in hours.
 * @property {?Array} country.market_places - Marketplaces associated with the country.
 * @property {?string} country.phone_prefix - Phone prefix for the country.
 *
 * @property {string} invoice_prefix - Prefix used for invoice numbering.
 * @property {number} invoice_start_nbr - Starting number for invoices.
 * @property {string} credit_note_prefix - Prefix used for credit note numbering.
 * @property {number} credit_note_start_nbr - Starting number for credit notes.
 * @property {string} invoice_footer_notes - Text added to the footer of invoices.
 */

const normalize = (value) => (value ?? "").trim().toLowerCase();
const same = (a, b) => normalize(a) !== "" && normalize(a) === normalize(b);

/**
 * Renders information about a company for printing (invoice/receipt/credit note/etc.).
 * The name, city and country are left out when they are the property's, which the
 * property block next to it already shows.
 *
 * @param {Object} props
 * @param {Company} props.company - The company data used for invoice/receipt headers and metadata.
 * @param {Object} [props.property] - The property printed next to the company.
 * @returns {JSX.Element}
 */
export default function CompanyInfo({ company, property }) {
    const { t } = getI18n();
    const name = !same(company.name, property?.name) && company.name;
    const city = !same(company.city, property?.city?.name) && company.city?.trim();
    const country = !same(company.country?.name, property?.country?.name) && company.country?.name;
    const location = [[company.postal?.trim(), city].filter(Boolean).join(" "), country].filter(Boolean).join(", ");

    return (
        <div className='flex flex-col items-end min-w-0 max-w-full text-end break-words'>
            {name && <p className='font-bold'>{name}</p>}
            {company.address && <p className='font-regular'>{company.address}</p>}
            {location && <p className='font-regular'>{location}</p>}
            {company.phone &&
                <InfoDisplay label={`${t("Lcz_Phone")}:`} value={`${company.country.phone_prefix ?? ""} ${company.phone}`} />
            }
            <InfoDisplay label={`${t("Lcz_TaxID")}:`} value={company.tax_nbr} />
        </div>
    )
}
