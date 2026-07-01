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
import { Loader2, Plus, Search, FileText, Video, Link as LinkIcon, FileArchive, Trash, Edit, ExternalLink } from "lucide-react";
import type { Material, Class, subject } from "@/types";

const MATERIAL_TYPES = [
  { value: "notes", label: "Notes" },
  { value: "presentation", label: "Presentation" },
  { value: "video", label: "Video" },
  { value: "document", label: "Document" },
  { value: "link", label: "Link" },
  { value: "other", label: "Other" },
];

export default function Materials() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Filter state
  const [subjects, setSubjects] = useState<subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Dialog state
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    subject: "",
    class: "",
    type: "document",
    fileUrl: "",
  });

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const subjectParam = selectedSubject === "all" ? "" : `?subject=${selectedSubject}`;
      const { data } = await api.get(`/materials${subjectParam}`);
      setMaterials(data);
    } catch (err) {
      toast.error("Failed to load study materials");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [selectedSubject]);

  // Fetch contextual class/subject list for dialog form & filter
  useEffect(() => {
    const fetchContext = async () => {
      try {
        const { data: subjectData } = await api.get("/subjects?limit=100");
        setSubjects(subjectData.subjects || []);

        if (isTeacher) {
          const { data: classData } = await api.get("/classes?limit=100");
          setClasses(classData.classes || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchContext();
  }, [isTeacher]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/materials", form);
      toast.success("Study material uploaded successfully");
      setIsOpen(false);
      setForm({ title: "", description: "", subject: "", class: "", type: "document", fileUrl: "" });
      fetchMaterials();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to upload study material");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this study material?")) return;
    try {
      await api.delete(`/materials/${id}`);
      toast.success("Study material deleted successfully");
      fetchMaterials();
    } catch (err) {
      toast.error("Failed to delete study material");
    }
  };

  const getMaterialIcon = (type: string) => {
    switch (type) {
      case "notes":
        return <FileText className="h-8 w-8 text-blue-500" />;
      case "video":
        return <Video className="h-8 w-8 text-rose-500" />;
      case "link":
        return <LinkIcon className="h-8 w-8 text-emerald-500" />;
      case "presentation":
        return <FileText className="h-8 w-8 text-amber-500" />;
      default:
        return <FileArchive className="h-8 w-8 text-indigo-500" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Materials</h1>
          <p className="text-muted-foreground">Access reference documents, lecture slides, and notes.</p>
        </div>
        {isTeacher && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Share Material
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSubmit}>
                <DialogHeader>
                  <DialogTitle>Share Study Material</DialogTitle>
                  <DialogDescription>
                    Provide file links, slides, or guidelines for student self-study.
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
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Select
                      value={form.type}
                      onValueChange={(val) => setForm({ ...form, type: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                      <SelectContent>
                        {MATERIAL_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="fileUrl" className="text-right">File URL</Label>
                    <Input
                      id="fileUrl"
                      type="url"
                      placeholder="https://drive.google.com/..."
                      className="col-span-3"
                      value={form.fileUrl}
                      onChange={(e) => setForm({ ...form, fileUrl: e.target.value })}
                      required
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
                    Share Material
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filter panel */}
      <div className="flex gap-4">
        <Select value={selectedSubject} onValueChange={setSelectedSubject}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Filter by Subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Subjects</SelectItem>
            {subjects.map((sub) => (
              <SelectItem key={sub._id} value={sub._id}>{sub.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : materials.length === 0 ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">No Materials Shared</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Reference materials, lecture slides, study plans, or handouts will appear here.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {materials.map((mat) => (
            <Card key={mat._id} className="hover:shadow-lg transition-all border hover:border-[#3ecf8e]/40 flex flex-col">
              <CardHeader className="pb-2 flex flex-row gap-4 items-start space-y-0">
                <div className="p-2 bg-muted rounded-lg shrink-0">
                  {getMaterialIcon(mat.type)}
                </div>
                <div className="overflow-hidden">
                  <Badge variant="outline" className="border-emerald-400/30 text-emerald-500 mb-1">
                    {mat.subject.name}
                  </Badge>
                  <CardTitle className="text-md font-bold leading-tight truncate" title={mat.title}>
                    {mat.title}
                  </CardTitle>
                  <CardDescription className="text-xs">Class: {mat.class.name}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="py-2 flex-grow text-xs text-muted-foreground">
                {mat.description && (
                  <p className="line-clamp-3 leading-relaxed">{mat.description}</p>
                )}
                <div className="flex flex-col gap-1 mt-4 text-[10px] border-t pt-2">
                  <span>Uploaded by: <strong>{mat.teacher.name}</strong></span>
                  <span>Date: <strong>{new Date(mat.createdAt).toLocaleDateString()}</strong></span>
                </div>
              </CardContent>
              <CardFooter className="pt-2 border-t mt-auto flex justify-between gap-2">
                {isTeacher && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-500 hover:text-rose-600"
                    onClick={() => handleDelete(mat._id)}
                  >
                    <Trash className="h-4 w-4 mr-1" /> Delete
                  </Button>
                )}
                <Button
                  size="sm"
                  className="bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 ml-auto"
                  asChild
                >
                  <a href={mat.fileUrl} target="_blank" rel="noopener noreferrer">
                    Open <ExternalLink className="ml-1 h-3.5 w-3.5" />
                  </a>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
