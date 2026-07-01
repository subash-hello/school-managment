import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import { useNavigate } from "react-router";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Calendar, BookOpen, User, CheckCircle2, Clipboard } from "lucide-react";
import type { Assignment, Class, subject } from "@/types";

export default function Assignments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);

  // Form dialog state
  const [isOpen, setIsOpen] = useState(false);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<subject[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    subject: "",
    class: "",
    dueDate: "",
    totalMarks: "100",
  });

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/assignments");
      setAssignments(data);
    } catch (err) {
      toast.error("Failed to load assignments list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  // Fetch classes and subjects for creation form
  useEffect(() => {
    if (isTeacher && isOpen) {
      const fetchFormContext = async () => {
        try {
          const { data: classData } = await api.get("/classes?limit=100");
          const { data: subjectData } = await api.get("/subjects?limit=100");
          setClasses(classData.classes || []);
          setSubjects(subjectData.subjects || []);
        } catch (err) {
          toast.error("Failed to load classes or subjects");
        }
      };
      fetchFormContext();
    }
  }, [isTeacher, isOpen]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/assignments", {
        ...form,
        totalMarks: Number(form.totalMarks),
      });
      toast.success("Assignment created successfully");
      setIsOpen(false);
      setForm({ title: "", description: "", subject: "", class: "", dueDate: "", totalMarks: "100" });
      fetchAssignments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create assignment");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this assignment?")) return;
    try {
      await api.delete(`/assignments/${id}`);
      toast.success("Assignment deleted successfully");
      fetchAssignments();
    } catch (err) {
      toast.error("Failed to delete assignment");
    }
  };

  const getStatusBadge = (dueDateStr: string) => {
    const dueDate = new Date(dueDateStr);
    const now = new Date();
    if (now > dueDate) {
      return <Badge variant="destructive">Overdue</Badge>;
    } else {
      const diffTime = Math.abs(dueDate.getTime() - now.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return <Badge className="bg-blue-500">{diffDays} days remaining</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
          <p className="text-muted-foreground">Distribute, submit, and grade academic assignments.</p>
        </div>
        {isTeacher && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> New Assignment
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSubmit}>
                <DialogHeader>
                  <DialogTitle>Create Assignment</DialogTitle>
                  <DialogDescription>
                    Assign tasks to a specific class and subject with scoring criteria.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="title" className="text-right">Title</Label>
                    <Input
                      id="title"
                      className="col-span-3"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="subject" className="text-right">Subject</Label>
                    <Select
                      value={form.subject}
                      onValueChange={(val) => setForm({ ...form, subject: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((sub) => (
                          <SelectItem key={sub._id} value={sub._id}>{sub.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="class" className="text-right">Class</Label>
                    <Select
                      value={form.class}
                      onValueChange={(val) => setForm({ ...form, class: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((cls) => (
                          <SelectItem key={cls._id} value={cls._id}>{cls.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="dueDate" className="text-right">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="datetime-local"
                      className="col-span-3"
                      value={form.dueDate}
                      onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="totalMarks" className="text-right">Total Marks</Label>
                    <Input
                      id="totalMarks"
                      type="number"
                      className="col-span-3"
                      value={form.totalMarks}
                      onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
                      required
                      min={1}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="description" className="text-right">Description</Label>
                    <Textarea
                      id="description"
                      className="col-span-3"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Assignment
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : assignments.length === 0 ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <Clipboard className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">No Assignments Listed</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Active assignments, projects, or homework tasks will appear here.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((assign) => (
            <Card
              key={assign._id}
              className="hover:shadow-lg transition-all border hover:border-[#3ecf8e]/40 flex flex-col cursor-pointer"
              onClick={() => navigate(`/lms/assignments/${assign._id}`)}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start gap-2">
                  <Badge variant="outline" className="border-teal-400/30 text-teal-500">
                    {assign.subject.name}
                  </Badge>
                  {getStatusBadge(assign.dueDate as string)}
                </div>
                <CardTitle className="text-lg font-bold leading-tight mt-1 truncate" title={assign.title}>
                  {assign.title}
                </CardTitle>
                <CardDescription className="text-xs">Class: {assign.class.name}</CardDescription>
              </CardHeader>
              <CardContent className="py-2 flex-grow text-xs text-muted-foreground">
                {assign.description && (
                  <p className="line-clamp-3 leading-relaxed">{assign.description}</p>
                )}
                <div className="flex flex-col gap-1 mt-4 text-[10px] border-t pt-2">
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span>Assigned by: <strong>{assign.teacher.name}</strong></span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    <span>Due: <strong>{new Date(assign.dueDate).toLocaleString()}</strong></span>
                  </div>
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-muted-foreground" />
                    <span>Total Marks: <strong>{assign.totalMarks}</strong></span>
                  </div>
                </div>
              </CardContent>
              {isTeacher && (
                <CardFooter className="pt-2 border-t mt-auto flex justify-between">
                  <Button variant="ghost" size="sm" className="text-rose-500 hover:text-rose-600" onClick={(e) => handleDelete(assign._id, e)}>
                    Delete
                  </Button>
                  <Button size="sm" variant="outline">
                    View Submissions
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
