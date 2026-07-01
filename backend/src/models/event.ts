import mongoose, { Document, Schema } from "mongoose";

export interface IEvent extends Document {
  title: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  type: "academic" | "sports" | "cultural" | "holiday" | "meeting" | "exam" | "other";
  location?: string;
  organizer?: mongoose.Types.ObjectId;
  audience: "all" | "students" | "teachers" | "parents" | "admins";
  color: string; // Hex color for calendar
  isAllDay: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true },
    description: { type: String },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    type: {
      type: String,
      enum: ["academic", "sports", "cultural", "holiday", "meeting", "exam", "other"],
      required: true,
      default: "academic",
    },
    location: { type: String },
    organizer: { type: Schema.Types.ObjectId, ref: "User" },
    audience: {
      type: String,
      enum: ["all", "students", "teachers", "parents", "admins"],
      required: true,
      default: "all",
    },
    color: { type: String, required: true, default: "#3ecf8e" },
    isAllDay: { type: Boolean, required: true, default: false },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

const Event = mongoose.model<IEvent>("Event", eventSchema);
export default Event;
