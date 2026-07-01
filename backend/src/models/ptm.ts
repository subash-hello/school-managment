import mongoose, { Schema, Document } from "mongoose";

export interface IPTM extends Document {
  title: string;
  teacher: mongoose.Types.ObjectId;
  parent?: mongoose.Types.ObjectId;
  student?: mongoose.Types.ObjectId;
  date: Date;
  timeSlot: string;
  status: "available" | "booked" | "completed" | "cancelled";
  meetingLink?: string;
  notes?: string;
  createdAt: Date;
}

const ptmSchema = new Schema(
  {
    title: { type: String, required: true },
    teacher: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: Schema.Types.ObjectId, ref: "User" },
    student: { type: Schema.Types.ObjectId, ref: "User" },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    status: {
      type: String,
      enum: ["available", "booked", "completed", "cancelled"],
      default: "available",
    },
    meetingLink: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

const PTM = mongoose.model<IPTM>("PTM", ptmSchema);
export default PTM;
