
import { notFound } from "next/navigation";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";

import BookEvent from "@/components/BookEvent";
import EventCard from "@/components/EventCard";

import { getSimilarEventsBySlug } from "@/lib/actions/event.actions";
import { normalizeEventTags } from "@/lib/event-tags";

const BASE_URL = process.env.BASE_URL;

type EventDetails = {
    description: string;
    image: string;
    overview: string;
    date: string;
    time: string;
    location: string;
    mode: string;
    audience: string;
    organizer: string;
    agenda: string[];
    tags: string[];
};

type EventDetailsResponse = {
    event: EventDetails;
};

const bookings = 10;

// Validate event response
const hasEventDetails = (
    payload: unknown
): payload is EventDetailsResponse => {
    if (
        typeof payload !== "object" ||
        payload === null ||
        !("event" in payload)
    ) {
        return false;
    }

    const event = payload.event;

    if (typeof event !== "object" || event === null) {
        return false;
    }

    const requiredStringFields = [
        "description",
        "image",
        "overview",
        "date",
        "time",
        "location",
        "mode",
        "audience",
        "organizer",
    ];

    const hasRequiredStrings = requiredStringFields.every((field) => {
        const value = Reflect.get(event, field);

        return (
            typeof value === "string" &&
            value.trim().length > 0
        );
    });

    const agenda = Reflect.get(event, "agenda");
    const tags = Reflect.get(event, "tags");

    return (
        hasRequiredStrings &&
        Array.isArray(agenda) &&
        agenda.every((item) => typeof item === "string") &&
        Array.isArray(tags) &&
        tags.every((tag) => typeof tag === "string")
    );
};

// Event Agenda Component
const EventAgenda = ({
                         agendaItems,
                     }: {
    agendaItems: string[];
}) => (
    <div className="agenda">
        <h2>Agenda</h2>
        <ul>
            {agendaItems.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
            ))}
        </ul>
    </div>
);

// Event Tags Component
const EventTags = ({ tags }: { tags: string[] }) => {
    const normalizedTags = normalizeEventTags(tags);

    return (
        <div className="flex flex-row gap-3 flex-wrap">
            {normalizedTags.map((tag) => (
                <div className="pill" key={tag}>
                    {tag}
                </div>
            ))}
        </div>
    );
};

// Reusable Event Detail Component
const EventDetailItem = ({
                             icon,
                             alt,
                             label,
                         }: {
    icon: string;
    alt: string;
    label: string;
}) => (
    <div className="flex-row-gap-2 items-center">
        <Image src={icon} alt={alt} width={17} height={17} />
        <p>{label}</p>
    </div>
);

// Event Details Content Component
const EventDetailsContent = async ({
                                       params,
                                   }: {
    params: Promise<{ slug: string }>;
}) => {
    await connection();

    const { slug } = await params;

    // Fetch similar events using the current slug
    const similarEvents = await getSimilarEventsBySlug(slug);

    if (!BASE_URL) {
        throw new Error(
            "BASE_URL must be configured to fetch event details."
        );
    }

    const baseUrl = BASE_URL.replace(/\/+$/, "");

    const request = await fetch(
        `${baseUrl}/api/events/${encodeURIComponent(slug)}`
    );

    if (request.status === 400 || request.status === 404) {
        notFound();
    }

    if (!request.ok) {
        throw new Error(
            `Failed to fetch event details (HTTP ${request.status}).`
        );
    }

    const payload: unknown = await request.json().catch(() => null);

    if (!hasEventDetails(payload)) {
        notFound();
    }

    const {
        description,
        image,
        overview,
        date,
        time,
        location,
        mode,
        audience,
        organizer,
        agenda,
        tags,
    } = payload.event;

    return (
        <section id="event">
            <div className="header">
                <h1>Event Description</h1>
                <p>{description}</p>
            </div>

            <div className="details">
                {/* Left Side - Event Content */}
                <div className="content">
                    <Image
                        src={image}
                        alt="Event Banner"
                        width={800}
                        height={800}
                        className="banner"
                    />

                    <section className="flex-col-gap-2">
                        <h2>Overview</h2>
                        <p>{overview}</p>
                    </section>

                    <section className="flex-col-gap-2">
                        <h2>Event Details</h2>

                        <EventDetailItem
                            icon="/icons/calendar.svg"
                            alt="calendar"
                            label={date}
                        />

                        <EventDetailItem
                            icon="/icons/clock.svg"
                            alt="clock"
                            label={time}
                        />

                        <EventDetailItem
                            icon="/icons/pin.svg"
                            alt="location"
                            label={location}
                        />

                        <EventDetailItem
                            icon="/icons/mode.svg"
                            alt="mode"
                            label={mode}
                        />

                        <EventDetailItem
                            icon="/icons/audience.svg"
                            alt="audience"
                            label={audience}
                        />
                    </section>

                    <EventAgenda agendaItems={agenda} />

                    <section className="flex-col-gap-2">
                        <h2>About the Organizer</h2>
                        <p>{organizer}</p>
                    </section>

                    <EventTags tags={tags} />
                </div>

                {/* Right Side - Booking Form */}
                <aside className="booking">
                    <div className="signup-card">
                        <h2>Book Your Spot</h2>

                        {bookings > 0 ? (
                            <p className="text-sm">
                                Join {bookings} people who have already booked their spot!
                            </p>
                        ) : (
                            <p className="text-sm">
                                Be the first to book your spot!
                            </p>
                        )}

                        <BookEvent />
                    </div>
                </aside>
            </div>

            {similarEvents.length > 0 && (
                <div className="flex w-full flex-col gap-4 pt-20">
                    <h2>Similar Events</h2>

                    <div className="events">
                        {similarEvents.map((similarEvent) => (
                            <EventCard
                                key={String(similarEvent._id)}
                                {...similarEvent}
                            />
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
};

// Event Details Page
const EventDetailsPage = ({
                              params,
                          }: {
    params: Promise<{ slug: string }>;
}) => {
    return (
        <Suspense fallback={<div>Loading event details...</div>}>
            <EventDetailsContent params={params} />
        </Suspense>
    );
};

export default EventDetailsPage;
