import { after, afterEach, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import Expense from '../models/Expense.js';

const records = [];
const app = createApp();
const originalMethods = {};

before(async () => {
  for (const method of ['find', 'create', 'findByIdAndUpdate', 'findByIdAndDelete']) {
    originalMethods[method] = Expense[method];
  }
  Expense.find = (filter) => ({
    sort: () => ({
      lean: async () => records.filter((record) => {
        if (filter.category && record.category !== filter.category) return false;
        if (filter.date && !(record.date >= filter.date.$gte && record.date < filter.date.$lt)) return false;
        if (filter.title && !new RegExp(filter.title.$regex, filter.title.$options).test(record.title)) return false;
        return true;
      }).sort((a, b) => b.date - a.date),
    }),
  });
  Expense.create = async (data) => {
    const record = { _id: new mongoose.Types.ObjectId().toString(), ...data, createdAt: new Date() };
    records.push(record);
    return record;
  };
  Expense.findByIdAndUpdate = async (id, update) => {
    const record = records.find((item) => item._id === id);
    if (record) Object.assign(record, update.$set);
    return record || null;
  };
  Expense.findByIdAndDelete = async (id) => {
    const index = records.findIndex((item) => item._id === id);
    return index < 0 ? null : records.splice(index, 1)[0];
  };
});
afterEach(() => { records.length = 0; });
after(async () => {
  for (const [method, implementation] of Object.entries(originalMethods)) {
    Expense[method] = implementation;
  }
});

describe('Pennywise API', () => {
  it('reports the API health', async () => {
    const response = await request(app).get('/api/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
    assert.equal(response.body.database, 'disconnected');
  });

  it('rejects invalid expenses with field-level details', async () => {
    const response = await request(app).post('/api/expenses').send({
      title: 'x', amount: -4, category: 'Not a category', date: 'not-a-date',
    });
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Validation failed');
    assert.ok(response.body.details.length >= 3);
  });

  it('creates, filters, updates, and deletes an expense', async () => {
    const created = await request(app).post('/api/expenses').send({
      title: 'Market vegetables', amount: 420, category: 'Food & drink', date: '2026-07-14', note: 'Weekly shop',
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.expense.title, 'Market vegetables');

    const listed = await request(app).get('/api/expenses?month=2026-07&category=Food%20%26%20drink&q=market');
    assert.equal(listed.status, 200);
    assert.equal(listed.body.count, 1);
    assert.equal(listed.body.expenses[0]._id, created.body.expense._id);

    const updated = await request(app).put(`/api/expenses/${created.body.expense._id}`).send({ amount: 500 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.expense.amount, 500);

    const removed = await request(app).delete(`/api/expenses/${created.body.expense._id}`);
    assert.equal(removed.status, 204);
    const missing = await request(app).delete(`/api/expenses/${created.body.expense._id}`);
    assert.equal(missing.status, 404);
  });

  it('rejects malformed month and identifiers', async () => {
    assert.equal((await request(app).get('/api/expenses?month=2026-13')).status, 400);
    assert.equal((await request(app).put('/api/expenses/nope').send({ amount: 20 })).status, 400);
  });
});
