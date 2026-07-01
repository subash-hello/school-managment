export type UserRole = "admin" | "teacher" | "student" | "parent";

export interface pagination {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface user {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  studentClass?: Class;
  teacherSubjects?: subject[];
}

export interface academicYear {
  _id: string;
  name: string; // "2024-2025"
  fromYear: Date; // "2024-09-01"
  toYear: Date; // "2025-06-30"
  isCurrent: boolean; // true/false
}

export interface Class {
  _id: string;
  name: string; // e.g., "Grade 10"
  academicYear: academicYear; // Link to "2024-2025"
  classTeacher: user; // The main teacher in charge
  subjects: subject[]; // List of subjects taught in this class
  students: user[]; // List of students enrolled
  capacity: number; // Max students allowed (optional)
}

export interface subject {
  _id: string;
  name: string; // "Mathematics"
  code: string; // "MATH101"
  teacher?: user[]; // Default teacher for this subject
  isActive: boolean; // Indicates if the subject is currently active
}

export interface question {
  _id: string;
  questionText: string;
  type: string;
  options: string[]; // Array of strings e.g. ["A", "B", "C", "D"]
  correctAnswer: string; // Hidden from students in default queries
  points: number;
}

export interface exam {
  _id: string;
  title: string;
  subject: subject;
  class: Class;
  teacher: user;
  duration: number; // in minutes
  questions: question[];
  dueDate: Date;
  isActive: boolean;
}

export interface Submission {
  _id: string;
  score: number;
  exam: exam; // The populated exam with answers
  answers: { questionId: string; answer: string }[];
}

export interface period {
  _id: string;
  subject: { _id: string; name: string; code: string };
  teacher: { _id: string; name: string };
  startTime: string; // e.g., "08:00"
  endTime: string; // e.g., "08:45"
}

export interface schedule {
  day: string; // "Monday", "Tuesday", etc.
  periods: period[];
}

export interface AttendanceRecord {
  student: user;
  status: "present" | "absent" | "late" | "excused";
  remarks?: string;
}

export interface Attendance {
  _id: string;
  class: Class;
  date: Date | string;
  academicYear: academicYear;
  records: AttendanceRecord[];
  markedBy: user;
}

export interface Book {
  _id: string;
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
}

export interface BookIssue {
  _id: string;
  book: Book;
  student: user;
  issuedBy: user;
  issueDate: Date | string;
  dueDate: Date | string;
  returnDate?: Date | string | null;
  status: "issued" | "returned" | "overdue";
  fine: number;
  remarks?: string;
}

export interface AssignmentSubmission {
  student: user;
  submittedAt: Date | string;
  content?: string;
  attachments: string[];
  marks?: number;
  feedback?: string;
  isGraded: boolean;
}

export interface Assignment {
  _id: string;
  title: string;
  description?: string;
  subject: subject;
  class: Class;
  teacher: user;
  dueDate: Date | string;
  totalMarks: number;
  attachments: string[];
  isActive: boolean;
  submissions: AssignmentSubmission[];
}

export interface Material {
  _id: string;
  title: string;
  description?: string;
  subject: subject;
  class: Class;
  teacher: user;
  type: "notes" | "presentation" | "video" | "document" | "link" | "other";
  fileUrl: string;
  isActive: boolean;
  createdAt: string;
}

export interface Fee {
  _id: string;
  name: string;
  amount: number;
  class: Class;
  academicYear: academicYear;
  dueDate?: Date | string;
  description?: string;
  isActive: boolean;
}

export interface FeePayment {
  _id: string;
  student: user;
  fee: Fee;
  amountPaid: number;
  paymentDate: Date | string;
  paymentMethod: "cash" | "bank_transfer" | "online" | "cheque";
  receiptNumber: string;
  status: "paid" | "partial" | "pending" | "overdue";
  remarks?: string;
  receivedBy: user;
}

export interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: "Utilities" | "Maintenance" | "Supplies" | "Equipment" | "Transport" | "Salaries" | "Events" | "Infrastructure" | "Technology" | "Other";
  date: Date | string;
  description?: string;
  paidTo?: string;
  paymentMethod: "cash" | "bank_transfer" | "cheque" | "online";
  receipt?: string;
  approvedBy?: user;
  createdBy: user;
}

export interface Salary {
  _id: string;
  employee: user;
  month: number;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  bonus: number;
  netSalary: number;
  status: "pending" | "paid" | "cancelled";
  paymentDate?: Date | string;
  paymentMethod: "cash" | "bank_transfer" | "cheque";
  remarks?: string;
  processedBy: user;
}

export interface Announcement {
  _id: string;
  title: string;
  content: string;
  author: user;
  audience: "all" | "students" | "teachers" | "parents" | "admins";
  priority: "low" | "normal" | "high" | "urgent";
  isPinned: boolean;
  attachments: string[];
  class?: Class;
  expiresAt?: Date | string;
  isActive: boolean;
  createdAt: string;
}

export interface Event {
  _id: string;
  title: string;
  description?: string;
  startDate: Date | string;
  endDate: Date | string;
  type: "academic" | "sports" | "cultural" | "holiday" | "meeting" | "exam" | "other";
  location?: string;
  organizer?: user;
  audience: "all" | "students" | "teachers" | "parents" | "admins";
  color: string;
  isAllDay: boolean;
  isActive: boolean;
}

export interface Grade {
  _id: string;
  student: user;
  class: Class;
  subject: subject;
  academicYear: academicYear;
  term: "first" | "second" | "third" | "final";
  marksObtained: number;
  totalMarks: number;
  grade: string;
  gpa: number;
  remarks?: string;
  gradedBy: user;
}

export interface Vehicle {
  _id: string;
  vehicleNumber: string;
  type: "bus" | "van" | "car";
  capacity: number;
  driverName: string;
  driverPhone: string;
  driverLicense?: string;
  insuranceExpiry?: Date | string;
  isActive: boolean;
}

export interface Stop {
  name: string;
  pickupTime: string;
  dropTime: string;
  order: number;
}

export interface TransportRoute {
  _id: string;
  name: string;
  vehicle?: Vehicle;
  stops: Stop[];
  students: user[];
  monthlyFee: number;
  isActive: boolean;
}

export interface Room {
  _id: string;
  roomNumber: string;
  building: string;
  floor: number;
  type: "single" | "double" | "dormitory";
  capacity: number;
  occupants: user[];
  monthlyRent: number;
  amenities: string[];
  isActive: boolean;
}

export interface HostelAllocation {
  _id: string;
  student: user;
  room: Room;
  checkInDate: Date | string;
  checkOutDate?: Date | string | null;
  status: "active" | "checked_out" | "transferred";
  remarks?: string;
}

