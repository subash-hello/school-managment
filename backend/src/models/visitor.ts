import mongoose, { Schema, Document } from "mongoose";

export interface IVisitor extends Document {
  name: string;
  phone: string;
  purpose: string;
  hostEmployee: mongoose.Types.ObjectId;
  checkIn: Date;
  checkOut?: Date;
  status: "checked_in" | "checked_out";
  idProof?: string;
  remarks?: string;
  createdAt: Date;
}

const visitorSchema = new Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    purpose: { type: String, required: true },
    hostEmployee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    checkIn: { type: Date, default: Date.now },
    checkOut: { type: Date },
    status: {
      type: String,
      enum: ["checked_in", "checked_out"],
      default: "checked_in",
    },
    idProof: { type: String },
    remarks: { type: String },
  },
  { timestamps: true }
);

const Visitor = mongoose.model<IVisitor>("Visitor", visitorSchema);
export default Visitor;
