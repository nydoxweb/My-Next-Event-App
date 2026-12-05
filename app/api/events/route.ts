
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Event from "@/database/event.model";
import { v2 as cloudinary } from "cloudinary";

function getStringArray(formData: FormData, key: "agenda" | "tags"): string[] {
    const values = formData.getAll(key);

    if (values.some((value) => typeof value !== "string")) {
        throw new Error(`${key} must contain only text values.`);
    }

    const strings = values as string[];

    if (strings.length === 1) {
        try {
            const parsed: unknown = JSON.parse(strings[0]);
            if (Array.isArray(parsed) && parsed.every((value) => typeof value === "string")) {
                return parsed;
            }
        } catch {
            // A plain form value represents a one-item array.
        }
    }

    return strings;
}

function configureCloudinary() {
    const individualConfig = {
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    };

    if (
        individualConfig.cloud_name &&
        individualConfig.api_key &&
        individualConfig.api_secret
    ) {
        cloudinary.config(individualConfig);
    }

    const config = cloudinary.config();

    if (!config.cloud_name || !config.api_key || !config.api_secret) {
        throw new Error(
            "Cloudinary is not configured. Set CLOUDINARY_URL or all three CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET variables."
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        await connectToDatabase();

        const formData = await req.formData();

        const file = formData.get("image");

        if (!(file instanceof File) || file.size === 0) {
            return NextResponse.json(
                { message: "Image file is required" },
                { status: 400 }
            );
        }

        if (!file.type.startsWith("image/")) {
            return NextResponse.json(
                { message: "Invalid image file" },
                { status: 400 }
            );
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        configureCloudinary();

        const uploadResult = await new Promise<{ secure_url: string }>(
            (resolve, reject) => {
                cloudinary.uploader
                    .upload_stream(
                        {
                            resource_type: "image",
                            folder: "DevEvent",
                        },
                        (error, result) => {
                            if (error) return reject(error);

                            if (!result) {
                                return reject(
                                    new Error("Cloudinary upload failed")
                                );
                            }

                            resolve({
                                secure_url: result.secure_url,
                            });
                        }
                    )
                    .end(buffer);
            }
        );

        const eventData: Record<string, string | string[]> = {};

        formData.forEach((value, key) => {
            if (key !== "image" && key !== "agenda" && key !== "tags" && typeof value === "string") {
                eventData[key] = value;
            }
        });

        eventData.image = uploadResult.secure_url;
        eventData.agenda = getStringArray(formData, "agenda");
        eventData.tags = getStringArray(formData, "tags");

        const createdEvent = await Event.create(eventData);

        return NextResponse.json(
            {
                message: "Event created successfully",
                event: createdEvent,
            },
            { status: 201 }
        );

    } catch (e) {
        console.error(e);

        return NextResponse.json(
            {
                message: "Event Creation Failed",
                error: e instanceof Error ? e.message : "Unknown",
            },
            { status: 500 }
        );
    }
}


export async function GET() {
    try {
        await connectToDatabase();

        const events = await Event.find().sort({ createdAt: -1 });

        return NextResponse.json(
            {
                message: "Events fetched successfully",
                events,
            },
            { status: 200 }
        );

    } catch (e) {
        console.error(e);

        return NextResponse.json(
            {
                message: "Event fetching failed",
                error: e instanceof Error ? e.message : "Unknown",
            },
            { status: 500 }
        );
    }
}
