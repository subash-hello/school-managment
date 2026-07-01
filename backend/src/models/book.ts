import mongoose, { Document, Schema } from "mongoose";

export interface IBook extends Document {
  title: string;
  author: string;
  isbn?: string;
  category: "Textbook" | "Reference" | "Fiction" | "Non-Fiction" | "Science" | "Mathematics" | "History" | "Literature" | "Technology" | "Other";
  publisher?: string;
  publishYear?: number;
  totalCopies: number;
  availableCopies: number;
  shelfLocation?: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const bookSchema = new Schema<IBook>(
  {
    title: { type: String, required: true },
    author: { type: String, required: true },
    isbn: { type: String, unique: true, sparse: true },
    category: {
      type: String,
      enum: ["Textbook", "Reference", "Fiction", "Non-Fiction", "Science", "Mathematics", "History", "Literature", "Technology", "Other"],
      required: true,
      default: "Other",
    },
    publisher: { type: String },
    publishYear: { type: Number },
    totalCopies: { type: Number, required: true, default: 1 },
    availableCopies: { type: Number, required: true, default: 1 },
    shelfLocation: { type: String },
    description: { type: String },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

const Book = mongoose.model<IBook>("Book", bookSchema);
export default Book;
