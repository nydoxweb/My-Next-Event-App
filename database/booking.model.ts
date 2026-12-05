import {
  model,
  models,
  Schema,
  Types,
  type HydratedDocument,
} from "mongoose";
import { Event } from "./event.model";

export interface BookingDocument {
  eventId: Types.ObjectId;
  email: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const bookingSchema = new Schema<BookingDocument>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Booking email must be valid."],
    },
  },
  { timestamps: true },
);

bookingSchema.index({ eventId: 1 });

bookingSchema.pre("save", async function (
  this: HydratedDocument<BookingDocument>,
) {
  // Check the referenced event at save time so bookings cannot point to missing events.
  const eventExists = await Event.exists({ _id: this.eventId });
  if (!eventExists) {
    throw new Error("Cannot create booking: the referenced event does not exist.");
  }

  const email = this.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Booking email must be a valid email address.");
  }
  this.email = email.toLowerCase();
});

export const Booking =
  models.Booking ?? model<BookingDocument>("Booking", bookingSchema);
