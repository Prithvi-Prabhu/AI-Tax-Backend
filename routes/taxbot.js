import express from "express";
import { spawn } from "child_process";

const router = express.Router();

router.post("/ask", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ status: "error", message: "Missing question" });
  }

  try {
    // Run the Python script with the question
    const python = spawn("python", ["./TaxBot/tax_qa_local.py", question]);

    let dataBuffer = "";
    let errorBuffer = "";

    python.stdout.on("data", (data) => {
      dataBuffer += data.toString();
    });

    python.stderr.on("data", (data) => {
      errorBuffer += data.toString();
    });

    python.on("close", (code) => {
      if (code === 0) {
        res.json({ status: "success", answer: dataBuffer.trim() });
      } else {
        res.status(500).json({ status: "error", message: errorBuffer || "Python process failed" });
      }
    });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

export default router;
