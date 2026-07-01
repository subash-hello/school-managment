import mongoose, { Document, Schema } from "mongoose";

export interface IMaterial extends Document {
  title: string;
  description?: string;
  subject: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  teacher: mongoose.Types.ObjectId;
  type: "notes" | "presentation" | "video" | "document" | "link" | "other";
  fileUrl: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const materialSchema = new Schema<IMaterial>(
  {
    title: { type: String, required: true },
    description: { type: String },
    subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    class: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    teacher: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["notes", "presentation", "video", "document", "link", "other"],
      required: true,
      default: "document",
    },
    fileUrl: { type: String, required: true },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

const Material = mongoose.model<IMaterial>("Material", materialSchema);
export default Material;
