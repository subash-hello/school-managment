import mongoose, { Document, Schema } from "mongoose";

export interface IFeePayment extends Document {
  student: mongoose.Types.ObjectId;
  fee: mongoose.Types.ObjectId;
  amountPaid: number;
  paymentDate: Date;
  paymentMethod: "cash" | "bank_transfer" | "online" | "cheque";
  receiptNumber: string;
  status: "paid" | "partial" | "pending" | "overdue";
  remarks?: string;
  receivedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const feePaymentSchema = new Schema<IFeePayment>(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fee: { type: Schema.Types.ObjectId, ref: "Fee", required: true },
    amountPaid: { type: Number, required: true },
    paymentDate: { type: Date, required: true, default: Date.now },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "online", "cheque"],
      required: true,
      default: "cash",
    },
    receiptNumber: { type: String, unique: true },
    status: {
      type: String,
      enum: ["paid", "partial", "pending", "overdue"],
      required: true,
      default: "paid",
    },
    remarks: { type: String },
    receivedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Pre-save hook to auto-generate receiptNumber
feePaymentSchema.pre("save", function (this: any, next: any) {
  const payment = this as any;
  if (!payment.receiptNumber) {
    const random = Math.floor(1000 + Math.random() * 9000);
    payment.receiptNumber = `RCP-${Date.now()}-${random}`;
  }
  next();
});

const FeePayment = mongoose.model<IFeePayment>("FeePayment", feePaymentSchema);
export default FeePayment;
