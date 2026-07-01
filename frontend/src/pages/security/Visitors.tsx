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
import { Loader2, Plus, Users, ShieldAlert, LogOut, CheckCircle } from "lucide-react";
import type { user } from "@/types";

export default function Visitors() {
  const [loading, setLoading] = useState(false);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [hosts, setHosts] = useState<user[]>([]);
  const [stats, setStats] = useState<any>({ totalToday: 0, currentlyCheckedIn: 0 });

  // Dialog & Form
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    purpose: "",
    hostEmployeeId: "",
    idProof: "",
    remarks: "",
  });

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/visitors/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVisitors = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/visitors");
      setVisitors(data);
    } catch (err) {
      toast.error("Failed to load visitor directory logs");
    } finally {
      setLoading(false);
    }
  };

  const fetchHosts = async () => {
    try {
      const { data } = await api.get("/users?role=teacher&limit=100");
      setHosts(data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadData = async () => {
    await Promise.all([fetchStats(), fetchVisitors(), fetchHosts()]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/visitors", form);
      toast.success("Visitor registered and checked in successfully");
      setIsOpen(false);
      setForm({ name: "", phone: "", purpose: "", hostEmployeeId: "", idProof: "", remarks: "" });
      fetchVisitors();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to register visitor");
    } finally {
      setSaving(false);
    }
  };

  const handleCheckout = async (id: string) => {
    try {
      setCheckingOutId(id);
      await api.patch(`/visitors/${id}/checkout`);
      toast.success("Visitor checked out successfully");
      fetchVisitors();
      fetchStats();
    } catch (err) {
      toast.error("Failed to process checkout");
    } finally {
      setCheckingOutId(null);
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Security & Visitor Pass Registry</h1>
          <p className="text-muted-foreground">Manage campus visitors logs, check-ins, security badges, and host mappings.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
              <Plus className="mr-2 h-4 w-4" /> Check In Visitor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Register New Visitor</DialogTitle>
                <DialogDescription>Generate an active entry pass on school premises.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vName" className="text-right">Name</Label>
                  <Input
                    id="vName"
                    className="col-span-3"
                    placeholder="Visitor's Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vPhone" className="text-right">Phone</Label>
                  <Input
                    id="vPhone"
                    className="col-span-3"
                    placeholder="Mobile Number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vPurpose" className="text-right">Purpose</Label>
                  <Input
                    id="vPurpose"
                    className="col-span-3"
                    placeholder="e.g. Fee Payment / Parent Teacher Meeting"
                    value={form.purpose}
                    onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vHost" className="text-right">Host Staff</Label>
                  <Select value={form.hostEmployeeId} onValueChange={(val) => setForm({ ...form, hostEmployeeId: val })}>
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select Staff Member" />
                    </SelectTrigger>
                    <SelectContent>
                      {hosts.map((h) => (
                        <SelectItem key={h._id} value={h._id}>{h.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vId" className="text-right">ID Proof #</Label>
                  <Input
                    id="vId"
                    className="col-span-3"
                    placeholder="License / ID Card No"
                    value={form.idProof}
                    onChange={(e) => setForm({ ...form, idProof: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="vRemarks" className="text-right">Remarks</Label>
                  <Input
                    id="vRemarks"
                    className="col-span-3"
                    value={form.remarks}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Register & Check In
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Visitors (Today)</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <Users className="h-8 w-8 text-[#3ecf8e]" />
            <div className="text-3xl font-bold">{stats.totalToday}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Currently Checked In</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <ShieldAlert className="h-8 w-8 text-amber-500 animate-pulse" />
            <div className="text-3xl font-bold text-amber-500">{stats.currentlyCheckedIn}</div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Visitor Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Host Employee</TableHead>
              <TableHead>Check-In Time</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Check-Out Time</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visitors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                  No visitors registered today.
                </TableCell>
              </TableRow>
            ) : (
              visitors.map((visitor) => (
                <TableRow key={visitor._id}>
                  <TableCell className="font-semibold">{visitor.name}</TableCell>
                  <TableCell>{visitor.phone}</TableCell>
                  <TableCell>{visitor.purpose}</TableCell>
                  <TableCell>{visitor.hostEmployee?.name}</TableCell>
                  <TableCell>{new Date(visitor.checkIn).toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={visitor.status === "checked_in" ? "bg-amber-500/10 text-amber-500 border-amber-500/20" : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"}>
                      {visitor.status === "checked_in" ? "Checked In" : "Checked Out"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {visitor.checkOut ? new Date(visitor.checkOut).toLocaleString() : <span className="text-muted-foreground italic">On campus</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    {visitor.status === "checked_in" ? (
                      <Button
                        size="sm"
                        className="bg-rose-500 text-white hover:bg-rose-600"
                        onClick={() => handleCheckout(visitor._id)}
                        disabled={checkingOutId === visitor._id}
                      >
                        {checkingOutId === visitor._id && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
                        <LogOut className="mr-1 h-3.5 w-3.5 inline-block" /> Check Out
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground flex items-center justify-end gap-1"><CheckCircle className="h-3.5 w-3.5 text-emerald-500" /> Done</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
