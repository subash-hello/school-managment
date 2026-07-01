import { type Request, type Response } from "express";
import Book from "../models/book.ts";
import BookIssue from "../models/bookIssue.ts";
import User from "../models/user.ts";
import { logActivity } from "../utils/activitieslog.ts";

// @desc    Add a Book to Catalog
// @route   POST /api/library
// @access  Private (Admin)
export const addBook = async (req: Request, res: Response) => {
  try {
    const { title, author, isbn, category, publisher, publishYear, totalCopies, shelfLocation, description } = req.body;
    const adminId = (req as any).user._id;

    if (!title || !author || !category) {
      return res.status(400).json({ message: "Please provide title, author, and category" });
    }

    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      publisher,
      publishYear,
      totalCopies: totalCopies || 1,
      availableCopies: totalCopies || 1,
      shelfLocation,
      description,
    });

    await logActivity({
      userId: adminId,
      action: `Added book to library: ${title} by ${author}`,
    });

    res.status(201).json(book);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Book with this ISBN already exists" });
    }
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Books with search and category filters
// @route   GET /api/library
// @access  Private (Everyone)
export const getBooks = async (req: Request, res: Response) => {
  try {
    const { search, category, page = 1, limit = 10 } = req.query;

    let query: any = { isActive: true };

    if (category && category !== "all") {
      query.category = category;
    }

    if (search) {
      const searchRegex = new RegExp(search as string, "i");
      query.$or = [
        { title: searchRegex },
        { author: searchRegex },
        { isbn: searchRegex },
      ];
    }

    const skipIndex = (Number(page) - 1) * Number(limit);
    const total = await Book.countDocuments(query);
    const books = await Book.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(skipIndex);

    res.status(200).json({
      books,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
        limit: Number(limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Book Details by ID
// @route   GET /api/library/:id
// @access  Private (Everyone)
export const getBookById = async (req: Request, res: Response) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book || !book.isActive) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.status(200).json(book);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Update Book Details
// @route   PUT /api/library/:id
// @access  Private (Admin)
export const updateBook = async (req: Request, res: Response) => {
  try {
    const { title, author, isbn, category, publisher, publishYear, totalCopies, shelfLocation, description } = req.body;
    const adminId = (req as any).user._id;

    const book = await Book.findById(req.params.id);
    if (!book || !book.isActive) {
      return res.status(404).json({ message: "Book not found" });
    }

    // Handle available copies when totalCopies changes
    const diff = (totalCopies || book.totalCopies) - book.totalCopies;
    const newAvailable = book.availableCopies + diff;

    if (newAvailable < 0) {
      return res.status(400).json({ message: "Total copies cannot be less than currently issued copies" });
    }

    book.title = title || book.title;
    book.author = author || book.author;
    book.isbn = isbn || book.isbn;
    book.category = category || book.category;
    book.publisher = publisher || book.publisher;
    book.publishYear = publishYear || book.publishYear;
    book.totalCopies = totalCopies !== undefined ? totalCopies : book.totalCopies;
    book.availableCopies = newAvailable;
    book.shelfLocation = shelfLocation || book.shelfLocation;
    book.description = description || book.description;

    await book.save();

    await logActivity({
      userId: adminId,
      action: `Updated book details: ${book.title}`,
    });

    res.status(200).json(book);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Delete Book (Soft Delete)
// @route   DELETE /api/library/:id
// @access  Private (Admin)
export const deleteBook = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).user._id;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    // Check if copies are currently issued
    if (book.availableCopies < book.totalCopies) {
      return res.status(400).json({ message: "Cannot delete book, some copies are currently issued" });
    }

    book.isActive = false;
    await book.save();

    await logActivity({
      userId: adminId,
      action: `Soft-deleted book: ${book.title}`,
    });

    res.status(200).json({ message: "Book deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Issue a Book to a Student
// @route   POST /api/library/issue
// @access  Private (Admin)
export const issueBook = async (req: Request, res: Response) => {
  try {
    const { bookId, studentId, dueDate } = req.body;
    const adminId = (req as any).user._id;

    if (!bookId || !studentId || !dueDate) {
      return res.status(400).json({ message: "Please provide bookId, studentId, and dueDate" });
    }

    const book = await Book.findById(bookId);
    if (!book || !book.isActive) {
      return res.status(404).json({ message: "Book not found" });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: "Book is currently out of stock (no copies available)" });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== "student") {
      return res.status(400).json({ message: "Valid student not found" });
    }

    // Create BookIssue record
    const issue = await BookIssue.create({
      book: bookId,
      student: studentId,
      issuedBy: adminId,
      dueDate: new Date(dueDate),
    });

    // Update book inventory
    book.availableCopies -= 1;
    await book.save();

    await logActivity({
      userId: adminId,
      action: `Issued book "${book.title}" to student ${student.name}`,
    });

    res.status(201).json(issue);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Return an Issued Book
// @route   POST /api/library/return/:issueId
// @access  Private (Admin)
export const returnBook = async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params;
    const { remarks } = req.body;
    const adminId = (req as any).user._id;

    const issue = await BookIssue.findById(issueId).populate("book");
    if (!issue || issue.status === "returned") {
      return res.status(404).json({ message: "Active book issue record not found" });
    }

    const returnDate = new Date();
    issue.returnDate = returnDate;
    issue.status = "returned";
    issue.remarks = remarks || issue.remarks;

    // Calculate fine if overdue (5 units per day overdue)
    const dueDate = new Date(issue.dueDate);
    if (returnDate > dueDate) {
      const diffTime = Math.abs(returnDate.getTime() - dueDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      issue.fine = diffDays * 5;
    }

    await issue.save();

    // Increment availableCopies of the book
    const book = await Book.findById(issue.book._id);
    if (book) {
      book.availableCopies = Math.min(book.availableCopies + 1, book.totalCopies);
      await book.save();
    }

    // Fetch student info for logging
    const student = await User.findById(issue.student);
    const studentName = student ? student.name : "Unknown student";

    await logActivity({
      userId: adminId,
      action: `Returned book "${(book as any).title}" from student ${studentName}. Fine charged: ${issue.fine}`,
    });

    res.status(200).json({ message: "Book returned successfully", issue });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get all Issued/Borrowed Books
// @route   GET /api/library/issued
// @access  Private (Everyone)
export const getIssuedBooks = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { status } = req.query;

    let query: any = {};

    // Filter by student if logged-in user is a student
    if (user.role === "student") {
      query.student = user._id;
    } else if (user.role === "parent") {
      // Parents view their child's issued books
      query.student = user.studentClass; // Assuming studentClass has reference to child, otherwise need custom mapping
    }

    if (status && status !== "all") {
      query.status = status;
    }

    // Overdue status check triggers update on records on the fly
    const activeIssues = await BookIssue.find({ status: "issued" });
    const now = new Date();
    for (const issue of activeIssues) {
      if (now > new Date(issue.dueDate)) {
        issue.status = "overdue";
        // Calculate dynamic fine
        const diffTime = Math.abs(now.getTime() - new Date(issue.dueDate).getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        issue.fine = diffDays * 5;
        await issue.save();
      }
    }

    const issues = await BookIssue.find(query)
      .populate("book", "title author isbn category")
      .populate("student", "name email")
      .populate("issuedBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json(issues);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// @desc    Get Library Stats
// @route   GET /api/library/stats
// @access  Private (Admin)
export const getLibraryStats = async (req: Request, res: Response) => {
  try {
    const totalBooks = await Book.countDocuments({ isActive: true });
    
    // Sum total copies
    const totalCopiesResult = await Book.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, total: { $sum: "$totalCopies" }, available: { $sum: "$availableCopies" } } }
    ]);

    const totalCopies = totalCopiesResult[0]?.total || 0;
    const availableCopies = totalCopiesResult[0]?.available || 0;
    
    const issuedBooks = await BookIssue.countDocuments({ status: "issued" });
    const overdueBooks = await BookIssue.countDocuments({ status: "overdue" });

    res.status(200).json({
      totalBooks,
      totalCopies,
      availableCopies,
      issuedBooks,
      overdueBooks,
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
