import mongoose from 'mongoose';

export const CATEGORIES = [
  'Food & drink',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Other',
];

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    amount: { type: Number, required: true, min: 0.01, max: 1_000_000 },
    category: { type: String, required: true, enum: CATEGORIES },
    date: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { timestamps: true, versionKey: false },
);

expenseSchema.index({ date: -1, createdAt: -1 });

export default mongoose.model('Expense', expenseSchema);
