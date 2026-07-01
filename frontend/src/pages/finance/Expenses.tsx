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
import { Loader2, Plus, Search, Calendar, FileText, ArrowRight, DollarSign } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { Expense } from "@/types";

const CATEGORIES = [
  "Utilities",
  "Maintenance",
  "Supplies",
  "Equipment",
  "Transport",
  "Salaries",
  "Events",
  "Infrastructure",
  "Technology",
  "Other",
];

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);

  // Filters state
  const [category, setCategory] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Dialog form state
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "Other",
    date: new Date().toISOString().split("T")[0],
    description: "",
    paidTo: "",
    paymentMethod: "cash",
  });

  const fetchStats = async () => {
    try {
      const { data } = await api.get("/expenses/stats");
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const catParam = category === "all" ? "" : `&category=${category}`;
      const fromParam = from ? `&from=${from}` : "";
      const toParam = to ? `&to=${to}` : "";

      const { data } = await api.get(
        `/expenses?page=${page}&limit=15${catParam}${fromParam}${toParam}`
      );
      setExpenses(data.expenses);
      setTotalAmount(data.totalAmount);
      setTotalPages(data.pagination.pages);
    } catch (err) {
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
    fetchStats();
  }, [category, from, to, page]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await api.post("/expenses", {
        ...form,
        amount: Number(form.amount),
      });
      toast.success("Expense recorded successfully");
      setIsOpen(false);
      setForm({
        title: "",
        amount: "",
        category: "Other",
        date: new Date().toISOString().split("T")[0],
        description: "",
        paidTo: "",
        paymentMethod: "cash",
      });
      fetchExpenses();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save expense");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this expense record?")) return;
    try {
      await api.delete(`/expenses/${id}`);
      toast.success("Expense deleted successfully");
      fetchExpenses();
      fetchStats();
    } catch (err) {
      toast.error("Failed to delete expense");
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "Salaries":
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "Maintenance":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "Technology":
        return "bg-indigo-500/10 text-indigo-500 border-indigo-500/20";
      case "Utilities":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "Infrastructure":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      case "Equipment":
        return "bg-pink-500/10 text-pink-500 border-pink-500/20";
      default:
        return "bg-slate-500/10 text-slate-500 border-slate-500/20";
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Expense Tracker</h1>
          <p className="text-muted-foreground">Log utility bills, payroll payouts, maintenance, and equipment purchases.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
              <Plus className="mr-2 h-4 w-4" /> Record Expense
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <form onSubmit={handleCreateSubmit}>
              <DialogHeader>
                <DialogTitle>Record Expense</DialogTitle>
                <DialogDescription>
                  Enter cash outflows and payouts matching institutional balance sheets.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="title" className="text-right">Title</Label>
                  <Input
                    id="title"
                    className="col-span-3"
                    placeholder="e.g. Electricity bill"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="amount" className="text-right">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    className="col-span-3"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="category" className="text-right">Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(val) => setForm({ ...form, category: val })}
                  >
                    <SelectTrigger className="col-span-3">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="date" className="text-right">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    className="col-span-3"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="paidTo" className="text-right">Paid To</Label>
                  <Input
                    id="paidTo"
                    className="col-span-3"
                    placeholder="e.g. Electric Corp"
                    value={form.paidTo}
                    onChange={(e) => setForm({ ...form, paidTo: e.target.value })}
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
                      <SelectItem value="online">Online Payout</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="description" className="text-right">Description</Label>
                  <Input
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
                  Confirm Expense
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats and Charts */}
      {stats && (
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Expense Trends (Current Year)</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: "transparent" }} />
                  <Bar dataKey="amount" fill="#3ecf8e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Outflow</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                <DollarSign className="h-8 w-8 text-rose-500" />
                <div className="text-3xl font-black text-rose-500">${stats.monthlyTotal}</div>
              </CardContent>
            </Card>

            <Card className="max-h-48 overflow-y-auto">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold">Breakdown by Category (Monthly)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {stats.categoryBreakdown?.map((cat: any) => (
                  <div key={cat._id} className="flex justify-between items-center border-b pb-1">
                    <span className="text-muted-foreground font-medium">{cat._id}</span>
                    <span className="font-bold">${cat.total}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Filter panel */}
      <div className="flex flex-col sm:flex-row gap-4 items-center border-t pt-4">
        <Select value={category} onValueChange={(val) => { setCategory(val); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 w-full sm:w-auto ml-auto">
          <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="w-36" />
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="w-36" />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center">
            <div>
              <CardTitle>Outflow Ledger</CardTitle>
              <CardDescription>Statements showing recorded payout outflows. Filter total: <strong>${totalAmount}</strong></CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                      No records matched search conditions.
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses.map((e) => (
                    <TableRow key={e._id}>
                      <TableCell className="font-semibold">{e.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getCategoryColor(e.category)}>
                          {e.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold text-rose-500">${e.amount}</TableCell>
                      <TableCell>{new Date(e.date).toLocaleDateString()}</TableCell>
                      <TableCell>{e.paidTo || "-"}</TableCell>
                      <TableCell className="capitalize">{e.paymentMethod.replace("_", " ")}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" className="text-rose-500 hover:text-rose-600" onClick={() => handleDelete(e._id)}>
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="self-center text-sm font-medium">Page {page} of {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
