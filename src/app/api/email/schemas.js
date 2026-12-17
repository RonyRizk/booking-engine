import { z } from "zod";

const LanguageSchema = z.optional(z.string().length(2)).default('en');
const BaseSchema = z.object({
    aname: z.string().min(2),
    lang: LanguageSchema
})
const BookingSchema =
    BaseSchema.extend({
        id: z.string().min(3),
    })
const HkIssueSchema = z.object({ unit_id: z.string().nonempty(), lang: LanguageSchema, property_id: z.string().nonempty() })
const BookingCHMSchema = z.object({
    ota_name: z.optional(z.string().min(3)).nullable(),
    ota_url: z.optional(z.string()).nullable(),
    operation: z.enum(["COMMIT", "MODIFY", 'CANCEL']),
    booking_details_url: z.optional(z.string().min(3))
})

const AutoEmailSchema = BookingSchema.extend({
    mode: z.enum(["pre", "post", "during", "due"]),
    due_amount: z.optional(z.coerce.number().positive())
}).superRefine(({ mode, due_amount }, ctx) => {
    if (mode === "due" && due_amount === undefined) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["due_amount"], message: "due_amount is required when mode is due" });
    }
});
const OTPEmailSchema = z.object({
    otp: z.string().min(4),
    geo: z.optional(z.any()),
    name: z.string().nonempty(),
    lang: LanguageSchema
})

const VerifyEmailSchema = z.object({
    url: z.string().url(),
    name: z.string().min(3),
    lang: LanguageSchema
})

const PMSFailoverSchema = z.object({
    reason: z.string().min(1, "Reason is required")
});

const PMSFailoverQuerySchema = z.object({
    id: z.string().min(3, "Booking ID must be at least 3 characters"),
    aname: z.string().min(3, "Property name must be at least 3 characters"),
    lang: z.string().length(2, "Language must be 2 characters").default('en')
});

const RateParityAlertSchema = z.object({
    property_name: z.string().min(1),
    run_date_display: z.string().min(1),
    checkin_date: z.string().date(),
    checkout_date: z.string().date(),
    los_nights: z.number().int().positive(),
    currency_iso: z.string().min(1),
    currency_symbol: z.string().nullish(),
    direct_nightly: z.number().positive(),
    direct_room_name: z.string().nullish(),
    lowest_ota_name: z.string().min(1),
    pct_higher: z.number().positive(),
    channels: z.array(z.object({
        channel_name: z.string().min(1),
        nightly_price: z.number().positive(),
        is_official_site: z.boolean(),
        // Null when Google Hotels lists the channel without its rooms.
        lowest_room_name: z.string().nullish(),
        offer_url: z.string().nullish(),
    })),
}).superRefine(({ direct_nightly, channels }, ctx) => {
    if (!channels.some((channel) => !channel.is_official_site && channel.nightly_price < direct_nightly)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["channels"], message: "no channel is cheaper than direct_nightly" });
    }
});

export { BaseSchema, HkIssueSchema, BookingSchema, BookingCHMSchema, AutoEmailSchema, LanguageSchema, OTPEmailSchema, VerifyEmailSchema, PMSFailoverQuerySchema, PMSFailoverSchema, RateParityAlertSchema }
