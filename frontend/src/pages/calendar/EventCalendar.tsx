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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, Calendar as CalendarIcon, MapPin, ChevronLeft, ChevronRight, BellRing } from "lucide-react";
import type { Event } from "@/types";

const EVENT_TYPES = [
  { value: "academic", label: "Academic", color: "#3b82f6" },
  { value: "sports", label: "Sports", color: "#10b981" },
  { value: "cultural", label: "Cultural", color: "#a855f7" },
  { value: "holiday", label: "Holiday", color: "#f43f5e" },
  { value: "meeting", label: "Meeting", color: "#f97316" },
  { value: "exam", label: "Exam", color: "#eab308" },
  { value: "other", label: "Other", color: "#6b7280" },
];

export default function EventCalendar() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [upcoming, setUpcoming] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);

  // Dialog state
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    type: "academic",
    location: "",
    audience: "all",
    color: "#3b82f6",
    isAllDay: false,
  });

  const [selectedDateEvents, setSelectedDateEvents] = useState<Event[]>([]);
  const [selectedDayStr, setSelectedDayStr] = useState<string>("");

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/events?month=${month}&year=${year}`);
      setEvents(data);
      
      const { data: upcomingData } = await api.get("/events/upcoming");
      setUpcoming(upcomingData);
    } catch (err) {
      toast.error("Failed to load calendar events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [currentDate]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/events", form);
      toast.success("Calendar event created successfully");
      setIsOpen(false);
      setForm({
        title: "",
        description: "",
        startDate: "",
        endDate: "",
        type: "academic",
        location: "",
        audience: "all",
        color: "#3b82f6",
        isAllDay: false,
      });
      fetchEvents();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create event");
    } finally {
      setSaving(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDateEvents([]);
    setSelectedDayStr("");
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDateEvents([]);
    setSelectedDayStr("");
  };

  const getDaysInMonth = (monthIndex: number, yearNum: number) => {
    return new Date(yearNum, monthIndex + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (monthIndex: number, yearNum: number) => {
    return new Date(yearNum, monthIndex, 1).getDay();
  };

  const renderCalendarDays = () => {
    const daysCount = getDaysInMonth(currentDate.getMonth(), currentDate.getFullYear());
    const firstDay = getFirstDayOfMonth(currentDate.getMonth(), currentDate.getFullYear());
    const cells = [];

    // Empty cells for days of previous month
    for (let i = 0; i < firstDay; i++) {
      cells.push(<div key={`empty-${i}`} className="h-20 border border-muted/20 bg-muted/5 opacity-40"></div>);
    }

    // Days cells
    for (let day = 1; day <= daysCount; day++) {
      const thisDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const isToday = thisDay.toDateString() === new Date().toDateString();
      const thisDayStr = thisDay.toISOString().split("T")[0];

      // Find events overlapping this day
      const dayEvents = events.filter((e) => {
        const start = new Date(e.startDate).toISOString().split("T")[0];
        const end = new Date(e.endDate).toISOString().split("T")[0];
        return thisDayStr >= start && thisDayStr <= end;
      });

      const isSelected = selectedDayStr === thisDayStr;

      cells.push(
        <div
          key={day}
          className={`h-20 border border-muted/20 p-1 flex flex-col justify-between cursor-pointer transition-all hover:bg-[#3ecf8e]/5 ${
            isToday ? "bg-[#3ecf8e]/10 border-[#3ecf8e]" : ""
          } ${isSelected ? "ring-2 ring-[#3ecf8e]" : ""}`}
          onClick={() => {
            setSelectedDateEvents(dayEvents);
            setSelectedDayStr(thisDayStr);
          }}
        >
          <span className={`text-xs font-bold ${isToday ? "text-[#3ecf8e]" : "text-muted-foreground"}`}>{day}</span>
          <div className="flex flex-wrap gap-1 mt-1 max-h-12 overflow-hidden">
            {dayEvents.map((e) => (
              <div
                key={e._id}
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: e.color }}
                title={e.title}
              />
            ))}
          </div>
        </div>
      );
    }

    return cells;
  };

  const getEventBadgeColor = (type: string) => {
    const matched = EVENT_TYPES.find((t) => t.value === type);
    return matched ? matched.color : "#6b7280";
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">School Calendar</h1>
          <p className="text-muted-foreground">Keep track of holidays, exams, sports meets, and teacher meetings.</p>
        </div>
        {isAdmin && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Add Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSubmit}>
                <DialogHeader>
                  <DialogTitle>Add Calendar Event</DialogTitle>
                  <DialogDescription>
                    Define details for upcoming assemblies, testing schedules, or holidays.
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
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Select
                      value={form.type}
                      onValueChange={(val) => {
                        const matched = EVENT_TYPES.find((t) => t.value === val);
                        setForm({ ...form, type: val, color: matched ? matched.color : "#3b82f6" });
                      }}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="startDate" className="text-right">Start Date</Label>
                    <Input
                      id="startDate"
                      type="datetime-local"
                      className="col-span-3"
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="endDate" className="text-right">End Date</Label>
                    <Input
                      id="endDate"
                      type="datetime-local"
                      className="col-span-3"
                      value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="location" className="text-right">Location</Label>
                    <Input
                      id="location"
                      className="col-span-3"
                      placeholder="e.g. Auditorium, Ground"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="audience" className="text-right">Audience</Label>
                    <Select
                      value={form.audience}
                      onValueChange={(val) => setForm({ ...form, audience: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Audience" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Stakeholders</SelectItem>
                        <SelectItem value="students">Students Only</SelectItem>
                        <SelectItem value="teachers">Teachers Only</SelectItem>
                        <SelectItem value="parents">Parents Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="isAllDay" className="text-right">All Day</Label>
                    <div className="col-span-3 flex items-center">
                      <Switch
                        id="isAllDay"
                        checked={form.isAllDay}
                        onCheckedChange={(checked) => setForm({ ...form, isAllDay: checked })}
                      />
                    </div>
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
                    Confirm Event
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Legends indicator */}
      <div className="flex flex-wrap gap-4 text-xs font-semibold">
        {EVENT_TYPES.map((t) => (
          <div key={t.value} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }}></div>
            <span>{t.label}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-4">
          {/* Left Column: Monthly Calendar Grid */}
          <div className="md:col-span-3 space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between py-4">
                <CardTitle className="capitalize font-bold text-xl">
                  {currentDate.toLocaleString("default", { month: "long" })} {currentDate.getFullYear()}
                </CardTitle>
                <div className="flex gap-2">
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={handlePrevMonth}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={handleNextMonth}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-7 border-b text-center text-xs font-bold py-2 bg-muted/30">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="text-muted-foreground">{day}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {renderCalendarDays()}
                </div>
              </CardContent>
            </Card>

            {/* Selected Date Detail panel */}
            {selectedDayStr && (
              <Card>
                <CardHeader className="py-4">
                  <CardTitle className="text-lg">Events on {new Date(selectedDayStr).toLocaleDateString()}</CardTitle>
                  <CardDescription>View circular activities happening on this day.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedDateEvents.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-2">No school activities scheduled for this date.</div>
                  ) : (
                    selectedDateEvents.map((evt) => (
                      <div key={evt._id} className="flex gap-4 p-4 border rounded-xl" style={{ borderLeftColor: evt.color, borderLeftWidth: "4px" }}>
                        <div className="space-y-1">
                          <h4 className="font-bold text-base">{evt.title}</h4>
                          <p className="text-xs text-muted-foreground flex gap-3 items-center">
                            <span>From: <strong>{new Date(evt.startDate).toLocaleString()}</strong></span>
                            <span>To: <strong>{new Date(evt.endDate).toLocaleString()}</strong></span>
                          </p>
                          {evt.location && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="h-3 w-3" /> Location: {evt.location}
                            </p>
                          )}
                          {evt.description && (
                            <p className="text-sm mt-2 text-foreground/80 leading-relaxed">{evt.description}</p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Upcoming Events Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BellRing className="h-5 w-5 text-indigo-500" />
                  Upcoming Events
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {upcoming.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-2">No upcoming activities listed.</div>
                ) : (
                  upcoming.map((evt) => (
                    <div key={evt._id} className="border-l-4 pl-3 py-1 space-y-1" style={{ borderLeftColor: evt.color }}>
                      <h4 className="font-semibold text-sm leading-snug">{evt.title}</h4>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {new Date(evt.startDate).toLocaleDateString()} at {new Date(evt.startDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
