import { after, before, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import Expense from '../models/Expense.js';

const uri = process.env.MONGODB_TEST_URI;
if (!uri) throw new Error('MONGODB_TEST_URI is required to run the real database test.');

const database = 'pennywise_test_' + randomUUID().replaceAll('-', '');
const app = createApp();

before(async () => {
  await mongoose.connect(uri, { dbName: database, serverSelectionTimeoutMS: 8000 });
  await Expense.init();
});

after(async () => {
  // Only the uniquely named test database created by this run is removed.
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === database) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
});

it('persists CRUD data in MongoDB and survives reconnection', async () => {
  assert.equal((await request(app).get('/api/health')).body.database, 'connected');

  const created = await request(app).post('/api/expenses').send({
    title: 'Integration grocery', amount: 123.45, category: 'Food & drink',
    date: '2026-07-14', note: 'DB persistence test',
  });
  assert.equal(created.status, 201);
  const id = created.body.expense._id;
  assert.equal((await Expense.findById(id).lean()).amount, 123.45);

  // Reconnect to prove this is not an in-memory API model stub.
  await mongoose.disconnect();
  await mongoose.connect(uri, { dbName: database, serverSelectionTimeoutMS: 8000 });

  const listed = await request(app).get('/api/expenses').query({
    month: '2026-07', category: 'Food & drink', q: 'grocery',
  });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.count, 1);
  assert.equal(listed.body.expenses[0]._id, id);
  assert.equal((await request(app).get('/api/expenses?month=2026-08')).body.count, 0);

  const changed = await request(app).put('/api/expenses/' + id).send({ amount: 234.56 });
  assert.equal(changed.status, 200);
  const stored = await Expense.findById(id).lean();
  assert.equal(stored.amount, 234.56);
  assert.equal(stored.note, 'DB persistence test');
  assert.equal(stored.title, 'Integration grocery');
  assert.equal(stored.category, 'Food & drink');
  assert.equal(stored.date.toISOString(), '2026-07-14T00:00:00.000Z');

  const moved = await request(app).put('/api/expenses/' + id).send({ date: '2026-08-01' });
  assert.equal(moved.status, 200);
  assert.equal((await request(app).get('/api/expenses?month=2026-07')).body.count, 0);
  const nextMonth = await request(app).get('/api/expenses?month=2026-08');
  assert.equal(nextMonth.status, 200);
  assert.equal(nextMonth.body.count, 1);
  assert.equal(nextMonth.body.expenses[0]._id, id);
  assert.equal(nextMonth.body.expenses[0].note, 'DB persistence test');


  assert.equal((await request(app).delete('/api/expenses/' + id)).status, 204);
  assert.equal(await Expense.findById(id), null);
  assert.equal((await request(app).delete('/api/expenses/' + id)).status, 404);
});
