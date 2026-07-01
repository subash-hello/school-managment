import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Award, BookOpen, Star, RefreshCw } from "lucide-react";
import type { Class, subject, user } from "@/types";

interface StudentGradeInput {
  studentId: string;
  name: string;
  marksObtained: string;
  totalMarks: string;
  remarks: string;
  gradeId?: string; // if existing
}

export default function Grades() {
  const { user: currentUser, year } = useAuth();
  
  const isTeacher = currentUser?.role === "teacher" || currentUser?.role === "admin";
  const isStudent = currentUser?.role === "student";

  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<subject[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("first");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Teacher inputs state
  const [gradesInput, setGradesInput] = useState<StudentGradeInput[]>([]);

  // Rankings state
  const [rankings, setRankings] = useState<any[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);

  // Student report card state
  const [reportCard, setReportCard] = useState<any>(null);

  // Fetch classes & subjects for teacher
  useEffect(() => {
    if (isTeacher) {
      const fetchContext = async () => {
        try {
          const { data: classData } = await api.get("/classes?limit=100");
          const { data: subjectData } = await api.get("/subjects?limit=100");
          setClasses(classData.classes || []);
          setSubjects(subjectData.subjects || []);
        } catch (err) {
          toast.error("Failed to load grading context");
        }
      };
      fetchContext();
    }
  }, [isTeacher]);

  // Load student report card if student
  const fetchStudentReport = async () => {
    if (isStudent && currentUser) {
      try {
        setLoading(true);
        const { data } = await api.get(`/grades/report/${currentUser._id}`);
        setReportCard(data);
      } catch (err) {
        toast.error("Failed to load report card statement");
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchStudentReport();
  }, [isStudent, currentUser]);

  // Load student list & existing grades when class, subject, and term are selected
  useEffect(() => {
    if (isTeacher && selectedClass && selectedSubject && selectedTerm) {
      const fetchGradesSheet = async () => {
        try {
          setLoading(true);
          // 1. Fetch class students
          const { data: classDetails } = await api.get(`/classes/${selectedClass}`);
          const studentsList: user[] = classDetails.students || [];

          // 2. Fetch existing grades
          const { data: existingGrades } = await api.get(
            `/grades?classId=${selectedClass}&subjectId=${selectedSubject}&term=${selectedTerm}`
          );

          // 3. Map students to input sheet
          const mappedInput = studentsList.map((stud) => {
            const match = existingGrades.find((g: any) => g.student._id === stud._id);
            return {
              studentId: stud._id,
              name: stud.name,
              marksObtained: match ? match.marksObtained.toString() : "",
              totalMarks: match ? match.totalMarks.toString() : "100",
              remarks: match ? match.remarks || "" : "",
              gradeId: match ? match._id : undefined,
            };
          });

          setGradesInput(mappedInput);
        } catch (err) {
          toast.error("Failed to load grades entry sheet");
        } finally {
          setLoading(false);
        }
      };
      fetchGradesSheet();
    }
  }, [isTeacher, selectedClass, selectedSubject, selectedTerm]);

  // Fetch rankings for class
  const fetchClassRankings = async () => {
    if (selectedClass && selectedTerm) {
      try {
        setLoadingRanks(true);
        const { data } = await api.get(`/grades/rankings/${selectedClass}?term=${selectedTerm}`);
        setRankings(data);
      } catch (err) {
        toast.error("Failed to load class rankings");
      } finally {
        setLoadingRanks(false);
      }
    }
  };

  useEffect(() => {
    if (isTeacher) fetchClassRankings();
  }, [isTeacher, selectedClass, selectedTerm]);

  const handleMarksChange = (studentId: string, value: string) => {
    setGradesInput((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, marksObtained: value } : item))
    );
  };

  const handleTotalChange = (studentId: string, value: string) => {
    setGradesInput((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, totalMarks: value } : item))
    );
  };

  const handleRemarksChange = (studentId: string, value: string) => {
    setGradesInput((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, remarks: value } : item))
    );
  };

  // Save single grade
  const handleSaveGrade = async (item: StudentGradeInput) => {
    if (!item.marksObtained.trim() || !year) {
      toast.error("Marks obtained is required to grade");
      return;
    }
    try {
      setSaving(true);
      await api.post("/grades", {
        studentId: item.studentId,
        classId: selectedClass,
        subjectId: selectedSubject,
        academicYearId: year._id,
        term: selectedTerm,
        marksObtained: Number(item.marksObtained),
        totalMarks: Number(item.totalMarks),
        remarks: item.remarks,
      });
      toast.success(`Grade saved for ${item.name}`);
      fetchClassRankings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save student grade");
    } finally {
      setSaving(false);
    }
  };

  const calculateGradeLetter = (marks: string, total: string) => {
    const m = Number(marks);
    const t = Number(total);
    if (isNaN(m) || isNaN(t) || t === 0 || !marks.trim()) return "-";
    const percentage = (m / t) * 100;

    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B+";
    if (percentage >= 60) return "B";
    if (percentage >= 50) return "C+";
    if (percentage >= 40) return "C";
    if (percentage >= 30) return "D";
    return "F";
  };

  const getGradeBadge = (letter: string) => {
    switch (letter) {
      case "A+":
      case "A":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold">{letter}</Badge>;
      case "B+":
      case "B":
        return <Badge className="bg-blue-500 hover:bg-blue-600 text-white font-bold">{letter}</Badge>;
      case "C+":
      case "C":
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-black dark:text-white font-bold">{letter}</Badge>;
      case "D":
        return <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-bold">{letter}</Badge>;
      case "F":
        return <Badge variant="destructive" className="font-bold">{letter}</Badge>;
      default:
        return <Badge variant="outline">-</Badge>;
    }
  };

  const getRankMedal = (rank: number) => {
    if (rank === 1) return <span className="text-xl">🥇</span>;
    if (rank === 2) return <span className="text-xl">🥈</span>;
    if (rank === 3) return <span className="text-xl">🥉</span>;
    return <span className="text-sm font-bold text-muted-foreground">{rank}</span>;
  };

  if (isStudent) {
    return (
      <div className="p-6 space-y-6 animate-in fade-in duration-300">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Report Card</h1>
          <p className="text-muted-foreground">View your term-wise academic performance and marks sheet.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
          </div>
        ) : !reportCard ? (
          <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
            <Award className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg">No Grades Published</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1">
              Your grades, GPAs, and class ranks for the academic terms will be displayed here once posted.
            </p>
          </Card>
        ) : (
          <div className="space-y-8">
            {["first", "second", "third", "final"].map((term) => {
              const termData = reportCard[term];
              if (!termData || termData.grades.length === 0) return null;

              return (
                <Card key={term}>
                  <CardHeader className="flex flex-row justify-between items-center bg-muted/20 border-b">
                    <div>
                      <CardTitle className="capitalize font-bold text-lg">{term} Term Statement</CardTitle>
                      <CardDescription>Academic transcript details</CardDescription>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-muted-foreground">Term GPA</div>
                      <div className="text-2xl font-black text-[#3ecf8e]">{termData.termGpa}</div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Subject</TableHead>
                          <TableHead>Marks Obtained</TableHead>
                          <TableHead>Total Marks</TableHead>
                          <TableHead>Grade Letter</TableHead>
                          <TableHead>GPA</TableHead>
                          <TableHead>Remarks</TableHead>
                          <TableHead>Teacher</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {termData.grades.map((g: any, idx: number) => (
                          <TableRow key={idx}>
                            <TableCell className="font-semibold">{g.subject.name}</TableCell>
                            <TableCell className="font-bold">{g.marksObtained}</TableCell>
                            <TableCell>{g.totalMarks}</TableCell>
                            <TableCell>{getGradeBadge(g.grade)}</TableCell>
                            <TableCell className="font-bold">{g.gpa}</TableCell>
                            <TableCell className="text-muted-foreground italic text-xs">
                              {g.remarks ? `"${g.remarks}"` : "-"}
                            </TableCell>
                            <TableCell className="text-xs">{g.gradedBy.name}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Teacher/Admin View
  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Grades & Grading</h1>
        <p className="text-muted-foreground">Manage student evaluations, marks records, and term report cards.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-end bg-muted/10 p-4 border rounded-xl">
        <div className="space-y-2 flex-1">
          <Label>Class</Label>
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger>
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((cls) => (
                <SelectItem key={cls._id} value={cls._id}>{cls.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 flex-1">
          <Label>Subject</Label>
          <Select value={selectedSubject} onValueChange={setSelectedSubject}>
            <SelectTrigger>
              <SelectValue placeholder="Select Subject" />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((sub) => (
                <SelectItem key={sub._id} value={sub._id}>{sub.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 w-48">
          <Label>Term</Label>
          <Select value={selectedTerm} onValueChange={setSelectedTerm}>
            <SelectTrigger>
              <SelectValue placeholder="Select Term" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="first">First Term</SelectItem>
              <SelectItem value="second">Second Term</SelectItem>
              <SelectItem value="third">Third Term</SelectItem>
              <SelectItem value="final">Final Exam</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!selectedClass || !selectedSubject ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">Filters Configuration Required</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Choose a classroom and subject target from the panel above to begin grading student performance.
          </p>
        </Card>
      ) : (
        <Tabs defaultValue="sheet" className="space-y-4">
          <TabsList>
            <TabsTrigger value="sheet">Grading Sheet</TabsTrigger>
            <TabsTrigger value="rankings" onClick={fetchClassRankings}>
              Class Rankings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sheet" className="space-y-4">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
              </div>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Grading Evaluation Sheet</CardTitle>
                  <CardDescription>Enter marks obtained out of total points. Grade updates in real-time.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Marks Obtained</TableHead>
                        <TableHead>Total Marks</TableHead>
                        <TableHead>Estimated Grade</TableHead>
                        <TableHead>Remarks</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {gradesInput.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                            No students registered in this class.
                          </TableCell>
                        </TableRow>
                      ) : (
                        gradesInput.map((item) => (
                          <TableRow key={item.studentId}>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                placeholder="Marks"
                                value={item.marksObtained}
                                onChange={(e) => handleMarksChange(item.studentId, e.target.value)}
                                className="w-24"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={item.totalMarks}
                                onChange={(e) => handleTotalChange(item.studentId, e.target.value)}
                                className="w-24"
                              />
                            </TableCell>
                            <TableCell>
                              {getGradeBadge(calculateGradeLetter(item.marksObtained, item.totalMarks))}
                            </TableCell>
                            <TableCell>
                              <Input
                                placeholder="remarks, e.g. good work"
                                value={item.remarks}
                                onChange={(e) => handleRemarksChange(item.studentId, e.target.value)}
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]"
                                size="sm"
                                onClick={() => handleSaveGrade(item)}
                                disabled={saving}
                              >
                                Save
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="rankings" className="space-y-4">
            {loadingRanks ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
              </div>
            ) : (
              <Card>
                <CardHeader className="flex flex-row justify-between items-center">
                  <div>
                    <CardTitle>Class Rankings Table</CardTitle>
                    <CardDescription>Performance rank based on total aggregated marks obtained in this term.</CardDescription>
                  </div>
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={fetchClassRankings}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rank</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Total Term Marks</TableHead>
                        <TableHead>Term Percentage</TableHead>
                        <TableHead>Term GPA</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rankings.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                            No student scores recorded in this term for ranking calculations.
                          </TableCell>
                        </TableRow>
                      ) : (
                        rankings.map((rank) => (
                          <TableRow key={rank.student._id}>
                            <TableCell className="font-semibold">{getRankMedal(rank.rank)}</TableCell>
                            <TableCell className="font-semibold">{rank.student.name}</TableCell>
                            <TableCell className="font-bold text-[#3ecf8e]">{rank.totalMarks}</TableCell>
                            <TableCell>{rank.percentage}%</TableCell>
                            <TableCell className="font-bold">{rank.gpa} / 4.0</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
