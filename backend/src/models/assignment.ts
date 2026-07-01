import mongoose, { Document, Schema } from "mongoose";

export interface ISubmission {
  student: mongoose.Types.ObjectId;
  submittedAt: Date;
  content?: string;
  attachments: string[];
  marks?: number;
  feedback?: string;
  isGraded: boolean;
}

export interface IAssignment extends Document {
  title: string;
  description?: string;
  subject: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  teacher: mongoose.Types.ObjectId;
  dueDate: Date;
  totalMarks: number;
  attachments: string[];
  isActive: boolean;
  submissions: ISubmission[];
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<ISubmission>({
  student: { type: Schema.Types.ObjectId, ref: "User", required: true },
  submittedAt: { type: Date, required: true, default: Date.now },
  content: { type: String },
  attachments: [{ type: String }],
  marks: { type: Number },
  feedback: { type: String },
  isGraded: { type: Boolean, required: true, default: false },
});

const assignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    description: { type: String },
    subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    class: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    teacher: { type: Schema.Types.ObjectId, ref: "User", required: true },
    dueDate: { type: Date, required: true },
    totalMarks: { type: Number, required: true, default: 100 },
    attachments: [{ type: String }],
    isActive: { type: Boolean, required: true, default: true },
    submissions: [submissionSchema],
  },
  { timestamps: true }
);

const Assignment = mongoose.model<IAssignment>("Assignment", assignmentSchema);
export default Assignment;
