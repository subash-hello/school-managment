import mongoose, { Document, Schema } from "mongoose";

export interface IAttendanceRecord {
  student: mongoose.Types.ObjectId;
  status: "present" | "absent" | "late" | "excused";
  remarks?: string;
}

export interface IAttendance extends Document {
  class: mongoose.Types.ObjectId;
  date: Date;
  academicYear: mongoose.Types.ObjectId;
  records: IAttendanceRecord[];
  markedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    class: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    date: { type: Date, required: true },
    academicYear: { type: Schema.Types.ObjectId, ref: "AcademicYear", required: true },
    records: [
      {
        student: { type: Schema.Types.ObjectId, ref: "User", required: true },
        status: {
          type: String,
          enum: ["present", "absent", "late", "excused"],
          required: true,
        },
        remarks: { type: String },
      },
    ],
    markedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Compound index to ensure uniqueness per class, date, and academic year
attendanceSchema.index({ class: 1, date: 1, academicYear: 1 }, { unique: true });

const Attendance = mongoose.model<IAttendance>("Attendance", attendanceSchema);
export default Attendance;
