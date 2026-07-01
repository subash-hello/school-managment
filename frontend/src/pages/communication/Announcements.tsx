import { useEffect, useState } from "react";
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
import { Loader2, Plus, Megaphone, Pin, Users, Trash, Bell, AlertTriangle } from "lucide-react";
import type { Announcement, Class } from "@/types";

export default function Announcements() {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "teacher";
  const isAdmin = user?.role === "admin";

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState<Class[]>([]);

  // Dialog state
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    audience: "all",
    priority: "normal",
    isPinned: false,
    class: "",
    expiresAt: "",
  });

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/announcements");
      setAnnouncements(data);
    } catch (err) {
      toast.error("Failed to load announcements board");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  // Fetch classes for targeting class-specific notices
  useEffect(() => {
    if (isStaff && isOpen) {
      const fetchClasses = async () => {
        try {
          const { data } = await api.get("/classes?limit=100");
          setClasses(data.classes || []);
        } catch (err) {
          console.error(err);
        }
      };
      fetchClasses();
    }
  }, [isStaff, isOpen]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/announcements", {
        ...form,
        class: form.class || undefined,
        expiresAt: form.expiresAt || undefined,
      });
      toast.success("Notice published successfully");
      setIsOpen(false);
      setForm({
        title: "",
        content: "",
        audience: "all",
        priority: "normal",
        isPinned: false,
        class: "",
        expiresAt: "",
      });
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to publish notice");
    } finally {
      setSaving(false);
    }
  };

  const handlePinToggle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.patch(`/announcements/${id}/pin`);
      fetchAnnouncements();
    } catch (err) {
      toast.error("Failed to update pin status");
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this notice?")) return;
    try {
      await api.delete(`/announcements/${id}`);
      toast.success("Notice deleted successfully");
      fetchAnnouncements();
    } catch (err) {
      toast.error("Failed to delete notice");
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      case "high":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "low":
        return "bg-slate-500/10 text-slate-500 border-slate-500/20";
      default:
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
    }
  };

  const getAudienceEmoji = (aud: string) => {
    switch (aud) {
      case "students":
        return "👨‍🎓";
      case "teachers":
        return "👨‍🏫";
      case "parents":
        return "👨‍👩‍👦";
      default:
        return "🌐";
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notice Board</h1>
          <p className="text-muted-foreground">Keep updated with the latest circulars and announcements.</p>
        </div>
        {isStaff && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Add Notice
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSubmit}>
                <DialogHeader>
                  <DialogTitle>Publish Notice</DialogTitle>
                  <DialogDescription>
                    Create a school-wide or targeted bulletin announcement.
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
                    <Label htmlFor="audience" className="text-right">Audience</Label>
                    <Select
                      value={form.audience}
                      onValueChange={(val) => setForm({ ...form, audience: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Audience" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Everyone</SelectItem>
                        <SelectItem value="students">Students Only</SelectItem>
                        <SelectItem value="teachers">Teachers Only</SelectItem>
                        <SelectItem value="parents">Parents Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="class" className="text-right">Target Class</Label>
                    <Select
                      value={form.class}
                      onValueChange={(val) => setForm({ ...form, class: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Optional: Target Class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All Classes</SelectItem>
                        {classes.map((cls) => (
                          <SelectItem key={cls._id} value={cls._id}>{cls.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="priority" className="text-right">Priority</Label>
                    <Select
                      value={form.priority}
                      onValueChange={(val) => setForm({ ...form, priority: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="expiresAt" className="text-right">Expiry Date</Label>
                    <Input
                      id="expiresAt"
                      type="date"
                      className="col-span-3"
                      value={form.expiresAt}
                      onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="isPinned" className="text-right">Pin Notice</Label>
                    <div className="col-span-3 flex items-center">
                      <Switch
                        id="isPinned"
                        checked={form.isPinned}
                        onCheckedChange={(checked) => setForm({ ...form, isPinned: checked })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="content" className="text-right">Content</Label>
                    <Textarea
                      id="content"
                      className="col-span-3"
                      rows={4}
                      value={form.content}
                      onChange={(e) => setForm({ ...form, content: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Publish Bulletin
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
      ) : announcements.length === 0 ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <Megaphone className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">No Circulars Published</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            General notices, event schedules, or academic policies will be pinned to this bulletin dashboard.
          </p>
        </Card>
      ) : (
        <div className="space-y-6 max-w-3xl mx-auto">
          {announcements.map((ann) => {
            const isUrgent = ann.priority === "urgent";
            const borderClasses = ann.isPinned
              ? "border-amber-400 dark:border-amber-500 bg-amber-500/5 hover:bg-amber-500/10 shadow-md"
              : isUrgent
              ? "border-rose-400 dark:border-rose-500/30 hover:border-rose-400/50"
              : "hover:border-[#3ecf8e]/30";

            return (
              <Card key={ann._id} className={`transition-all border-2 ${borderClasses}`}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex items-center gap-2">
                      {ann.isPinned && <Pin className="h-4 w-4 text-amber-500 fill-amber-500" />}
                      <Badge variant="outline" className={getPriorityColor(ann.priority)}>
                        {ann.priority}
                      </Badge>
                      <Badge variant="outline" className="capitalize">
                        {getAudienceEmoji(ann.audience)} {ann.audience}
                      </Badge>
                      {ann.class && (
                        <Badge variant="secondary" className="text-xs">Class: {ann.class.name}</Badge>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => handlePinToggle(ann._id, e)}>
                          <Pin className={`h-3.5 w-3.5 ${ann.isPinned ? "text-amber-500" : "text-muted-foreground"}`} />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500 hover:text-rose-600" onClick={(e) => handleDelete(ann._id, e)}>
                          <Trash className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xl font-bold mt-2">{ann.title}</CardTitle>
                  <CardDescription className="text-xs flex items-center gap-2 mt-1">
                    <span>By: <strong>{ann.author.name}</strong></span>
                    <span>•</span>
                    <span>{new Date(ann.createdAt).toLocaleString()}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
                  {ann.content}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
