import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Award, AlertTriangle, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import type { user } from "@/types";

export default function Behavior() {
  const { user: authUser } = useAuth();
  const isStaff = authUser?.role === "teacher" || authUser?.role === "admin";
  const [loading, setLoading] = useState(false);
  
  const [incidents, setIncidents] = useState<any[]>([]);
  const [students, setStudents] = useState<user[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [summary, setSummary] = useState<any>({
    totalMerits: 0,
    totalDemerits: 0,
    disciplinaryActionsCount: 0,
    netPoints: 0,
  });

  // Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    type: "merit",
    points: "10",
    incident: "",
    actionTaken: "",
  });

  const loadStudents = async () => {
    try {
      const { data } = await api.get("/users?role=student&limit=100");
      setStudents(data.users || []);
    } catch (err) {
      console.error("Failed to load students list", err);
    }
  };

  const fetchIncidents = async (studentId?: string) => {
    try {
      setLoading(true);
      const url = studentId ? `/behavior?studentId=${studentId}` : "/behavior";
      const { data } = await api.get(url);
      setIncidents(data);
    } catch (err) {
      toast.error("Failed to load behavior incidents log");
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async (studentId: string) => {
    try {
      const { data } = await api.get(`/behavior/summary/${studentId}`);
      setSummary(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isStaff) {
      loadStudents();
    }
    fetchIncidents();
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      fetchIncidents(selectedStudentId);
      fetchSummary(selectedStudentId);
    } else {
      fetchIncidents();
      setSummary({ totalMerits: 0, totalDemerits: 0, disciplinaryActionsCount: 0, netPoints: 0 });
    }
  }, [selectedStudentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/behavior", form);
      toast.success("Discipline incident recorded successfully");
      setIsDialogOpen(false);
      setForm({ studentId: "", type: "merit", points: "10", incident: "", actionTaken: "" });
      
      if (selectedStudentId) {
        fetchIncidents(selectedStudentId);
        fetchSummary(selectedStudentId);
      } else {
        fetchIncidents();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to submit log");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Behavior & Discipline</h1>
          <p className="text-muted-foreground">Track merits, demerits, points reward systems, and disciplinary logs.</p>
        </div>
        {isStaff && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Record Incident
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Record Behavior Incident</DialogTitle>
                  <DialogDescription>Log a merit award, conduct demerit, or official disciplinary action.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="student" className="text-right">Student</Label>
                    <Select value={form.studentId} onValueChange={(val) => setForm({ ...form, studentId: val })}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Student" />
                      </SelectTrigger>
                      <SelectContent>
                        {students.map((s) => (
                          <SelectItem key={s._id} value={s._id}>{s.name} ({s.email})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">Action Type</Label>
                    <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="merit">Merit Award</SelectItem>
                        <SelectItem value="demerit">Demerit Point</SelectItem>
                        <SelectItem value="disciplinary_action">Disciplinary Action</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="points" className="text-right">Points</Label>
                    <Input
                      id="points"
                      type="number"
                      className="col-span-3"
                      value={form.points}
                      onChange={(e) => setForm({ ...form, points: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="incident" className="text-right">Incident</Label>
                    <Input
                      id="incident"
                      className="col-span-3"
                      placeholder="e.g. Helped clean classroom / Disrupted class"
                      value={form.incident}
                      onChange={(e) => setForm({ ...form, incident: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="action" className="text-right">Action Taken</Label>
                    <Input
                      id="action"
                      className="col-span-3"
                      placeholder="e.g. Awarded badge / Verbal Warning"
                      value={form.actionTaken}
                      onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Log
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isStaff && (
        <div className="flex items-center gap-4 bg-muted/20 p-4 rounded-lg border">
          <Label className="font-semibold text-sm">Filter by Student:</Label>
          <div className="w-72">
            <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
              <SelectTrigger>
                <SelectValue placeholder="All Students" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">All Students</SelectItem>
                {students.map((s) => (
                  <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {selectedStudentId && selectedStudentId !== "none" && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Merits</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <Award className="h-8 w-8 text-emerald-500" />
              <div className="text-3xl font-bold text-emerald-500">+{summary.totalMerits} pts</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Demerits</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <AlertTriangle className="h-8 w-8 text-rose-500" />
              <div className="text-3xl font-bold text-rose-500">-{summary.totalDemerits} pts</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Net Conduct Score</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <ShieldCheck className="h-8 w-8 text-indigo-500" />
              <div className="text-3xl font-bold text-indigo-500">{summary.netPoints} pts</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Discipline Actions</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <User className="h-8 w-8 text-amber-500" />
              <div className="text-3xl font-bold text-amber-500">{summary.disciplinaryActionsCount} cases</div>
            </CardContent>
          </Card>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Points</TableHead>
              <TableHead>Incident</TableHead>
              <TableHead>Action Taken</TableHead>
              <TableHead>Recorded By</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                  No behavior incidents logged.
                </TableCell>
              </TableRow>
            ) : (
              incidents.map((log) => (
                <TableRow key={log._id}>
                  <TableCell className="font-semibold">{log.student?.name}</TableCell>
                  <TableCell>
                    <Badge className={
                      log.type === "merit" 
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
                        : log.type === "demerit"
                        ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                        : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                    } variant="outline">
                      {log.type === "disciplinary_action" ? "Disciplinary Action" : log.type.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className={log.type === "merit" ? "text-emerald-500 font-semibold" : "text-rose-500 font-semibold"}>
                    {log.type === "merit" ? "+" : "-"}{log.points}
                  </TableCell>
                  <TableCell>{log.incident}</TableCell>
                  <TableCell>{log.actionTaken || <span className="text-muted-foreground italic">None</span>}</TableCell>
                  <TableCell>{log.recordedBy?.name}</TableCell>
                  <TableCell>{new Date(log.date).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
