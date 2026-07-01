import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, Calendar, BookOpen, Clipboard, User, Award, CheckCircle2 } from "lucide-react";
import type { Assignment } from "@/types";

export default function Assignment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const isTeacher = user?.role === "teacher" || user?.role === "admin";
  const isStudent = user?.role === "student";

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);

  // Student form state
  const [submissionContent, setSubmissionContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Teacher grade dialog state
  const [isGradeOpen, setIsGradeOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [gradeForm, setGradeForm] = useState({
    marks: "",
    feedback: "",
  });
  const [grading, setGrading] = useState(false);

  const fetchAssignmentDetails = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/assignments/${id}`);
      setAssignment(data);

      // Check if student already submitted and fill text
      if (isStudent && data.submissions && data.submissions.length > 0) {
        setSubmissionContent(data.submissions[0].content || "");
      }
    } catch (err) {
      toast.error("Failed to load assignment details");
      navigate("/lms/assignments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchAssignmentDetails();
  }, [id]);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submissionContent.trim()) {
      toast.error("Submission content cannot be empty");
      return;
    }
    try {
      setSubmitting(true);
      await api.post(`/assignments/${id}/submit`, {
        content: submissionContent,
      });
      toast.success("Assignment submitted successfully");
      fetchAssignmentDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to submit assignment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !assignment) return;
    try {
      setGrading(true);
      await api.post(`/assignments/${id}/grade/${selectedStudent._id}`, {
        marks: Number(gradeForm.marks),
        feedback: gradeForm.feedback,
      });
      toast.success(`Submission graded for ${selectedStudent.name}`);
      setIsGradeOpen(false);
      setGradeForm({ marks: "", feedback: "" });
      fetchAssignmentDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to submit grade");
    } finally {
      setGrading(false);
    }
  };

  const getStatusBadge = (dueDateStr: string) => {
    const dueDate = new Date(dueDateStr);
    const now = new Date();
    if (now > dueDate) {
      return <Badge variant="destructive">Due date passed</Badge>;
    } else {
      return <Badge className="bg-emerald-500 hover:bg-emerald-600">Active</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[80vh]">
        <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
      </div>
    );
  }

  if (!assignment) return null;

  const mySubmission = isStudent && assignment.submissions && assignment.submissions.length > 0
    ? assignment.submissions[0]
    : null;

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate("/lms/assignments")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Assignments
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Assignment Details */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <Badge variant="outline" className="border-indigo-400/30 text-indigo-500">
                    {assignment.subject.name}
                  </Badge>
                  <CardTitle className="text-2xl font-bold mt-2">{assignment.title}</CardTitle>
                  <CardDescription className="text-xs">Class: {assignment.class.name}</CardDescription>
                </div>
                {getStatusBadge(assignment.dueDate as string)}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {assignment.description && (
                <div className="bg-muted/30 border p-4 rounded-lg text-sm leading-relaxed whitespace-pre-line">
                  {assignment.description}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground pt-4 border-t">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  <span>Teacher: <strong>{assignment.teacher.name}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Due: <strong>{new Date(assignment.dueDate).toLocaleString()}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <span>Total Marks: <strong>{assignment.totalMarks}</strong></span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Student Area: Submission Form */}
          {isStudent && (
            <Card>
              <CardHeader>
                <CardTitle>My Submission</CardTitle>
                <CardDescription>
                  {mySubmission
                    ? "Review your submission details and marks below."
                    : "Write or paste your submission content to complete this task."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {mySubmission ? (
                  <div className="space-y-4">
                    <div className="bg-muted/30 border p-4 rounded-lg text-sm leading-relaxed whitespace-pre-line">
                      {mySubmission.content}
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground border-t pt-2">
                      <span>Submitted: {new Date(mySubmission.submittedAt).toLocaleString()}</span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                        Status: {mySubmission.isGraded ? "Graded" : "Pending Grading"}
                      </span>
                    </div>

                    {mySubmission.isGraded && (
                      <div className="bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-lg flex items-start gap-4">
                        <Award className="h-8 w-8 text-emerald-500 shrink-0" />
                        <div className="space-y-1">
                          <h4 className="font-bold text-emerald-500">Grade & Marks</h4>
                          <p className="text-2xl font-black">
                            {mySubmission.marks} <span className="text-sm font-normal text-muted-foreground">/ {assignment.totalMarks}</span>
                          </p>
                          {mySubmission.feedback && (
                            <p className="text-sm italic text-muted-foreground mt-2">
                              Feedback: "{mySubmission.feedback}"
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleStudentSubmit} className="space-y-4">
                    <Textarea
                      placeholder="Write your assignment submission text here..."
                      rows={8}
                      value={submissionContent}
                      onChange={(e) => setSubmissionContent(e.target.value)}
                      required
                      disabled={new Date() > new Date(assignment.dueDate)}
                    />
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]"
                        disabled={submitting || new Date() > new Date(assignment.dueDate)}
                      >
                        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Submit Assignment
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          )}

          {/* Teacher Area: Submissions Table */}
          {isTeacher && (
            <Card>
              <CardHeader>
                <CardTitle>Student Submissions</CardTitle>
                <CardDescription>
                  List of submissions from students enrolled in class {assignment.class.name}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!assignment.submissions || assignment.submissions.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No submissions recorded yet.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Submitted At</TableHead>
                        <TableHead>Marks</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignment.submissions.map((sub: any) => (
                        <TableRow key={sub._id || sub.student._id}>
                          <TableCell className="font-medium">{sub.student?.name || "Student"}</TableCell>
                          <TableCell>{new Date(sub.submittedAt).toLocaleString()}</TableCell>
                          <TableCell className="font-bold">
                            {sub.isGraded ? `${sub.marks} / ${assignment.totalMarks}` : "-"}
                          </TableCell>
                          <TableCell>
                            {sub.isGraded ? (
                              <Badge className="bg-emerald-500">Graded</Badge>
                            ) : (
                              <Badge className="bg-amber-500">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedStudent(sub.student);
                                setGradeForm({
                                  marks: sub.marks?.toString() || "",
                                  feedback: sub.feedback || "",
                                });
                                setIsGradeOpen(true);
                              }}
                            >
                              {sub.isGraded ? "Edit Grade" : "Grade"}
                            </Button>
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

        {/* Right Column: Statistics / Submission preview */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Grading Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Class Strength:</span>
                <span className="font-bold">{assignment.class.students?.length || 0}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Submitted:</span>
                <span className="font-bold text-blue-500">{assignment.submissions?.length || 0}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Graded:</span>
                <span className="font-bold text-emerald-500">
                  {assignment.submissions?.filter((s) => s.isGraded).length || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pending Grade:</span>
                <span className="font-bold text-amber-500">
                  {assignment.submissions?.filter((s) => !s.isGraded).length || 0}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Grade Dialog */}
      {selectedStudent && (
        <Dialog open={isGradeOpen} onOpenChange={setIsGradeOpen}>
          <DialogContent className="max-w-md">
            <form onSubmit={handleGradeSubmit}>
              <DialogHeader>
                <DialogTitle>Grade Submission</DialogTitle>
                <DialogDescription>
                  Grade the submission made by student <strong>{selectedStudent.name}</strong>.
                </DialogDescription>
              </DialogHeader>

              {/* Submission preview */}
              <div className="my-2 space-y-1">
                <Label>Submission Content</Label>
                <div className="bg-muted border p-3 rounded-lg text-xs leading-normal max-h-48 overflow-y-auto whitespace-pre-line text-muted-foreground">
                  {assignment.submissions.find((s) => s.student._id === selectedStudent._id)?.content}
                </div>
              </div>

              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="marks" className="text-right">Marks</Label>
                  <div className="col-span-3 flex items-center gap-2">
                    <Input
                      id="marks"
                      type="number"
                      value={gradeForm.marks}
                      onChange={(e) => setGradeForm({ ...gradeForm, marks: e.target.value })}
                      required
                      min={0}
                      max={assignment.totalMarks}
                    />
                    <span className="text-sm text-muted-foreground">/ {assignment.totalMarks}</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="feedback" className="text-right">Feedback</Label>
                  <Textarea
                    id="feedback"
                    className="col-span-3"
                    placeholder="Enter feedback/comments..."
                    value={gradeForm.feedback}
                    onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={grading}>
                  {grading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit Grade
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
