import { z } from 'zod';
import { CATEGORIES } from '../models/Expense.js';

const expenseFields = {
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(80),
  amount: z.coerce.number().finite().min(0.01, 'Amount must be greater than zero').max(1_000_000),
  category: z.enum(CATEGORIES),
  date: z.coerce.date().refine((value) => !Number.isNaN(value.getTime()), 'Enter a valid date'),
  note: z.string().trim().max(240).optional().default(''),
};

export const expenseInputSchema = z.object(expenseFields).strict();
export const expenseUpdateSchema = z.object(expenseFields).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one field to update',
);

export function validateExpense(req, res, next) {
  const result = expenseInputSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    });
  }
  req.validatedBody = result.data;
  return next();
}

export function validateExpenseUpdate(req, res, next) {
  const result = expenseUpdateSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    });
  }
  req.validatedBody = result.data;
  return next();
}
