import { Router } from "express";
import { protect, authorize } from "../middleware/auth.ts";
import { generateCertificate, getCertificates, getCertificateById } from "../controllers/certificate.ts";

const router = Router();

router.use(protect);

router.post("/", authorize(["admin"]), generateCertificate);
router.get("/", getCertificates);
router.get("/:id", getCertificateById);

export default router;
