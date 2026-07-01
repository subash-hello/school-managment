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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, BookmarkCheck, CalendarCheck, AlertTriangle } from "lucide-react";
import type { BookIssue } from "@/types";

export default function IssuedBooks() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [issues, setIssues] = useState<BookIssue[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  // Return dialog state
  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<BookIssue | null>(null);
  const [remarks, setRemarks] = useState("");
  const [returning, setReturning] = useState(false);

  const fetchIssuedBooks = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/library/issued?status=${statusFilter}`);
      setIssues(data);
    } catch (err) {
      toast.error("Failed to load issued books log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssuedBooks();
  }, [statusFilter]);

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue) return;
    try {
      setReturning(true);
      await api.post(`/library/return/${selectedIssue._id}`, { remarks });
      toast.success(`Book "${selectedIssue.book.title}" returned successfully`);
      setIsReturnOpen(false);
      setRemarks("");
      fetchIssuedBooks();
    } catch (err) {
      toast.error("Failed to process book return");
    } finally {
      setReturning(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "issued":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Issued</Badge>;
      case "returned":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Returned</Badge>;
      case "overdue":
        return <Badge variant="destructive" className="animate-pulse">Overdue</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Issued Books</h1>
          <p className="text-muted-foreground">Track and manage books borrowed by students.</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Records</SelectItem>
            <SelectItem value="issued">Active Issues</SelectItem>
            <SelectItem value="returned">Returned Books</SelectItem>
            <SelectItem value="overdue">Overdue Books</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Circulation Log</CardTitle>
            <CardDescription>
              A record of book transactions, checkout histories, and active fines.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {issues.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No records found.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book Title</TableHead>
                    {isAdmin && <TableHead>Student</TableHead>}
                    <TableHead>Issue Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Return Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Fine</TableHead>
                    {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {issues.map((issue) => {
                    const isOverdue = issue.status === "overdue";
                    return (
                      <TableRow key={issue._id} className={isOverdue ? "bg-rose-500/5 dark:bg-rose-500/10 hover:bg-rose-500/10" : ""}>
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span>{issue.book.title}</span>
                            <span className="text-xs text-muted-foreground">ISBN: {issue.book.isbn || "N/A"}</span>
                          </div>
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            <div className="flex flex-col">
                              <span>{issue.student.name}</span>
                              <span className="text-xs text-muted-foreground">{issue.student.email}</span>
                            </div>
                          </TableCell>
                        )}
                        <TableCell>{new Date(issue.issueDate).toLocaleDateString()}</TableCell>
                        <TableCell>{new Date(issue.dueDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                          {issue.returnDate ? new Date(issue.returnDate).toLocaleDateString() : "-"}
                        </TableCell>
                        <TableCell>{getStatusBadge(issue.status)}</TableCell>
                        <TableCell className={issue.fine > 0 ? "text-rose-500 font-bold" : ""}>
                          {issue.fine > 0 ? `$${issue.fine}` : "-"}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right">
                            {issue.status !== "returned" ? (
                              <Button
                                size="sm"
                                className="bg-emerald-500 hover:bg-emerald-600 text-white"
                                onClick={() => { setSelectedIssue(issue); setIsReturnOpen(true); }}
                              >
                                Return
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Returned</span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Return Dialog */}
      {selectedIssue && (
        <Dialog open={isReturnOpen} onOpenChange={setIsReturnOpen}>
          <DialogContent className="max-w-md">
            <form onSubmit={handleReturnSubmit}>
              <DialogHeader>
                <DialogTitle>Process Book Return</DialogTitle>
                <DialogDescription>
                  Mark "<strong>{selectedIssue.book.title}</strong>" as returned by <strong>{selectedIssue.student.name}</strong>.
                </DialogDescription>
              </DialogHeader>

              {new Date() > new Date(selectedIssue.dueDate) && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-3 rounded-lg flex gap-3 text-sm items-center my-2">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <div>
                    <span className="font-bold">Overdue Return! </span>
                    Estimated fine to charge is <strong>${Math.ceil((Date.now() - new Date(selectedIssue.dueDate).getTime()) / (1000 * 60 * 60 * 24)) * 5}</strong>.
                  </div>
                </div>
              )}

              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="remarks" className="text-right">Remarks</Label>
                  <Input
                    id="remarks"
                    className="col-span-3"
                    placeholder="e.g. good condition, pages torn"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={returning}>
                  {returning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Confirm Return
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
