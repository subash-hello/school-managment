import mongoose, { Document, Schema } from "mongoose";

export interface IBookIssue extends Document {
  book: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;
  issuedBy: mongoose.Types.ObjectId;
  issueDate: Date;
  dueDate: Date;
  returnDate?: Date | null;
  status: "issued" | "returned" | "overdue";
  fine: number;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookIssueSchema = new Schema<IBookIssue>(
  {
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issueDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date, required: true },
    returnDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ["issued", "returned", "overdue"],
      required: true,
      default: "issued",
    },
    fine: { type: Number, required: true, default: 0 },
    remarks: { type: String },
  },
  { timestamps: true }
);

const BookIssue = mongoose.model<IBookIssue>("BookIssue", bookIssueSchema);
export default BookIssue;
