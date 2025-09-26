import { Document, Packer, Paragraph, TextRun } from "docx";
// controllers/itrController.js
import ITR from "../models/ITR.js";

export const submitITR = async (req, res) => {
  try {
    const {
      name,
      pan,
      salaryIncome = 0,
      businessIncome = 0,
      housePropertyIncome = 0,
      otherIncome = 0,
      section80C = 0,
      section80D = 0,
      section80TTA = 0,
    } = req.body;

    // ✅ Validation
    if (!name || !pan) {
      return res.status(400).json({ message: "Name and PAN are required" });
    }

    // ✅ Calculate income and deductions
    const income =
      Number(salaryIncome) +
      Number(businessIncome) +
      Number(housePropertyIncome) +
      Number(otherIncome);

    const deductions =
      Number(section80C) + Number(section80D) + Number(section80TTA);

    const taxableIncome = Math.max(income - deductions, 0);

    // ✅ Simple tax logic (replace with slabs if needed)
    let calculatedTax = 0;
    if (taxableIncome > 250000) {
      calculatedTax = (taxableIncome - 250000) * 0.05;
    }

    // ✅ Save to DB
    const itr = new ITR({
      name,
      pan,
      income,
      deductions,
      totalIncome: income,
      totalDeductions: deductions,
      taxableIncome,
      calculatedTax,
    });

    await itr.save();

    res.status(201).json({ message: "ITR submitted successfully", itr });
  } catch (error) {
    console.error("❌ Error submitting ITR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// --- Tax calculation logic ---
export const calculateTax = async (req, res) => {
  try {
    const { salary, deductions, otherIncome } = req.body;

    // Simple tax logic (replace with your actual slabs)
    const taxableIncome = salary + otherIncome - deductions;
    let tax = 0;
    if (taxableIncome > 250000) {
      tax = (taxableIncome - 250000) * 0.05;
    }

    res.json({ tax, taxableIncome });
  } catch (err) {
    console.error("Error calculating tax:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// --- Generate DOCX report ---
export const downloadReport = async (req, res) => {
  try {
    const { salary, deductions, otherIncome, tax } = req.body;

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: "Income Tax Return Report",
                  bold: true,
                  size: 32,
                }),
              ],
            }),
            new Paragraph(" "),
            new Paragraph({
              children: [new TextRun(`Salary Income: ₹${salary}`)],
            }),
            new Paragraph({
              children: [new TextRun(`Deductions: ₹${deductions}`)],
            }),
            new Paragraph({
              children: [new TextRun(`Other Income: ₹${otherIncome}`)],
            }),
            new Paragraph(" "),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Total Tax Payable: ₹${tax}`,
                  bold: true,
                }),
              ],
            }),
            new Paragraph(" "),
            new Paragraph({
              children: [
                new TextRun({
                  text: "This is a system-generated tax report for development/demo purposes only.",
                  italics: true,
                  size: 20,
                }),
              ],
            }),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=ITR_Report.docx"
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    res.send(buffer);
  } catch (err) {
    console.error("Error generating report:", err);
    res.status(500).json({ error: "Server error" });
  }
};
