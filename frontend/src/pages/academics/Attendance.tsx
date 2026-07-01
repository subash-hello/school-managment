import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Calendar as CalendarIcon, CheckCircle2, XCircle, AlertCircle, Clock } from "lucide-react";
import type { Class, user } from "@/types";

interface AttendanceRecordInput {
  studentId: string;
  name: string;
  status: "present" | "absent" | "late" | "excused";
  remarks: string;
}

export default function Attendance() {
  const { user: currentUser, year } = useAuth();
  const isTeacher = currentUser?.role === "teacher" || currentUser?.role === "admin";
  const isStudent = currentUser?.role === "student";

  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [date, setDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  
  // Teacher markings state
  const [records, setRecords] = useState<AttendanceRecordInput[]>([]);

  // Student specific history
  const [studentSummary, setStudentSummary] = useState<any>(null);
  const [studentHistory, setStudentHistory] = useState<any[]>([]);

  // Fetch classes for teacher/admin
  useEffect(() => {
    if (isTeacher) {
      const fetchClasses = async () => {
        try {
          const { data } = await api.get("/classes?limit=100");
          setClasses(data.classes || []);
        } catch (err) {
          toast.error("Failed to load classes");
        }
      };
      fetchClasses();
    }
  }, [isTeacher]);

  // Fetch attendance if class and date are chosen
  useEffect(() => {
    if (isTeacher && selectedClass && date) {
      const fetchAttendance = async () => {
        try {
          setLoading(true);
          // 1. Fetch class students
          const { data: classData } = await api.get(`/classes/${selectedClass}`);
          const studentsList: user[] = classData.students || [];

          // 2. Fetch existing attendance if any
          const { data: existingData } = await api.get(
            `/attendance/class/${selectedClass}?date=${date}`
          );

          if (existingData && existingData.length > 0 && existingData[0].records) {
            // Populate existing records
            const mappedRecords = studentsList.map((stud) => {
              const match = existingData[0].records.find(
                (r: any) => r.student._id === stud._id
              );
              return {
                studentId: stud._id,
                name: stud.name,
                status: match ? match.status : "present",
                remarks: match ? match.remarks || "" : "",
              };
            });
            setRecords(mappedRecords);
          } else {
            // Default to present
            const defaultRecords = studentsList.map((stud) => ({
              studentId: stud._id,
              name: stud.name,
              status: "present" as const,
              remarks: "",
            }));
            setRecords(defaultRecords);
          }
        } catch (err) {
          toast.error("Failed to load attendance sheet");
        } finally {
          setLoading(false);
        }
      };
      fetchAttendance();
    }
  }, [isTeacher, selectedClass, date]);

  // Fetch student history if student
  useEffect(() => {
    if (isStudent && currentUser) {
      const fetchStudentData = async () => {
        try {
          setLoading(true);
          const { data } = await api.get(`/attendance/student/${currentUser._id}`);
          setStudentSummary(data.summary);
          setStudentHistory(data.history);
        } catch (err) {
          toast.error("Failed to load attendance history");
        } finally {
          setLoading(false);
        }
      };
      fetchStudentData();
    }
  }, [isStudent, currentUser]);

  const handleStatusChange = (studentId: string, status: "present" | "absent" | "late" | "excused") => {
    setRecords((prev) =>
      prev.map((rec) => (rec.studentId === studentId ? { ...rec, status } : rec))
    );
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setRecords((prev) =>
      prev.map((rec) => (rec.studentId === studentId ? { ...rec, remarks } : rec))
    );
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !date || !year) {
      toast.error("Invalid configurations");
      return;
    }
    try {
      setMarking(true);
      await api.post("/attendance", {
        classId: selectedClass,
        date,
        records,
        academicYearId: year._id,
      });
      toast.success("Attendance saved successfully");
    } catch (err) {
      toast.error("Failed to save attendance");
    } finally {
      setMarking(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "present":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Present</Badge>;
      case "absent":
        return <Badge variant="destructive">Absent</Badge>;
      case "late":
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-black dark:text-white">Late</Badge>;
      case "excused":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Excused</Badge>;
      default:
        return null;
    }
  };

  if (isStudent) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Attendance</h1>
          <p className="text-muted-foreground">Track your classroom attendance and percentages.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
          </div>
        ) : (
          <>
            {studentSummary && (
              <div className="grid gap-4 md:grid-cols-4">
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Attendance Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-[#3ecf8e]">{studentSummary.percentage}%</div>
                    <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-[#3ecf8e] h-full"
                        style={{ width: `${studentSummary.percentage}%` }}
                      ></div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Present Days</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center gap-4">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                    <div className="text-3xl font-bold">{studentSummary.present}</div>
                  </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Late Days</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center gap-4">
                    <Clock className="h-8 w-8 text-amber-500" />
                    <div className="text-3xl font-bold">{studentSummary.late}</div>
                  </CardContent>
                </Card>

                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Absent Days</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center gap-4">
                    <XCircle className="h-8 w-8 text-rose-500" />
                    <div className="text-3xl font-bold">{studentSummary.absent}</div>
                  </CardContent>
                </Card>
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Attendance History</CardTitle>
                <CardDescription>Log of all marked classroom dates</CardDescription>
              </CardHeader>
              <CardContent>
                {studentHistory.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No attendance records found.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentHistory.map((hist, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">
                            {new Date(hist.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell>{hist.class?.name || "N/A"}</TableCell>
                          <TableCell>{getStatusBadge(hist.status)}</TableCell>
                          <TableCell className="text-muted-foreground">{hist.remarks || "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    );
  }

  // Teacher/Admin View
  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance Manager</h1>
        <p className="text-muted-foreground">Select class and date to mark student attendance.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-end">
        <div className="space-y-2 flex-1">
          <label className="text-sm font-medium text-muted-foreground">Class</label>
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger>
              <SelectValue placeholder="Select class to mark" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((cls) => (
                <SelectItem key={cls._id} value={cls._id}>
                  {cls.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">Date</label>
          <div className="relative">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-48 pr-10"
            />
            <CalendarIcon className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {!selectedClass ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <AlertCircle className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">No Class Selected</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Please choose a class from the dropdown above to mark attendance for this date.
          </p>
        </Card>
      ) : loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center">
            <div>
              <CardTitle>Attendance Sheet</CardTitle>
              <CardDescription>
                Mark student presence for {new Date(date).toLocaleDateString()}
              </CardDescription>
            </div>
            <Button
              className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]"
              onClick={handleSaveAttendance}
              disabled={marking}
            >
              {marking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Attendance
            </Button>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No students enrolled in this class.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((rec) => (
                    <TableRow key={rec.studentId}>
                      <TableCell className="font-medium">{rec.name}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={rec.status === "present" ? "default" : "outline"}
                            className={rec.status === "present" ? "bg-emerald-500 hover:bg-emerald-600 text-white" : ""}
                            onClick={() => handleStatusChange(rec.studentId, "present")}
                          >
                            Present
                          </Button>
                          <Button
                            size="sm"
                            variant={rec.status === "absent" ? "destructive" : "outline"}
                            onClick={() => handleStatusChange(rec.studentId, "absent")}
                          >
                            Absent
                          </Button>
                          <Button
                            size="sm"
                            variant={rec.status === "late" ? "default" : "outline"}
                            className={rec.status === "late" ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}
                            onClick={() => handleStatusChange(rec.studentId, "late")}
                          >
                            Late
                          </Button>
                          <Button
                            size="sm"
                            variant={rec.status === "excused" ? "default" : "outline"}
                            className={rec.status === "excused" ? "bg-blue-500 hover:bg-blue-600 text-white" : ""}
                            onClick={() => handleStatusChange(rec.studentId, "excused")}
                          >
                            Excused
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          placeholder="e.g. medical leave, late bus"
                          value={rec.remarks}
                          onChange={(e) => handleRemarksChange(rec.studentId, e.target.value)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
