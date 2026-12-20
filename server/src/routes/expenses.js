import { Router } from 'express';
import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import { validateExpense, validateExpenseUpdate } from '../validation/expense.js';

const router = Router();
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function isObjectId(id) {
  return mongoose.isValidObjectId(id);
}

router.get('/', async (req, res, next) => {
  try {
    const { month, category, q } = req.query;
    const filter = {};
    if (month !== undefined) {
      if (typeof month !== 'string' || !MONTH_PATTERN.test(month)) {
        return res.status(400).json({ error: 'month must use YYYY-MM format' });
      }
      const [year, monthNumber] = month.split('-').map(Number);
      filter.date = {
        $gte: new Date(Date.UTC(year, monthNumber - 1, 1)),
        $lt: new Date(Date.UTC(year, monthNumber, 1)),
      };
    }
    if (category !== undefined) {
      if (typeof category !== 'string' || !Expense.schema.path('category').enumValues.includes(category)) {
        return res.status(400).json({ error: 'Unknown expense category' });
      }
      filter.category = category;
    }
    if (q !== undefined) {
      if (typeof q !== 'string' || q.length > 80) {
        return res.status(400).json({ error: 'Search query must be 80 characters or fewer' });
      }
      if (q.trim()) filter.title = { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    return res.json({ expenses, count: expenses.length });
  } catch (error) {
    return next(error);
  }
});

router.post('/', validateExpense, async (req, res, next) => {
  try {
    const expense = await Expense.create(req.validatedBody);
    return res.status(201).json({ expense });
  } catch (error) {
    return next(error);
  }
});

router.put('/:id', validateExpenseUpdate, async (req, res, next) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid expense id' });
    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { $set: req.validatedBody },
      { new: true, runValidators: true },
    );
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    return res.json({ expense });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!isObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid expense id' });
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
