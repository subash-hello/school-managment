import mongoose, { Document, Schema } from "mongoose";

export interface IGrade extends Document {
  student: mongoose.Types.ObjectId;
  class: mongoose.Types.ObjectId;
  subject: mongoose.Types.ObjectId;
  academicYear: mongoose.Types.ObjectId;
  term: "first" | "second" | "third" | "final";
  marksObtained: number;
  totalMarks: number;
  grade: string;
  gpa: number;
  remarks?: string;
  gradedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const gradeSchema = new Schema<IGrade>(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    class: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    academicYear: { type: Schema.Types.ObjectId, ref: "AcademicYear", required: true },
    term: {
      type: String,
      enum: ["first", "second", "third", "final"],
      required: true,
    },
    marksObtained: { type: Number, required: true },
    totalMarks: { type: Number, required: true, default: 100 },
    grade: { type: String },
    gpa: { type: Number },
    remarks: { type: String },
    gradedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Compound index to ensure uniqueness per student, subject, term, and academicYear
gradeSchema.index({ student: 1, subject: 1, term: 1, academicYear: 1 }, { unique: true });

// Pre-save hook to calculate grade letter and GPA
gradeSchema.pre("save", function (this: any, next: any) {
  const doc = this as any;
  const percentage = (doc.marksObtained / doc.totalMarks) * 100;
  if (percentage >= 90) {
    doc.grade = "A+";
    doc.gpa = 4.0;
  } else if (percentage >= 80) {
    doc.grade = "A";
    doc.gpa = 3.7;
  } else if (percentage >= 70) {
    doc.grade = "B+";
    doc.gpa = 3.3;
  } else if (percentage >= 60) {
    doc.grade = "B";
    doc.gpa = 3.0;
  } else if (percentage >= 50) {
    doc.grade = "C+";
    doc.gpa = 2.3;
  } else if (percentage >= 40) {
    doc.grade = "C";
    doc.gpa = 2.0;
  } else if (percentage >= 30) {
    doc.grade = "D";
    doc.gpa = 1.0;
  } else {
    doc.grade = "F";
    doc.gpa = 0.0;
  }
  next();
});

const Grade = mongoose.model<IGrade>("Grade", gradeSchema);
export default Grade;
