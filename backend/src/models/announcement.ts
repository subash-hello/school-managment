import mongoose, { Document, Schema } from "mongoose";

export interface IAnnouncement extends Document {
  title: string;
  content: string;
  author: mongoose.Types.ObjectId;
  audience: "all" | "students" | "teachers" | "parents" | "admins";
  priority: "low" | "normal" | "high" | "urgent";
  isPinned: boolean;
  attachments: string[];
  class?: mongoose.Types.ObjectId;
  expiresAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    audience: {
      type: String,
      enum: ["all", "students", "teachers", "parents", "admins"],
      required: true,
      default: "all",
    },
    priority: {
      type: String,
      enum: ["low", "normal", "high", "urgent"],
      required: true,
      default: "normal",
    },
    isPinned: { type: Boolean, required: true, default: false },
    attachments: [{ type: String }],
    class: { type: Schema.Types.ObjectId, ref: "Class" },
    expiresAt: { type: Date },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

const Announcement = mongoose.model<IAnnouncement>("Announcement", announcementSchema);
export default Announcement;
