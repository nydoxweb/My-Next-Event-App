import { model, models, Schema, type HydratedDocument } from "mongoose";
import { normalizeEventTags } from "@/lib/event-tags";

export interface EventDocument {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const eventSchema = new Schema<EventDocument>(
  {
    title: { type: String, required: true, trim: true },
    // Slug is filled in before save; the unique index protects it in MongoDB.
    slug: { type: String, trim: true },
    description: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    mode: { type: String, required: true, trim: true },
    audience: { type: String, required: true, trim: true },
    agenda: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]) => items.length > 0,
        message: "Agenda must contain at least one item.",
      },
    },
    organizer: { type: String, required: true, trim: true },
    tags: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]) => items.length > 0,
        message: "Tags must contain at least one item.",
      },
    },
  },
  { timestamps: true, collection: "events" },
);

eventSchema.pre("validate", function (this: HydratedDocument<EventDocument>) {
  this.tags = normalizeEventTags(this.tags);
});

eventSchema.index({ slug: 1 }, { unique: true });

eventSchema.pre("save", function (this: HydratedDocument<EventDocument>) {
  if (this.isModified("title")) {
    // Transliterate accents, then collapse non-alphanumeric runs into URL-safe dashes.
    this.slug = this.title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!this.slug) {
      throw new Error("Event title must contain characters that can form a slug.");
    }
  }

  const parsedDate = new Date(this.date);
  if (!this.date.trim() || Number.isNaN(parsedDate.getTime())) {
    throw new Error("Event date must be a valid date.");
  }
  // Store calendar dates in a stable ISO YYYY-MM-DD representation.
  this.date = parsedDate.toISOString().slice(0, 10);

  const timeMatch = /^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*(AM|PM)?$/i.exec(
    this.time.trim(),
  );
  if (!timeMatch) {
    throw new Error("Event time must use a valid 24-hour or AM/PM time format.");
  }

  let hours = Number(timeMatch[1]);
  const meridiem = timeMatch[3]?.toUpperCase();
  if (meridiem) {
    if (hours < 1 || hours > 12) {
      throw new Error("AM/PM event times must use an hour from 1 to 12.");
    }
    hours = (hours % 12) + (meridiem === "PM" ? 12 : 0);
  } else if (hours > 23) {
    throw new Error("24-hour event times must use an hour from 0 to 23.");
  }
  // Normalize all accepted times to zero-padded 24-hour HH:mm.
  this.time = `${String(hours).padStart(2, "0")}:${timeMatch[2]}`;

  const requiredTextFields: Array<keyof EventDocument> = [
    "title",
    "description",
    "overview",
    "image",
    "venue",
    "location",
    "date",
    "time",
    "mode",
    "audience",
    "organizer",
  ];
  for (const field of requiredTextFields) {
    const value = this.get(field);
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`Event ${field} is required and cannot be empty.`);
    }
  }
  if (!this.agenda.length || this.agenda.some((item) => !item.trim())) {
    throw new Error("Event agenda must contain non-empty items.");
  }
  if (!this.tags.length || this.tags.some((tag) => !tag.trim())) {
    throw new Error("Event tags must contain non-empty items.");
  }
});

export const Event = models.Event ?? model<EventDocument>("Event", eventSchema);

export default Event;