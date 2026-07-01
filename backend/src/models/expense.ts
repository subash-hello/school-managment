import mongoose, { Document, Schema } from "mongoose";

export interface IExpense extends Document {
  title: string;
  amount: number;
  category: "Utilities" | "Maintenance" | "Supplies" | "Equipment" | "Transport" | "Salaries" | "Events" | "Infrastructure" | "Technology" | "Other";
  date: Date;
  description?: string;
  paidTo?: string;
  paymentMethod: "cash" | "bank_transfer" | "cheque" | "online";
  receipt?: string;
  approvedBy?: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    category: {
      type: String,
      enum: ["Utilities", "Maintenance", "Supplies", "Equipment", "Transport", "Salaries", "Events", "Infrastructure", "Technology", "Other"],
      required: true,
      default: "Other",
    },
    date: { type: Date, required: true, default: Date.now },
    description: { type: String },
    paidTo: { type: String },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "cheque", "online"],
      required: true,
      default: "cash",
    },
    receipt: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const Expense = mongoose.model<IExpense>("Expense", expenseSchema);
export default Expense;
