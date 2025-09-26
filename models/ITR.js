// models/ITR.js
import mongoose from "mongoose";

const ITRSchema = new mongoose.Schema(
  {
    // User details
    name: { type: String, required: true },
    pan: { type: String, required: true },

    // Raw fields from form
    salaryIncome: { type: Number, default: 0 },
    businessIncome: { type: Number, default: 0 },
    housePropertyIncome: { type: Number, default: 0 },
    otherIncome: { type: Number, default: 0 },

    section80C: { type: Number, default: 0 },
    section80D: { type: Number, default: 0 },
    section80TTA: { type: Number, default: 0 },

    // Computed values
    income: { type: Number, required: true },           // total income before deductions
    deductions: { type: Number, default: 0 },           // total deductions
    totalIncome: { type: Number, required: true },      // alias of income
    totalDeductions: { type: Number, default: 0 },      // alias of deductions
    taxableIncome: { type: Number, required: true },    // income - deductions
    calculatedTax: { type: Number, required: true },    // final tax
  },
  { timestamps: true }
);

const ITR = mongoose.model("ITR", ITRSchema);

export default ITR;
