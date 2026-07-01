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
import { Loader2, Plus, Calendar, Video, BookOpen, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import type { user } from "@/types";

export default function PTM() {
  const { user: authUser } = useAuth();
  const isTeacher = authUser?.role === "teacher";
  const isParent = authUser?.role === "parent";
  const [loading, setLoading] = useState(false);

  const [slots, setSlots] = useState<any[]>([]);
  const [students, setStudents] = useState<user[]>([]);

  // Dialogs
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [bookingSlotId, setBookingSlotId] = useState<string | null>(null);

  // Form States
  const [savingSlot, setSavingSlot] = useState(false);
  const [slotForm, setSlotForm] = useState({
    title: "",
    date: "",
    timeSlot: "",
    meetingLink: "",
    notes: "",
  });

  const [bookingForm, setBookingForm] = useState({
    studentId: "",
  });

  const fetchSlots = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/ptm");
      setSlots(data);
    } catch (err) {
      toast.error("Failed to load PTM schedules");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const { data } = await api.get("/users?role=student&limit=100");
      setStudents(data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadData = async () => {
    await fetchSlots();
    if (isParent) {
      await fetchStudents();
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSlot(true);
      await api.post("/ptm", slotForm);
      toast.success("PTM availability slot created successfully");
      setIsCreateOpen(false);
      setSlotForm({ title: "", date: "", timeSlot: "", meetingLink: "", notes: "" });
      fetchSlots();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create slot");
    } finally {
      setSavingSlot(false);
    }
  };

  const handleBookClick = (slotId: string) => {
    setBookingSlotId(slotId);
    setIsBookOpen(true);
  };

  const handleBookSlotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingSlotId) return;
    try {
      setSavingSlot(true);
      await api.patch(`/ptm/${bookingSlotId}/book`, bookingForm);
      toast.success("PTM slot reserved successfully");
      setIsBookOpen(false);
      setBookingForm({ studentId: "" });
      setBookingSlotId(null);
      fetchSlots();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Booking failed");
    } finally {
      setSavingSlot(false);
    }
  };

  const handleCancelSlot = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this meeting slot?")) return;
    try {
      await api.patch(`/ptm/${id}/cancel`);
      toast.success("Meeting slot cancelled");
      fetchSlots();
    } catch (err) {
      toast.error("Failed to cancel meeting slot");
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Parent-Teacher Meetings (PTM)</h1>
          <p className="text-muted-foreground">Book and schedule slots to sync student performance reviews.</p>
        </div>

        {isTeacher && (
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Schedule PTM Slot
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSlot}>
                <DialogHeader>
                  <DialogTitle>Schedule PTM Meeting Slot</DialogTitle>
                  <DialogDescription>Define slots and share virtual links for parents to book.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="mTitle" className="text-right">Title</Label>
                    <Input
                      id="mTitle"
                      className="col-span-3"
                      placeholder="e.g. Mid-Term Performance Review"
                      value={slotForm.title}
                      onChange={(e) => setSlotForm({ ...slotForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="mDate" className="text-right">Date</Label>
                    <Input
                      id="mDate"
                      type="date"
                      className="col-span-3"
                      value={slotForm.date}
                      onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="mTime" className="text-right">Time Slot</Label>
                    <Input
                      id="mTime"
                      className="col-span-3"
                      placeholder="e.g. 10:00 AM - 10:15 AM"
                      value={slotForm.timeSlot}
                      onChange={(e) => setSlotForm({ ...slotForm, timeSlot: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="mLink" className="text-right">Meeting Link</Label>
                    <Input
                      id="mLink"
                      className="col-span-3"
                      placeholder="Zoom / Google Meet URL"
                      value={slotForm.meetingLink}
                      onChange={(e) => setSlotForm({ ...slotForm, meetingLink: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="mNotes" className="text-right">Notes</Label>
                    <Input
                      id="mNotes"
                      className="col-span-3"
                      value={slotForm.notes}
                      onChange={(e) => setSlotForm({ ...slotForm, notes: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingSlot}>
                    {savingSlot && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Slot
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
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meeting Agenda</TableHead>
              <TableHead>Teacher</TableHead>
              <TableHead>Parent</TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Date / Time Slot</TableHead>
              <TableHead>Meeting Link</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slots.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                  No parent-teacher slots scheduled.
                </TableCell>
              </TableRow>
            ) : (
              slots.map((slot) => (
                <TableRow key={slot._id}>
                  <TableCell className="font-semibold">{slot.title}</TableCell>
                  <TableCell>{slot.teacher?.name}</TableCell>
                  <TableCell>{slot.parent?.name || <span className="text-muted-foreground italic">-</span>}</TableCell>
                  <TableCell>{slot.student?.name || <span className="text-muted-foreground italic">-</span>}</TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs font-semibold">
                      <span>{new Date(slot.date).toLocaleDateString()}</span>
                      <span className="text-muted-foreground">{slot.timeSlot}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {slot.meetingLink ? (
                      <a href={slot.meetingLink} target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline flex items-center gap-1 text-xs">
                        <Video className="h-3.5 w-3.5" /> Join Meeting
                      </a>
                    ) : (
                      <span className="text-muted-foreground italic text-xs">Physical Room</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      slot.status === "available"
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                        : slot.status === "booked"
                        ? "bg-indigo-500/10 text-indigo-500 border-indigo-500/20"
                        : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                    }>
                      {slot.status.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {isParent && slot.status === "available" && (
                      <Button size="sm" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" onClick={() => handleBookClick(slot._id)}>
                        Book Slot
                      </Button>
                    )}
                    {((isTeacher && slot.status !== "cancelled") || slot.status === "booked") && (
                      <Button size="sm" variant="ghost" className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10" onClick={() => handleCancelSlot(slot._id)}>
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {/* Book Meeting Dialog */}
      <Dialog open={isBookOpen} onOpenChange={setIsBookOpen}>
        <DialogContent className="max-w-sm">
          <form onSubmit={handleBookSlotSubmit}>
            <DialogHeader>
              <DialogTitle>Confirm Meeting Booking</DialogTitle>
              <DialogDescription>Link your child to the teacher performance review slot.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="bStudent" className="text-right">Student</Label>
                <Select value={bookingForm.studentId} onValueChange={(val) => setBookingForm({ ...bookingForm, studentId: val })}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select Student" />
                  </SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s._id} value={s._id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingSlot}>
                {savingSlot && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Reserve Slot
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
