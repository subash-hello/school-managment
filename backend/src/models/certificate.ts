import mongoose, { Schema, Document } from "mongoose";

export interface ICertificate extends Document {
  student: mongoose.Types.ObjectId;
  type: "Transfer" | "Character" | "Achievement" | "Attendance" | "Bonafide";
  issueDate: Date;
  certificateNumber: string;
  reason?: string;
  issuedBy: mongoose.Types.ObjectId;
  content: string;
  createdAt: Date;
}

const certificateSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["Transfer", "Character", "Achievement", "Attendance", "Bonafide"],
      required: true,
    },
    issueDate: { type: Date, default: Date.now },
    certificateNumber: { type: String, unique: true },
    reason: { type: String },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

// Auto-generate certificate number
certificateSchema.pre("save", function (this: any, next: any) {
  if (!this.certificateNumber) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.certificateNumber = `CERT-${this.type.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}-${random}`;
  }
  next();
});

const Certificate = mongoose.model<ICertificate>("Certificate", certificateSchema);
export default Certificate;
