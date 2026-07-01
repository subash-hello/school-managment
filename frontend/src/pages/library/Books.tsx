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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, BookOpen, ShieldAlert, Edit, Trash, Bookmark } from "lucide-react";
import type { Book, user } from "@/types";

const CATEGORIES = [
  "Textbook",
  "Reference",
  "Fiction",
  "Non-Fiction",
  "Science",
  "Mathematics",
  "History",
  "Literature",
  "Technology",
  "Other",
];

export default function Books() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "admin";

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  
  // Search & Filter state
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Dialog State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Form State - Add/Edit Book
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    isbn: "",
    category: "Other",
    publisher: "",
    publishYear: "",
    totalCopies: "1",
    shelfLocation: "",
    description: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingBook, setSavingBook] = useState(false);

  // Form State - Issue Book
  const [students, setStudents] = useState<user[]>([]);
  const [issueForm, setIssueForm] = useState({
    studentId: "",
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // default 14 days
  });
  const [issuing, setIssuing] = useState(false);

  // Fetch Library stats
  const fetchStats = async () => {
    if (isAdmin) {
      try {
        const { data } = await api.get("/library/stats");
        setStats(data);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Fetch Books Catalog
  const fetchBooks = async () => {
    try {
      setLoading(true);
      const categoryParam = category === "all" ? "" : `&category=${category}`;
      const { data } = await api.get(`/library?search=${search}&page=${page}&limit=12${categoryParam}`);
      setBooks(data.books);
      setTotalPages(data.pagination.pages);
    } catch (err) {
      toast.error("Failed to load book catalog");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
    fetchStats();
  }, [search, category, page]);

  // Load students for issuing
  useEffect(() => {
    if (isAdmin && isIssueOpen) {
      const fetchStudents = async () => {
        try {
          const { data } = await api.get("/users?role=student&limit=100");
          setStudents(data.users || []);
        } catch (err) {
          toast.error("Failed to load students");
        }
      };
      fetchStudents();
    }
  }, [isAdmin, isIssueOpen]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingBook(true);
      const payload = {
        ...bookForm,
        publishYear: bookForm.publishYear ? Number(bookForm.publishYear) : undefined,
        totalCopies: Number(bookForm.totalCopies),
      };

      if (editingId) {
        await api.put(`/library/${editingId}`, payload);
        toast.success("Book details updated successfully");
      } else {
        await api.post("/library", payload);
        toast.success("Book added to catalog successfully");
      }

      setIsAddOpen(false);
      resetBookForm();
      fetchBooks();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to save book");
    } finally {
      setSavingBook(false);
    }
  };

  const handleEditClick = (book: Book) => {
    setEditingId(book._id);
    setBookForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn || "",
      category: book.category,
      publisher: book.publisher || "",
      publishYear: book.publishYear?.toString() || "",
      totalCopies: book.totalCopies.toString(),
      shelfLocation: book.shelfLocation || "",
      description: book.description || "",
    });
    setIsAddOpen(true);
  };

  const handleDeleteClick = async (id: string) => {
    if (!confirm("Are you sure you want to delete this book from catalog?")) return;
    try {
      await api.delete(`/library/${id}`);
      toast.success("Book deleted successfully");
      fetchBooks();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to delete book");
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;
    try {
      setIssuing(true);
      await api.post("/library/issue", {
        bookId: selectedBook._id,
        studentId: issueForm.studentId,
        dueDate: issueForm.dueDate,
      });
      toast.success(`Book "${selectedBook.title}" issued successfully`);
      setIsIssueOpen(false);
      setIssueForm({ studentId: "", dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] });
      fetchBooks();
      fetchStats();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to issue book");
    } finally {
      setIssuing(false);
    }
  };

  const resetBookForm = () => {
    setBookForm({
      title: "",
      author: "",
      isbn: "",
      category: "Other",
      publisher: "",
      publishYear: "",
      totalCopies: "1",
      shelfLocation: "",
      description: "",
    });
    setEditingId(null);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Library Catalog</h1>
          <p className="text-muted-foreground">Manage and borrow educational resources and references.</p>
        </div>
        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) resetBookForm(); }}>
            <DialogTrigger asChild>
              <Button className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]">
                <Plus className="mr-2 h-4 w-4" /> Add Book
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <form onSubmit={handleAddSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingId ? "Edit Book details" : "Add Book to Library"}</DialogTitle>
                  <DialogDescription>
                    Provide essential parameters for indexing the book in the catalog.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="title" className="text-right">Title</Label>
                    <Input
                      id="title"
                      className="col-span-3"
                      value={bookForm.title}
                      onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="author" className="text-right">Author</Label>
                    <Input
                      id="author"
                      className="col-span-3"
                      value={bookForm.author}
                      onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="isbn" className="text-right">ISBN</Label>
                    <Input
                      id="isbn"
                      className="col-span-3"
                      value={bookForm.isbn}
                      onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="category" className="text-right">Category</Label>
                    <Select
                      value={bookForm.category}
                      onValueChange={(val) => setBookForm({ ...bookForm, category: val })}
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
                    <Label htmlFor="publisher" className="text-right">Publisher</Label>
                    <Input
                      id="publisher"
                      className="col-span-3"
                      value={bookForm.publisher}
                      onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="publishYear" className="text-right">Year</Label>
                    <Input
                      id="publishYear"
                      type="number"
                      className="col-span-3"
                      value={bookForm.publishYear}
                      onChange={(e) => setBookForm({ ...bookForm, publishYear: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="totalCopies" className="text-right">Total Copies</Label>
                    <Input
                      id="totalCopies"
                      type="number"
                      className="col-span-3"
                      value={bookForm.totalCopies}
                      onChange={(e) => setBookForm({ ...bookForm, totalCopies: e.target.value })}
                      required
                      min={1}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="shelfLocation" className="text-right">Shelf Location</Label>
                    <Input
                      id="shelfLocation"
                      className="col-span-3"
                      placeholder="e.g. A3-Shelf2"
                      value={bookForm.shelfLocation}
                      onChange={(e) => setBookForm({ ...bookForm, shelfLocation: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="description" className="text-right">Description</Label>
                    <Textarea
                      id="description"
                      className="col-span-3"
                      value={bookForm.description}
                      onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={savingBook}>
                    {savingBook && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Book
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Stats row for admins */}
      {isAdmin && stats && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Titles</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <BookOpen className="h-8 w-8 text-[#3ecf8e]" />
              <div className="text-3xl font-bold">{stats.totalBooks}</div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Copies</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <Bookmark className="h-8 w-8 text-indigo-500" />
              <div className="text-3xl font-bold">{stats.totalCopies}</div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Books Out (Issued)</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <BookOpen className="h-8 w-8 text-blue-500" />
              <div className="text-3xl font-bold">{stats.issuedBooks}</div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Overdue Books</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <ShieldAlert className="h-8 w-8 text-rose-500" />
              <div className="text-3xl font-bold text-rose-500">{stats.overdueBooks}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters row */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by title, author, or ISBN..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-10"
          />
        </div>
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
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#3ecf8e]" />
        </div>
      ) : books.length === 0 ? (
        <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg">No Books Found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Try adjusting your search criteria or filter options to discover catalogs.
          </p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {books.map((book) => (
            <Card key={book._id} className="hover:shadow-lg transition-all border hover:border-[#3ecf8e]/40 flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start gap-2">
                  <Badge variant="outline" className="border-indigo-400/30 text-indigo-500">
                    {book.category}
                  </Badge>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground" onClick={() => handleEditClick(book)}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500 hover:text-rose-600" onClick={() => handleDeleteClick(book._id)}>
                        <Trash className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
                <CardTitle className="text-lg font-bold leading-tight mt-1 truncate" title={book.title}>
                  {book.title}
                </CardTitle>
                <CardDescription className="font-medium text-xs">by {book.author}</CardDescription>
              </CardHeader>
              <CardContent className="py-2 flex-grow text-sm space-y-2 text-muted-foreground">
                {book.description && (
                  <p className="line-clamp-2 text-xs leading-normal">{book.description}</p>
                )}
                <div className="flex justify-between text-xs border-t pt-2 mt-auto">
                  <span>Shelf: <strong className="text-foreground">{book.shelfLocation || "N/A"}</strong></span>
                  <span>Available: <strong className={book.availableCopies > 0 ? "text-emerald-500" : "text-rose-500"}>{book.availableCopies} / {book.totalCopies}</strong></span>
                </div>
              </CardContent>
              <CardFooter className="pt-2 border-t mt-auto">
                {isAdmin ? (
                  <Button
                    className="w-full bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800"
                    disabled={book.availableCopies <= 0}
                    onClick={() => { setSelectedBook(book); setIsIssueOpen(true); }}
                  >
                    Issue Book
                  </Button>
                ) : (
                  <Button variant="outline" className="w-full" disabled>
                    {book.availableCopies > 0 ? "Available in Library" : "Out of Stock"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination controls */}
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

      {/* Issue Book Dialog */}
      {selectedBook && (
        <Dialog open={isIssueOpen} onOpenChange={setIsIssueOpen}>
          <DialogContent className="max-w-md">
            <form onSubmit={handleIssueSubmit}>
              <DialogHeader>
                <DialogTitle>Issue Book to Student</DialogTitle>
                <DialogDescription>
                  Issue a copy of "<strong>{selectedBook.title}</strong>" to an enrolled student.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="student" className="text-right">Student</Label>
                  <Select
                    value={issueForm.studentId}
                    onValueChange={(val) => setIssueForm({ ...issueForm, studentId: val })}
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
                  <Label htmlFor="dueDate" className="text-right">Due Date</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    className="col-span-3"
                    value={issueForm.dueDate}
                    onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-[#3ecf8e] text-black hover:bg-[#34b27b]" disabled={issuing}>
                  {issuing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Confirm Issue
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
