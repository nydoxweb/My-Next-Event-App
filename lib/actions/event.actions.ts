
'use server';

import Event from '@/database/event.model';
import { connectToDatabase } from '@/lib/mongodb';
import { normalizeEventTags } from '@/lib/event-tags';

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getSimilarEventsBySlug = async (slug: string) => {
    try {
        await connectToDatabase();

        const event = await Event.findOne({ slug }).select('tags').lean();

        if (!event) {
            return [];
        }

        const tags = normalizeEventTags(event.tags);
        const similarEvents = tags.length > 0
            ? await Event.find({
                _id: { $ne: event._id },
                tags: {
                    $in: tags.map(
                        (tag) => new RegExp(`(^|,)\\s*${escapeRegExp(tag)}\\s*(,|$)`, 'i')
                    ),
                },
            }).sort({ createdAt: -1 }).lean()
            : [];

        if (similarEvents.length >= 2) {
            return similarEvents;
        }

        const fallbackEvents = await Event.find({
            _id: {
                $nin: [event._id, ...similarEvents.map((similarEvent) => similarEvent._id)],
            },
        })
            .sort({ createdAt: -1 })
            .limit(2 - similarEvents.length)
            .lean();

        return [...similarEvents, ...fallbackEvents];

    } catch (error) {
        console.error('Failed to fetch similar events:', error);
        return [];
    }
};
