import mongoose, { Document, Schema } from "mongoose";

export interface ISalary extends Document {
  employee: mongoose.Types.ObjectId;
  month: number; // 1-12
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  bonus: number;
  netSalary: number;
  status: "pending" | "paid" | "cancelled";
  paymentDate?: Date;
  paymentMethod: "cash" | "bank_transfer" | "cheque";
  remarks?: string;
  processedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const salarySchema = new Schema<ISalary>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    basicSalary: { type: Number, required: true },
    allowances: { type: Number, required: true, default: 0 },
    deductions: { type: Number, required: true, default: 0 },
    bonus: { type: Number, required: true, default: 0 },
    netSalary: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "cancelled"],
      required: true,
      default: "pending",
    },
    paymentDate: { type: Date },
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "cheque"],
      required: true,
      default: "bank_transfer",
    },
    remarks: { type: String },
    processedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Compound index to ensure uniqueness per employee, month and year
salarySchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

// Pre-validate hook to calculate netSalary
salarySchema.pre("validate", function (this: any, next: any) {
  const sal = this as any;
  sal.netSalary = sal.basicSalary + (sal.allowances || 0) + (sal.bonus || 0) - (sal.deductions || 0);
  next();
});

const Salary = mongoose.model<ISalary>("Salary", salarySchema);
export default Salary;
