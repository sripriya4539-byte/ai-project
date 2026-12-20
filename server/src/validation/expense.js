import { z } from 'zod';
import { CATEGORIES } from '../models/Expense.js';

// Accept the calendar date sent by the HTML date input, not coerced nulls,
// timestamps or impossible dates (for example, 2026-02-30).
const calendarDate = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
  .refine((value) => {
    const parsed = new Date(value);
    return !Number.isNaN(parsed.getTime())
      && parsed.toISOString().slice(0, 10) === value;
  }, 'Enter a valid calendar date')
  .transform((value) => new Date(value + 'T00:00:00.000Z'));

const expenseFields = {
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(80),
  amount: z.number().finite().min(0.01, 'Amount must be greater than zero').max(1_000_000)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, 'Use at most two decimal places'),
  category: z.enum(CATEGORIES),
  date: calendarDate,
  note: z.string().trim().max(240),
};

export const expenseInputSchema = z.object({
  ...expenseFields,
  note: expenseFields.note.optional().default(''),
}).strict();

// Do not apply creation defaults to partial updates: omitted fields must remain unchanged.
export const expenseUpdateSchema = z.object(expenseFields).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  'Provide at least one field to update',
);

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}

export const validateExpense = validate(expenseInputSchema);
export const validateExpenseUpdate = validate(expenseUpdateSchema);
