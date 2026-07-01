import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Award, Printer, ShieldCheck, Download } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import type { user } from "@/types";

export default function Certificates() {
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === "admin";
  const [loading, setLoading] = useState(false);
  
  const [certificates, setCertificates] = useState<any[]>([]);
  const [students, setStudents] = useState<user[]>([]);

  // Dialog & Form
  const [isOpen, setIsOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedCert, setSelectedCert] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentId: "",
    type: "Transfer",
    reason: "",
  });

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/certificates");
      setCertificates(data);
    } catch (err) {
      toast.error("Failed to load certificates directory");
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
    await Promise.all([fetchCertificates(), fetchStudents()]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/certificates", form);
      toast.success("Certificate generated and issued successfully");
      setIsOpen(false);
      setForm({ studentId: "", type: "Transfer", reason: "" });
      fetchCertificates();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to generate certificate");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Academic Certificate Center</h1>
          <p className="text-muted-foreground">Issue, log, and print official character, transfer, and achievement awards.</p>
        </div>
        {isAdmin && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Issue Certificate
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>Issue Student Certificate</DialogTitle>
                  <DialogDescription>Select template type and reason for issuing.</DialogDescription>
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
                    <Label htmlFor="certType" className="text-right">Type</Label>
                    <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Transfer">Transfer Certificate (TC)</SelectItem>
                        <SelectItem value="Character">Character Certificate</SelectItem>
                        <SelectItem value="Achievement">Achievement Certificate</SelectItem>
                        <SelectItem value="Attendance">Attendance Certificate</SelectItem>
                        <SelectItem value="Bonafide">Bonafide Certificate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="reason" className="text-right">Reason</Label>
                    <Input
                      id="reason"
                      className="col-span-3"
                      placeholder="e.g. Completed High School / Transfer"
                      value={form.reason}
                      onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate & Issue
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
              <TableHead>Certificate #</TableHead>
              <TableHead>Student Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Issued By</TableHead>
              <TableHead>Issue Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {certificates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                  No academic certificates issued in the registry database.
                </TableCell>
              </TableRow>
            ) : (
              certificates.map((cert) => (
                <TableRow key={cert._id}>
                  <TableCell className="font-bold text-indigo-500">{cert.certificateNumber}</TableCell>
                  <TableCell className="font-semibold">{cert.student?.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{cert.type}</Badge>
                  </TableCell>
                  <TableCell>{cert.reason || <span className="text-muted-foreground italic">-</span>}</TableCell>
                  <TableCell>{cert.issuedBy?.name}</TableCell>
                  <TableCell>{new Date(cert.issueDate).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      className="bg-indigo-500 hover:bg-indigo-600 text-white"
                      onClick={() => { setSelectedCert(cert); setIsViewOpen(true); }}
                    >
                      <Award className="mr-1.5 h-3.5 w-3.5 inline-block" /> View & Print
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {/* Printable Certificate PopUp Modal */}
      {selectedCert && (
        <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
          <DialogContent className="max-w-3xl border-0 p-0 bg-transparent shadow-none select-none">
            {/* Elegant Certificate frame */}
            <div id="printable-certificate" className="bg-[#FAF9F6] border-[16px] border-double border-amber-800 p-12 text-center relative font-serif text-black rounded-lg shadow-2xl">
              <div className="absolute top-4 left-4 right-4 bottom-4 border border-amber-900/30 pointer-events-none" />
              
              <div className="space-y-6">
                {/* School Header */}
                <div className="space-y-1">
                  <h2 className="text-4xl font-extrabold tracking-wider text-amber-900 font-serif">SPRINGFIELD HIGH SCHOOL</h2>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground font-sans">Official Academic Board Certifications</p>
                </div>

                <div className="w-24 h-0.5 bg-amber-800/50 mx-auto" />

                {/* Certificate Title */}
                <div>
                  <h3 className="text-2xl italic text-amber-900">Certificate of {selectedCert.type}</h3>
                  <p className="text-[10px] text-muted-foreground mt-1 uppercase font-sans">Certificate No: {selectedCert.certificateNumber}</p>
                </div>

                {/* Main Body */}
                <div className="max-w-xl mx-auto my-6 py-4 px-2 leading-relaxed text-lg border-y border-amber-900/10">
                  {selectedCert.content}
                </div>

                {/* Footer seal & sign block */}
                <div className="grid grid-cols-3 items-end pt-8 font-sans text-xs mt-6">
                  <div className="text-center space-y-1">
                    <p className="font-semibold">{new Date(selectedCert.issueDate).toLocaleDateString()}</p>
                    <div className="w-24 h-[1px] bg-slate-400 mx-auto" />
                    <p className="text-[10px] text-slate-500 uppercase">Issue Date</p>
                  </div>

                  {/* Stamp Seal placeholder */}
                  <div className="flex justify-center">
                    <div className="w-16 h-16 rounded-full border-4 border-dashed border-amber-800/40 flex items-center justify-center text-amber-800/40 text-[10px] uppercase font-bold transform -rotate-12">
                      Official Seal
                    </div>
                  </div>

                  <div className="text-center space-y-1">
                    <p className="italic font-bold text-amber-900/70 font-serif">Dr. Harrison Wells</p>
                    <div className="w-24 h-[1px] bg-slate-400 mx-auto" />
                    <p className="text-[10px] text-slate-500 uppercase">Principal Signature</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 bg-slate-900 p-4 rounded-b-lg border-t border-slate-800">
              <Button variant="outline" className="text-white border-slate-700 hover:bg-slate-800 hover:text-white" onClick={() => setIsViewOpen(false)}>
                Close
              </Button>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" onClick={handlePrint}>
                <Printer className="mr-1.5 h-4 w-4" /> Print / PDF Export
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
