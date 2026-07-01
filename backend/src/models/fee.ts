import mongoose, { Document, Schema } from "mongoose";

export interface IFee extends Document {
  name: string;
  amount: number;
  class: mongoose.Types.ObjectId;
  academicYear: mongoose.Types.ObjectId;
  dueDate?: Date;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const feeSchema = new Schema<IFee>(
  {
    name: { type: String, required: true },
    amount: { type: Number, required: true },
    class: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    academicYear: { type: Schema.Types.ObjectId, ref: "AcademicYear", required: true },
    dueDate: { type: Date },
    description: { type: String },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

const Fee = mongoose.model<IFee>("Fee", feeSchema);
export default Fee;
