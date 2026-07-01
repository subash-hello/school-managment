import express from "express";
import {
  addBook,
  getBooks,
  getBookById,
  updateBook,
  deleteBook,
  issueBook,
  returnBook,
  getIssuedBooks,
  getLibraryStats,
} from "../controllers/library.ts";
import { protect, authorize } from "../middleware/auth.ts";

const libraryRouter = express.Router();

libraryRouter.get("/stats", protect, authorize(["admin"]), getLibraryStats);
libraryRouter.get("/issued", protect, getIssuedBooks);
libraryRouter.post("/issue", protect, authorize(["admin"]), issueBook);
libraryRouter.post("/return/:issueId", protect, authorize(["admin"]), returnBook);

libraryRouter.post("/", protect, authorize(["admin"]), addBook);
libraryRouter.get("/", protect, getBooks);
libraryRouter.get("/:id", protect, getBookById);
libraryRouter.put("/:id", protect, authorize(["admin"]), updateBook);
libraryRouter.delete("/:id", protect, authorize(["admin"]), deleteBook);

export default libraryRouter;
