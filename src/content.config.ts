import { file, glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';
import { Temporal } from "temporal-polyfill";

const eventTypes = [
    "festival",
    "party",
    "regular_course",
    "beginner_workshop",
    "workshop",
    "intensive",
] as const;

const eventTypeInfoSchema = z.union([
    z.boolean(),
    z.object({ requires_registration: z.boolean() })
]).optional();

type EventTypes = {
    [EventType in typeof eventTypes[number]]: typeof eventTypeInfoSchema
};

let eventTypeSchemaStructure: EventTypes = {} as EventTypes

eventTypes.forEach((eventType) => {
    eventTypeSchemaStructure[eventType] = eventTypeInfoSchema;
})

const eventTypeSchema = z.object({
    ...eventTypeSchemaStructure,
    additional_text: z.string().optional(),
    more_infos: z.boolean().optional(),
    requires_registration: z.boolean().optional(),
}).transform((arg) => {
    let result: { [EventType in typeof eventTypes[number]]?: { more_infos: boolean, requires_registration: boolean, additional_text: string | undefined } } = {};
    eventTypes.forEach((eventType) => {
        if (arg[eventType]) {
            result[eventType] = {
                requires_registration: (typeof arg[eventType] === 'object'
                    ? arg[eventType].requires_registration
                    : arg.requires_registration) ?? false,
                additional_text: arg.additional_text ?? undefined,
                more_infos: arg.more_infos ?? false,
            };
        }
    });
    return result;
});

const eventBaseSchemaStructure = {
    calendar: z.object({
        title: z.string().optional().transform((str) => str?.replace(/&shy;/g, "\u00AD")?.replace(/&zwsp;/g, "\u200B")),
        subtitle: z.string().optional().transform((str) => str?.replace(/&shy;/g, "\u00AD")?.replace(/&zwsp;/g, "\u200B")),
    }).optional(),
    title: z.string().transform((str) => str?.replace(/&shy;/g, "\u00AD")?.replace(/&zwsp;/g, "\u200B")),
    subtitle: z.string().optional().transform((str) => str?.replace(/&shy;/g, "\u00AD")?.replace(/&zwsp;/g, "\u200B")),
    // Astro's YAML parser automatically turns things that look like dates into Date instances
    // date: z.string().datetime().transform((str) => Temporal.PlainDateTime.from(str).toZonedDateTime("Europe/Berlin")),
    // endDate: z.string().datetime().transform((str) => Temporal.PlainDateTime.from(str).toZonedDateTime("Europe/Berlin")).optional(),
    date: z.date().transform((date) => Temporal.Instant.from(date.toISOString()).toZonedDateTimeISO("UTC").toPlainDateTime().toZonedDateTime("Europe/Berlin")),
    dates: z.array(z.date().transform((date) => Temporal.Instant.from(date.toISOString()).toZonedDateTimeISO("UTC").toPlainDateTime().toZonedDateTime("Europe/Berlin"))).optional(),
    endDate: z.date().transform((date) => Temporal.Instant.from(date.toISOString()).toZonedDateTimeISO("UTC").toPlainDateTime().toZonedDateTime("Europe/Berlin")).optional(),
    continuous: z.boolean().optional(),
    duration: z.string().time().transform((str) => Temporal.PlainTime.from(str).since(new (Temporal.PlainTime)())),
    location: z.string(),
    address: z.object({
        name: z.string().optional(),
        street: z.string().optional(),
        city: z.string().optional(),
        postalCode: z.string().optional(),
        countryCode: z.string().optional(),
        url: z.string().optional()
    }).optional(),
    links: z.object({
        homepage: z.string().optional(),
        facebook: z.string().optional(),
        instagram: z.string().optional(),
        youtube: z.string().optional(),
        whatsapp: z.string().optional(),
        community: z.string().optional(),
        maps: z.string().optional(),
        registration: z.string().optional(),
    }).optional(),
    url: z.string().optional(),
    image: z.union([z.string(), z.object({
        src: z.string(),
        alt: z.string().optional(),
    })]).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    type: eventTypeSchema,
    hide: z.boolean().optional(),
};

const transformEndDate = <T extends { date?: Temporal.ZonedDateTime, duration?: Temporal.Duration, continuous?: boolean }>(arg: T) => {
    return {
        endDate: (!arg.continuous && arg.date && arg.duration ? arg.date.add(arg.duration) : undefined) as T["date"],
        ...arg,
    };
};

const eventBaseSchema = z.object({
    ...eventBaseSchemaStructure,
}).transform(transformEndDate);

const eventSchemaStructure = {
    ...eventBaseSchemaStructure,
    groups: z.array(z.object({
        title: z.string(),
        subtitle: z.string().optional(),
        children: z.array(eventBaseSchema).optional(),
    })).optional(),
    children: z.array(eventBaseSchema).optional(),
    single_date: z.boolean().optional(),
};

const eventSchema = z.object(eventSchemaStructure);

const eventEntrySchema = eventSchema
    .transform(transformEndDate);

const eventFileSchemaStructure = {
    ...eventSchemaStructure,
    additional_events: z.array(eventSchema.transform(transformEndDate)).optional(),
};

const eventFileSchema = z.object(eventFileSchemaStructure)
    .transform(transformEndDate);

const locationSchema = z.object({
    name: z.string(),
    address: z.object({
        name: z.string().optional(),
        street: z.string().optional(),
        city: z.string().optional(),
        postalCode: z.string().optional(),
        countryCode: z.string().optional(),
        url: z.string().optional()
    }).optional(),
    links: z.object({
        homepage: z.string().optional(),
        facebook: z.string().optional(),
        instagram: z.string().optional(),
        youtube: z.string().optional(),
        whatsapp: z.string().optional(),
        community: z.string().optional(),
        maps: z.string().optional(),
        registration: z.string().optional(),
    }).optional(),
});

// Location addresses
export const locations = defineCollection({
    loader: glob({
        pattern: ["**/*.md", "**/*.mdx"],
        base: "src/data/locations",
        generateId: ({ data }) => (data.slug ?? data.id ?? data.name) as string,
    }),
    schema: locationSchema,
});

// Internal and external events
const calendar = defineCollection({
    loader: file("src/data/calendar.yaml"),
    schema: eventEntrySchema,
});

// Internal events
const events = defineCollection({
    loader: glob({
        pattern: ["**/*.md", "**/*.mdx"],
        base: "./src/data/events",
        generateId: ({ entry, data }) => {
            if (data.slug) {
                return data.slug as string;
            }
            const m = /(?:^|\/)([^\/]+)\.mdx?/.exec(entry);
            if (m && m[1]) {
                console.log(entry, m[1], m);
                return m[1];
            } else {
                console.log(entry);
            }
            return entry;
        },
    }),
    schema: eventFileSchema,
});

export const collections = { locations, calendar, events };
