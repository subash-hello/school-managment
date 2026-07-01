import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Wallet, DollarSign, CalendarCheck, CheckCircle } from "lucide-react";
import type { Salary, user } from "@/types";

export default function SalaryPage() {
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);

  // Filter state
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  // Dialog forms state
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState<user[]>([]);
  const [form, setForm] = useState({
    employeeId: "",
    basicSalary: "",
    allowances: "0",
    deductions: "0",
    bonus: "0",
    paymentMethod: "bank_transfer",
    remarks: "",
  });

  const [payingId, setPayingId] = useState<string | null>(null);

  // History state
  const [isHistOpen, setIsHistOpen] = useState(false);
  const [histEmployee, setHistEmployee] = useState<user | null>(null);
  const [history, setHistory] = useState<Salary[]>([]);
  const [loadingHist, setLoadingHist] = useState(false);

  const fetchStats = async () => {
    try {
      const { data } = await api.get(`/salaries/stats?month=${month}&year=${year}`);
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSalaries = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/salaries?month=${month}&year=${year}`);
      setSalaries(data);
    } catch (err) {
      toast.error("Failed to load payroll list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalaries();
    fetchStats();
  }, [month, year]);

  // Fetch staff/teachers list for creating payroll
  useEffect(() => {
    if (isOpen) {
      const fetchEmployees = async () => {
        try {
          const { data } = await api.get("/users?role=teacher&limit=100"); // populate teachers, since they receive salary
          setEmployees(data.users || []);
        } catch (err) {
          toast.error("Failed to load employee list");
        }
      };
      fetchEmployees();
    }
  }, [isOpen]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/salaries", {
        ...form,
        basicSalary: Number(form.basicSalary),
        allowances: Number(form.allowances),
        deductions: Number(form.deductions),
        bonus: Number(form.bonus),
        month,
        year,
      });
      toast.success("Salary payroll processed successfully");
      setIsOpen(false);
      setForm({
        employeeId: "",
        basicSalary: "",
        allowances: "0",
        deductions: "0",
        bonus: "0",
        paymentMethod: "bank_transfer",
        remarks: "",
      });
      fetchSalaries();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to process salary record");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (id: string) => {
    try {
      setPayingId(id);
      await api.patch(`/salaries/${id}/pay`);
      toast.success("Salary payout completed successfully");
      fetchSalaries();
      fetchStats();
    } catch (err) {
      toast.error("Failed to process payout payment");
    } finally {
      setPayingId(null);
    }
  };

  const handleViewHistory = async (emp: user) => {
    try {
      setHistEmployee(emp);
      setIsHistOpen(true);
      setLoadingHist(true);
      const { data } = await api.get(`/salaries/employee/${emp._id}`);
      setHistory(data);
    } catch (err) {
      toast.error("Failed to load employee payroll history");
    } finally {
      setLoadingHist(false);
    }
  };

  // Helper calculation for preview
  const getNetSalary = () => {
    const basic = Number(form.basicSalary) || 0;
    const allow = Number(form.allowances) || 0;
    const bonus = Number(form.bonus) || 0;
    const deduct = Number(form.deductions) || 0;
    return basic + allow + bonus - deduct;
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff Payroll</h1>
          <p className="text-muted-foreground">Process, record, and verify salary payouts for teachers and staff.</p>
        </div>
        <div className="flex gap-2">
          <Select value={month.toString()} onValueChange={(val) => setMonth(Number(val))}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => (
                <SelectItem key={i + 1} value={(i + 1).toString()}>
                  {new Date(0, i).toLocaleString("en-US", { month: "long" })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={year.toString()} onValueChange={(val) => setYear(Number(val))}>
            <SelectTrigger className="w-24">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {[2024, 2025, 2026, 2027].map((y) => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Process Salary
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleCreateSubmit}>
                <DialogHeader>
                  <DialogTitle>Process Monthly Payroll</DialogTitle>
                  <DialogDescription>
                    Add basic pay structure, allowances, and deductions for this employee.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="employee" className="text-right">Employee</Label>
                    <Select
                      value={form.employeeId}
                      onValueChange={(val) => setForm({ ...form, employeeId: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Employee" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map((emp) => (
                          <SelectItem key={emp._id} value={emp._id}>{emp.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="basicSalary" className="text-right">Basic Pay</Label>
                    <Input
                      id="basicSalary"
                      type="number"
                      className="col-span-3"
                      value={form.basicSalary}
                      onChange={(e) => setForm({ ...form, basicSalary: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="allowances" className="text-right">Allowances</Label>
                    <Input
                      id="allowances"
                      type="number"
                      className="col-span-3"
                      value={form.allowances}
                      onChange={(e) => setForm({ ...form, allowances: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="bonus" className="text-right">Bonus</Label>
                    <Input
                      id="bonus"
                      type="number"
                      className="col-span-3"
                      value={form.bonus}
                      onChange={(e) => setForm({ ...form, bonus: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="deductions" className="text-right">Deductions</Label>
                    <Input
                      id="deductions"
                      type="number"
                      className="col-span-3"
                      value={form.deductions}
                      onChange={(e) => setForm({ ...form, deductions: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="method" className="text-right">Method</Label>
                    <Select
                      value={form.paymentMethod}
                      onValueChange={(val) => setForm({ ...form, paymentMethod: val })}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select Method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4 col-span-4 border-t pt-2 mt-2">
                    <span className="text-right text-sm font-semibold text-muted-foreground col-span-2">Estimated Net:</span>
                    <span className="text-left text-lg font-black text-emerald-500 col-span-2">${getNetSalary()}</span>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Process Payroll
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Payroll Expenses</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <Wallet className="h-8 w-8 text-[#3ecf8e]" />
              <div className="text-3xl font-black">${stats.totalPayroll}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-emerald-500">Paid Outflows</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <CheckCircle className="h-8 w-8 text-emerald-500" />
              <div className="text-3xl font-black text-emerald-500">${stats.paidTotal}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-rose-500">Outstanding (Pending)</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-rose-500" />
              <div className="text-3xl font-black text-rose-500">${stats.pendingTotal}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Payroll Ledger</CardTitle>
            <CardDescription>
              Salary statements and payment statuses of employees for the selected month.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Basic Pay</TableHead>
                  <TableHead>Allowances</TableHead>
                  <TableHead>Deductions</TableHead>
                  <TableHead>Net Salary</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-6 text-muted-foreground">
                      No payroll lists recorded for this period.
                    </TableCell>
                  </TableRow>
                ) : (
                  salaries.map((s) => (
                    <TableRow key={s._id}>
                      <TableCell className="font-semibold">{s.employee.name}</TableCell>
                      <TableCell>${s.basicSalary}</TableCell>
                      <TableCell className="text-emerald-500">+${s.allowances + s.bonus}</TableCell>
                      <TableCell className="text-rose-500">-${s.deductions}</TableCell>
                      <TableCell className="font-bold">${s.netSalary}</TableCell>
                      <TableCell className="capitalize">{s.paymentMethod.replace("_", " ")}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={s.status === "paid" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"}>
                          {s.status === "paid" ? "Paid" : "Pending"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right flex gap-2 justify-end">
                        <Button size="sm" variant="outline" onClick={() => handleViewHistory(s.employee)}>
                          History
                        </Button>
                        {s.status !== "paid" && (
                          <Button
                            size="sm"
                            className="bg-emerald-500 hover:bg-emerald-600 text-white"
                            onClick={() => handleMarkPaid(s._id)}
                            disabled={payingId === s._id}
                          >
                            {payingId === s._id && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                            Mark Paid
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* History Dialog */}
      {histEmployee && (
        <Dialog open={isHistOpen} onOpenChange={setIsHistOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Salary History - {histEmployee.name}</DialogTitle>
              <DialogDescription>List of all processed monthly salary payouts.</DialogDescription>
            </DialogHeader>
            {loadingHist ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-6 w-6 animate-spin text-[#3ecf8e]" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Net Salary</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payout Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-4">
                        No previous salary statements found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    history.map((h) => (
                      <TableRow key={h._id}>
                        <TableCell className="font-semibold">{h.month}/{h.year}</TableCell>
                        <TableCell className="font-bold">${h.netSalary}</TableCell>
                        <TableCell className="capitalize">{h.paymentMethod.replace("_", " ")}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={h.status === "paid" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"}>
                            {h.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {h.paymentDate ? new Date(h.paymentDate).toLocaleDateString() : "-"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
