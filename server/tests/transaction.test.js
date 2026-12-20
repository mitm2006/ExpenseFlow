import { describe, expect, it } from 'vitest';
import { registerAndGetAgent } from './helpers.js';

describe('Transaction API', () => {
  it('creates valid expense and income transactions converting rupees to integer paise', async () => {
    const { agent } = await registerAndGetAgent();

    const expenseRes = await agent.post('/api/transactions').send({
      type: 'expense',
      amount: '1250.50',
      category: 'Food',
      description: 'Team lunch',
      date: '2026-12-19',
      paymentMethod: 'UPI',
      notes: 'Lunch at cafe',
    });

    expect(expenseRes.status).toBe(201);
    expect(expenseRes.body.data.transaction.amountPaise).toBe(125050);

    const incomeRes = await agent.post('/api/transactions').send({
      type: 'income',
      amount: '50000',
      category: 'Salary',
      description: 'December salary',
      date: '2026-12-01',
      paymentMethod: 'Bank',
    });

    expect(incomeRes.status).toBe(201);
    expect(incomeRes.body.data.transaction.amountPaise).toBe(5000000);
  });

  it('rejects zero, negative, excessive-precision amounts, invalid dates, and mismatched categories', async () => {
    const { agent } = await registerAndGetAgent();

    const base = {
      type: 'expense',
      amount: '100',
      category: 'Food',
      description: 'Valid',
      date: '2026-12-19',
      paymentMethod: 'UPI',
    };

    expect((await agent.post('/api/transactions').send({ ...base, amount: '0' })).status).toBe(400);
    expect((await agent.post('/api/transactions').send({ ...base, amount: '-50' })).status).toBe(400);
    expect((await agent.post('/api/transactions').send({ ...base, amount: '10.123' })).status).toBe(400);
    expect((await agent.post('/api/transactions').send({ ...base, category: 'Salary' })).status).toBe(400);
    expect((await agent.post('/api/transactions').send({ ...base, category: 'Crypto' })).status).toBe(400);
    expect((await agent.post('/api/transactions').send({ ...base, date: '2026-02-30' })).status).toBe(400);
  });

  it('lists, filters, searches, sorts, and paginates transactions', async () => {
    const { agent } = await registerAndGetAgent();

    const samples = [
      { type: 'expense', amount: '250', category: 'Food', description: 'Coffee and snacks', date: '2026-12-05', paymentMethod: 'UPI' },
      { type: 'expense', amount: '1500', category: 'Transport', description: 'Airport cab', date: '2026-12-10', paymentMethod: 'Card' },
      { type: 'income', amount: '10000', category: 'Freelance', description: 'Design sprint', date: '2026-12-15', paymentMethod: 'Bank' },
      { type: 'expense', amount: '800', category: 'Food', description: 'Dinner with friends', date: '2026-11-20', paymentMethod: 'Cash' },
    ];

    for (const item of samples) {
      await agent.post('/api/transactions').send(item);
    }

    const decFoodRes = await agent.get('/api/transactions?type=expense&category=Food&month=12&year=2026');
    expect(decFoodRes.status).toBe(200);
    expect(decFoodRes.body.data.transactions).toHaveLength(1);
    expect(decFoodRes.body.data.transactions[0].description).toBe('Coffee and snacks');

    const searchRes = await agent.get('/api/transactions?search=airport');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.transactions).toHaveLength(1);
    expect(searchRes.body.data.transactions[0].category).toBe('Transport');

    const page1 = await agent.get('/api/transactions?page=1&limit=2&sortBy=amountPaise&sortOrder=desc');
    expect(page1.status).toBe(200);
    expect(page1.body.data.transactions).toHaveLength(2);
    expect(page1.body.data.transactions[0].amountPaise).toBe(1000000);
    expect(page1.body.data.pagination.total).toBe(4);
    expect(page1.body.data.pagination.totalPages).toBe(2);
  });

  it('updates and deletes transactions while enforcing cross-user isolation', async () => {
    const { agent: user1 } = await registerAndGetAgent({ email: 'u1@example.com' });
    const { agent: user2 } = await registerAndGetAgent({ email: 'u2@example.com' });

    const created = await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '500',
      category: 'Food',
      description: 'Groceries',
      date: '2026-12-18',
      paymentMethod: 'UPI',
    });

    const txId = created.body.data.transaction.id;

    // Cross-user isolation must return 404
    expect((await user2.get(`/api/transactions/${txId}`)).status).toBe(404);
    expect((await user2.patch(`/api/transactions/${txId}`).send({ description: 'Hacked' })).status).toBe(404);
    expect((await user2.delete(`/api/transactions/${txId}`)).status).toBe(404);

    // Owner cannot change type without compatible category
    const badPatch = await user1.patch(`/api/transactions/${txId}`).send({ type: 'income' });
    expect(badPatch.status).toBe(400);

    const okPatch = await user1.patch(`/api/transactions/${txId}`).send({
      amount: '650.25',
      description: 'Weekly groceries',
    });
    expect(okPatch.status).toBe(200);
    expect(okPatch.body.data.transaction.amountPaise).toBe(65025);
    expect(okPatch.body.data.transaction.description).toBe('Weekly groceries');

    const deleteRes = await user1.delete(`/api/transactions/${txId}`);
    expect(deleteRes.status).toBe(200);
    expect((await user1.get(`/api/transactions/${txId}`)).status).toBe(404);
  });
});
