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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, DollarSign, Plus, Search, Calendar, Landmark, CheckCircle, FileText } from "lucide-react";
import type { Fee, FeePayment, Class, user } from "@/types";

export default function Fees() {
  const { year } = useAuth();

  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  
  // Tabs content state
  const [fees, setFees] = useState<Fee[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);

  // Fee Structure dialog form
  const [isFeeOpen, setIsFeeOpen] = useState(false);
  const [savingFee, setSavingFee] = useState(false);
  const [feeForm, setFeeForm] = useState({
    name: "",
    amount: "",
    class: "",
    dueDate: "",
    description: "",
  });

  // Record Payment dialog form
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [savingPay, setSavingPay] = useState(false);
  const [students, setStudents] = useState<user[]>([]);
  const [payForm, setPayForm] = useState({
    studentId: "",
    feeId: "",
    amountPaid: "",
    paymentMethod: "bank_transfer",
    remarks: "",
  });

  // Student Fee Lookup State
  const [allStudentsList, setAllStudentsList] = useState<user[]>([]);
  const [searchStudentId, setSearchStudentId] = useState("");
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [searching, setSearching] = useState(false);

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/fees/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFeeStructures = async () => {
    try {
      const { data } = await api.get("/fees");
      setFees(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPayments = async () => {
    try {
      const { data } = await api.get("/fees/payments");
      setPayments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchFeeStructures(),
        fetchPayments(),
        (async () => {
          const { data } = await api.get("/classes?limit=100");
          setClasses(data.classes || []);
        })(),
        (async () => {
          const { data } = await api.get("/users?role=student&limit=100");
          setStudents(data.users || []);
          setAllStudentsList(data.users || []);
        })(),
      ]);
    } catch (err) {
      toast.error("Failed to load fee configuration");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!year) {
      toast.error("Set academic year configuration first");
      return;
    }
    try {
      setSavingFee(true);
      await api.post("/fees", {
        ...feeForm,
        amount: Number(feeForm.amount),
        academicYear: year._id,
      });
      toast.success("Fee structure defined successfully");
      setIsFeeOpen(false);
      setFeeForm({ name: "", amount: "", class: "", dueDate: "", description: "" });
      fetchFeeStructures();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to create fee structure");
    } finally {
      setSavingFee(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingPay(true);
      await api.post("/fees/payment", {
        ...payForm,
        amountPaid: Number(payForm.amountPaid),
      });
      toast.success("Payment recorded successfully");
      setIsPayOpen(false);
      setPayForm({ studentId: "", feeId: "", amountPaid: "", paymentMethod: "bank_transfer", remarks: "" });
      fetchPayments();
      fetchStats();
      if (searchStudentId) handleLookup(searchStudentId);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSavingPay(false);
    }
  };

  const handleLookup = async (sId: string) => {
    if (!sId) return;
    try {
      setSearching(true);
      const { data } = await api.get(`/fees/status/${sId}`);
      setLookupResult(data);
    } catch (err) {
      toast.error("Failed to fetch student outstanding statement");
    } finally {
      setSearching(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Paid</Badge>;
      case "partial":
        return <Badge className="bg-amber-500 hover:bg-amber-600 text-black dark:text-white">Partial</Badge>;
      case "pending":
        return <Badge variant="destructive">Pending</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Finance Portal</h1>
        <p className="text-muted-foreground">Manage class fee structures, student invoices, and ledger receipts.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <>
          {stats && (
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Receivables</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <DollarSign className="h-8 w-8 text-[#3ecf8e]" />
                  <div className="text-3xl font-bold">${stats.totalExpected}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Collected Dues</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <CheckCircle className="h-8 w-8 text-emerald-500" />
                  <div className="text-3xl font-bold text-emerald-500">${stats.totalCollected}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Outstanding Balance</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                  <Landmark className="h-8 w-8 text-rose-500" />
                  <div className="text-3xl font-bold text-rose-500">${stats.totalPending}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Collection Percentage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-[#3ecf8e]">{stats.collectionPercentage}%</div>
                  <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full mt-2 overflow-hidden">
                    <div
                      className="bg-[#3ecf8e] h-full"
                      style={{ width: `${stats.collectionPercentage}%` }}
                    ></div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Tabs defaultValue="payments" className="space-y-4">
            <TabsList>
              <TabsTrigger value="payments">Payments Ledger</TabsTrigger>
              <TabsTrigger value="structures">Fee Structures</TabsTrigger>
              <TabsTrigger value="statement">Student Statement Lookup</TabsTrigger>
            </TabsList>

            {/* Payments Ledger Tab */}
            <TabsContent value="payments" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Ledger Transactions</h3>
                <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                      <Plus className="mr-2 h-4 w-4" /> Record Payment
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <form onSubmit={handleRecordPayment}>
                      <DialogHeader>
                        <DialogTitle>Record Fee Payment</DialogTitle>
                        <DialogDescription>
                          Process payment details for students matching their class fee requirements.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="student" className="text-right">Student</Label>
                          <Select
                            value={payForm.studentId}
                            onValueChange={(val) => {
                              setPayForm({ ...payForm, studentId: val });
                              // Pre-fill fees list by checking class
                              const matched = students.find((s) => s._id === val);
                              if (matched && matched.studentClass) {
                                // Filter fees for that class
                                const classFees = fees.filter((f) => f.class._id === matched.studentClass?._id);
                                if (classFees.length > 0) {
                                  setPayForm((prev) => ({ ...prev, feeId: classFees[0]._id }));
                                }
                              }
                            }}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Student" />
                            </SelectTrigger>
                            <SelectContent>
                              {students.map((stud) => (
                                <SelectItem key={stud._id} value={stud._id}>{stud.name} ({stud.email})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="fee" className="text-right">Fee Head</Label>
                          <Select
                            value={payForm.feeId}
                            onValueChange={(val) => {
                              const match = fees.find((f) => f._id === val);
                              setPayForm((prev) => ({
                                ...prev,
                                feeId: val,
                                amountPaid: match ? match.amount.toString() : "",
                              }));
                            }}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Fee Head" />
                            </SelectTrigger>
                            <SelectContent>
                              {fees
                                .filter((f) => {
                                  const stud = students.find((s) => s._id === payForm.studentId);
                                  return !stud || !stud.studentClass || f.class._id === stud.studentClass._id;
                                })
                                .map((f) => (
                                  <SelectItem key={f._id} value={f._id}>
                                    {f.name} - ${f.amount} ({f.class.name})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="amountPaid" className="text-right">Amount Paid</Label>
                          <Input
                            id="amountPaid"
                            type="number"
                            className="col-span-3"
                            value={payForm.amountPaid}
                            onChange={(e) => setPayForm({ ...payForm, amountPaid: e.target.value })}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="method" className="text-right">Method</Label>
                          <Select
                            value={payForm.paymentMethod}
                            onValueChange={(val) => setPayForm({ ...payForm, paymentMethod: val })}
                          >
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select Method" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                              <SelectItem value="online">Online Payment</SelectItem>
                              <SelectItem value="cheque">Cheque</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="remarks" className="text-right">Remarks</Label>
                          <Input
                            id="remarks"
                            className="col-span-3"
                            value={payForm.remarks}
                            onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingPay}>
                          {savingPay && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Confirm Ledger Payment
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Fee Type</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Collector</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                        No payments recorded in database.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => (
                      <TableRow key={p._id}>
                        <TableCell className="font-mono text-xs font-bold text-indigo-500">{p.receiptNumber}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{p.student.name}</span>
                            <span className="text-xs text-muted-foreground">{p.student.email}</span>
                          </div>
                        </TableCell>
                        <TableCell>{p.fee?.name || "Deleted structure"}</TableCell>
                        <TableCell className="font-bold text-emerald-500">${p.amountPaid}</TableCell>
                        <TableCell>{new Date(p.paymentDate).toLocaleDateString()}</TableCell>
                        <TableCell className="capitalize">{p.paymentMethod.replace("_", " ")}</TableCell>
                        <TableCell>{p.receivedBy.name}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>

            {/* Fee Structures Tab */}
            <TabsContent value="structures" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold">Class Fee Structures</h3>
                <Dialog open={isFeeOpen} onOpenChange={setIsFeeOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                      <Plus className="mr-2 h-4 w-4" /> Define Fee Head
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <form onSubmit={handleCreateFee}>
                      <DialogHeader>
                        <DialogTitle>Define Class Fee Head</DialogTitle>
                        <DialogDescription>
                          Set up standard pricing structures/fees for specific classrooms.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="name" className="text-right">Name</Label>
                          <Input
                            id="name"
                            className="col-span-3"
                            placeholder="e.g. Tuition Fee Term 1"
                            value={feeForm.name}
                            onChange={(e) => setFeeForm((prev) => ({ ...prev, name: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="amount" className="text-right">Amount</Label>
                          <Input
                            id="amount"
                            type="number"
                            className="col-span-3"
                            value={feeForm.amount}
                            onChange={(e) => setFeeForm((prev) => ({ ...prev, amount: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="class" className="text-right">Class</Label>
                          <Select
                            value={feeForm.class}
                            onValueChange={(val) => setFeeForm((prev) => ({ ...prev, class: val }))}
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
                            type="date"
                            className="col-span-3"
                            value={feeForm.dueDate}
                            onChange={(e) => setFeeForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="description" className="text-right">Description</Label>
                          <Input
                            id="description"
                            className="col-span-3"
                            value={feeForm.description}
                            onChange={(e) => setFeeForm((prev) => ({ ...prev, description: e.target.value }))}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingFee}>
                          {savingFee && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Confirm Fee Head
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fee Type</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                        No fee structures defined.
                      </TableCell>
                    </TableRow>
                  ) : (
                    fees.map((f) => (
                      <TableRow key={f._id}>
                        <TableCell className="font-semibold">{f.name}</TableCell>
                        <TableCell>{f.class.name}</TableCell>
                        <TableCell className="font-bold">${f.amount}</TableCell>
                        <TableCell>{f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "No Due Date"}</TableCell>
                        <TableCell className="text-muted-foreground">{f.description || "-"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>

            {/* Student Statement Lookup Tab */}
            <TabsContent value="statement" className="space-y-4">
              <div className="flex gap-4 items-end max-w-md">
                <div className="space-y-2 flex-1">
                  <Label>Student Search</Label>
                  <Select value={searchStudentId} onValueChange={(val) => { setSearchStudentId(val); handleLookup(val); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select student for details" />
                    </SelectTrigger>
                    <SelectContent>
                      {allStudentsList.map((stud) => (
                        <SelectItem key={stud._id} value={stud._id}>{stud.name} ({stud.email})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {searching ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
                </div>
              ) : lookupResult ? (
                <div className="space-y-6 pt-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card className="bg-muted/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoiced</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">${lookupResult.summary.totalFees}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-emerald-500/5 border-emerald-500/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-emerald-500">Total Settled</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-emerald-500">${lookupResult.summary.totalPaid}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-rose-500/5 border-rose-500/20">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-rose-500">Balance Pending</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-rose-500">${lookupResult.summary.totalBalance}</div>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Invoiced Fee Heads</CardTitle>
                      <CardDescription>Statement showing outstanding and paid fee categories.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Fee Type</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Settled</TableHead>
                            <TableHead>Balance</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lookupResult.fees.map((fee: any) => (
                            <TableRow key={fee._id}>
                              <TableCell className="font-semibold">{fee.name}</TableCell>
                              <TableCell>${fee.amount}</TableCell>
                              <TableCell className="text-emerald-500 font-medium">${fee.totalPaid}</TableCell>
                              <TableCell className={fee.balance > 0 ? "text-rose-500 font-medium" : ""}>
                                ${fee.balance}
                              </TableCell>
                              <TableCell>{fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : "-"}</TableCell>
                              <TableCell>{getStatusBadge(fee.status)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
                  <Search className="h-10 w-10 text-muted-foreground mb-4" />
                  <h3 className="font-semibold text-lg">Statement Statement</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mt-1">
                    Select a student to generate their pending invoice balance sheet and transaction log.
                  </p>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
