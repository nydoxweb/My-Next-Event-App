
import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Event from '@/database/event.model';

type EventRouteContext = {
    params: Promise<{ slug: string }>;
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// GET: Fetch event by slug
export async function GET(
    _request: NextRequest,
    { params }: EventRouteContext
) {
    try {
        const { slug } = await params;

        if (!slug || !SLUG_PATTERN.test(slug)) {
            return NextResponse.json(
                { message: 'Invalid event slug.' },
                { status: 400 }
            );
        }

        await connectToDatabase();

        const event = await Event.findOne({ slug }).lean();

        if (!event) {
            return NextResponse.json(
                { message: 'Event not found.' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                message: 'Event fetched successfully.',
                event,
            },
            { status: 200 }
        );

    } catch (error) {
        console.error('Failed to fetch event:', error);

        return NextResponse.json(
            { message: 'Failed to fetch event.' },
            { status: 500 }
        );
    }
}

// POST: Create a new event
export async function POST(request: NextRequest) {
    try {
        await connectToDatabase();

        const formData = await request.formData();

        const event = Object.fromEntries(formData.entries());

        const tags = JSON.parse(formData.get('tags') as string);
        const agenda = JSON.parse(formData.get('agenda') as string);

        const createdEvent = await Event.create({
            ...event,
            tags,
            agenda,
        });

        return NextResponse.json(
            {
                message: 'Event created successfully.',
                event: createdEvent,
            },
            { status: 201 }
        );

    } catch (error) {
        console.error('Failed to create event:', error);

        return NextResponse.json(
            { message: 'Failed to create event.' },
            { status: 500 }
        );
    }
}
