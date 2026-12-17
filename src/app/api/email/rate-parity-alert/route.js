import { render } from '@react-email/components';
import RateParityAlert from '@/emails/system/RateParityAlert';
import { ZodError } from 'zod';
import { LanguageSchema, RateParityAlertSchema } from '../schemas';
import { logApiError } from '@/logger';
import { ApiError } from '@/lib/services/api.service';
import { extractSearchParamsInsensitive, getConnectedMpo, verifyToken } from '@/lib/middleware';
import { EMAIL_LABELS, fetchLabels } from '@/lib/labels';

// Force dynamic rendering to prevent static generation errors
export const dynamic = 'force-dynamic';

export async function POST(req) {
    let requestBody = null;
    try {
        const token = verifyToken(req);
        const lang = LanguageSchema.parse(extractSearchParamsInsensitive(req).lang);
        requestBody = await req.json();
        const alert = RateParityAlertSchema.parse(requestBody);
        const [connectedMpo, i18n] = await Promise.all([
            getConnectedMpo(req, { 'X-ClientId': 'EMAIL' }),
            fetchLabels(EMAIL_LABELS, lang, { token, headers: { 'X-ClientId': 'EMAIL' } }),
        ]);
        const emailHTML = await render(<RateParityAlert alert={alert} i18n={i18n} connectedMpo={connectedMpo} />);
        return new Response(emailHTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    } catch (error) {
        logApiError(error, req, {
            body: requestBody,
            validationTarget: 'RateParityAlertSchema',
            step: error instanceof ZodError ? 'validation' : 'processing'
        });
        if (error instanceof ZodError) {
            return Response.json({
                error: 'Validation failed',
                issues: error.issues
            }, { status: 400 });
        }
        if (error instanceof ApiError) {
            return Response.json(error, { status: 400 });
        }
        return new Response(`Failed to process rate parity alert email: ${error.message}`, { status: 500 });
    }
}
