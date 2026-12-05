import { getCollection, type CollectionEntry, type InferEntrySchema } from "astro:content";
import { Temporal } from "temporal-polyfill";

export type EventType = keyof InferEntrySchema<"calendar">["type"];

interface EventFilter {
    types?: EventType[];
    tags?: string[][];
    since?: Temporal.ZonedDateTime;
}

export async function getCalendarEntries({ types: typesToFilter, tags: tagsToFilter, since }: EventFilter) {
    const matchesTypeAndTags: (<C extends "calendar" | "events">(entry: CollectionEntry<C>) => boolean) = ({ data: { type, tags } }) => {
        return (
            (
                (typesToFilter === undefined) ||
                (typesToFilter.some((t) => !!(type as any)[t]))
            )
            && (
                (tagsToFilter === undefined) ||
                (tagsToFilter.some((g) => g.every((t) => tags !== undefined && tags.indexOf(t) != -1)))
            )
        );
    };

    const now = Temporal.Now.zonedDateTimeISO();
    const isInRange = ({ continuous, date, dates, endDate }: InferEntrySchema<"events">) => {
        if (since === undefined) return true;
        if (continuous) return !endDate || Temporal.ZonedDateTime.compare(endDate, now) >= 0;
        return (
            (endDate !== undefined && Temporal.ZonedDateTime.compare(endDate, since) >= 0) ||
            (dates?.some((d) => Temporal.ZonedDateTime.compare(d, since) >= 0) ?? false) ||
            Temporal.ZonedDateTime.compare(date, since) >= 0
        );
    };

    const calendarEntries = await getCollection("calendar", matchesTypeAndTags);
    const eventEntries = (await getCollection("events", matchesTypeAndTags)).flatMap(e => {
        const parentInRange = isInRange(e.data);
        const entries = parentInRange ? [{
            ...e,
            data: {
                ...e.data,
                url: e.data.url ?? `/events/${e.id}/`,
            }
        }] : [];
        if (e.data.additional_events) {
            entries.push(...e.data.additional_events.filter(e2 => e2.continuous ? isInRange(e2) : parentInRange).map(e2 => {
                return {
                    ...e,
                    data: {
                        ...e2,
                        url: e2.url ??  e.data.url ?? `/events/${e.id}/`,
                    }
                };
            }));
        }
        return entries;
    });

    return [...calendarEntries, ...eventEntries].filter((entry) => {
        return entry.data.hide !== true;
    });
};
