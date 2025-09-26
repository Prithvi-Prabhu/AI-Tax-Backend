import express from "express";
import { submitITR, calculateTax, downloadReport } from "../controllers/itrController.js";

const router = express.Router();

// Route to submit ITR form
router.post("/submit", submitITR);
router.post("/calculate", calculateTax);
router.post("/download", downloadReport);

export default router;
