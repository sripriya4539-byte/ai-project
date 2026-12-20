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

  it('rejects boolean, null, string and over-precision amounts', async () => {
    const base = { title: 'Bus ticket', category: 'Transport', date: '2026-07-14' };
    for (const amount of [true, null, '12', 0.001, 12.345, 1000001]) {
      const response = await request(app).post('/api/expenses').send({ ...base, amount });
      assert.equal(response.status, 400, JSON.stringify(amount));
    }
  });

  it('rejects impossible dates and accepts a valid leap day', async () => {
    const base = { title: 'Bus ticket', category: 'Transport', amount: 12.35 };
    for (const date of [null, '2026-02-30', '2025-02-29', 0, '2026-07-14T03:00:00Z']) {
      assert.equal((await request(app).post('/api/expenses').send({ ...base, date })).status, 400);
    }
    assert.equal((await request(app).post('/api/expenses').send({ ...base, date: '2024-02-29' })).status, 201);
  });

  it('does not erase an omitted note during a partial update and rejects empty updates', async () => {
    const created = await request(app).post('/api/expenses').send({
      title: 'Tea and snacks', amount: 15.75, category: 'Food & drink', date: '2026-07-14', note: 'Keep this note',
    });
    const route = '/api/expenses/' + created.body.expense._id;
    assert.equal((await request(app).put(route).send({})).status, 400);
    const updated = await request(app).put(route).send({ amount: 20.25 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.expense.note, 'Keep this note');
    assert.equal(updated.body.expense.title, 'Tea and snacks');
    assert.equal(updated.body.expense.category, 'Food & drink');
    assert.equal(updated.body.expense.date, '2026-07-14T00:00:00.000Z');
    assert.equal(updated.body.expense.amount, 20.25);
  });

  it('treats regex characters in search as literal text', async () => {
    const base = { amount: 30, category: 'Other', date: '2026-07-14' };
    await request(app).post('/api/expenses').send({ ...base, title: 'Coffee (large)' });
    await request(app).post('/api/expenses').send({ ...base, title: 'Coffee large' });
    const response = await request(app).get('/api/expenses').query({ q: '(large)' });
    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
    assert.equal(response.body.expenses[0].title, 'Coffee (large)');
  });

  it('rejects unknown categories, unknown fields and malformed JSON', async () => {
    assert.equal((await request(app).get('/api/expenses?category=Unknown')).status, 400);
    assert.equal((await request(app).post('/api/expenses').set('Content-Type', 'application/json').send('{')).status, 400);
    const response = await request(app).post('/api/expenses').send({
      title: 'Tea', amount: 30, category: 'Other', date: '2026-07-14', other: true,
    });
    assert.equal(response.status, 400);
  });

  it('rejects oversized bodies and unknown routes', async () => {
    assert.equal((await request(app).post('/api/expenses').send({ note: 'a'.repeat(25000) })).status, 413);
    assert.equal((await request(app).get('/api/missing')).status, 404);
  });

  it('filters leap-day and year-boundary expenses into the correct month', async () => {
    const fixtures = [
      ['February leap day', '2024-02-29'],
      ['March first', '2024-03-01'],
      ['December last', '2026-12-31'],
      ['January first', '2027-01-01'],
    ];
    for (const [title, date] of fixtures) {
      const created = await request(app).post('/api/expenses').send({
        title, date, amount: 10, category: 'Other',
      });
      assert.equal(created.status, 201);
      const listed = await request(app).get('/api/expenses').query({ month: date.slice(0, 7) });
      assert.equal(listed.status, 200);
      assert.equal(listed.body.count, 1);
      assert.equal(listed.body.expenses[0].title, title);
    }
    // Recheck after inserting all records so neighboring months cannot leak.
    for (const [title, date] of fixtures) {
      const listed = await request(app).get('/api/expenses').query({ month: date.slice(0, 7) });
      assert.equal(listed.status, 200);
      assert.equal(listed.body.count, 1);
      assert.equal(listed.body.expenses[0].title, title);
    }
  });

  it('rejects malformed month and identifiers', async () => {
    assert.equal((await request(app).get('/api/expenses?month=2026-13')).status, 400);
    assert.equal((await request(app).put('/api/expenses/nope').send({ amount: 20 })).status, 400);
  });
});
