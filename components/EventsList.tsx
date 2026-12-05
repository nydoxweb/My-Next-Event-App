"use client";

import { useEffect, useState } from "react";
import EventCard from "@/components/EventCard";

type EventItem = {
    slug: string;
    title: string;
    image: string;
    location: string;
    date: string;
    time: string;
};

type EventsResponse = {
    events: EventItem[];
};

const EventsList = () => {
    const [events, setEvents] = useState<EventItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const loadEvents = async () => {
            try {
                const response = await fetch("/api/events", {
                    method: "GET",
                    signal: controller.signal,
                });
                const data = (await response.json()) as EventsResponse;

                if (!response.ok) {
                    throw new Error("Unable to load events.");
                }

                setEvents(data.events);
            } catch (fetchError) {
                if (!controller.signal.aborted) {
                    setError(
                        fetchError instanceof Error
                            ? fetchError.message
                            : "Unable to load events.",
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void loadEvents();

        return () => controller.abort();
    }, []);

    if (isLoading) {
        return <p>Loading events...</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (events.length === 0) {
        return <p>No events have been added yet.</p>;
    }

    return (
        <ul className="events">
            {events.map((event) => (
                <li key={event.slug}>
                    <EventCard {...event} />
                </li>
            ))}
        </ul>
    );
};

export default EventsList;