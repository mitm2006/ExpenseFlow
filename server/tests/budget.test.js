import { describe, expect, it } from 'vitest';
import { registerAndGetAgent } from './helpers.js';

describe('Budget API', () => {
  it('creates, updates, deletes budgets and enforces uniqueness and validation', async () => {
    const { agent } = await registerAndGetAgent();

    const createRes = await agent.post('/api/budgets').send({
      category: 'Food',
      amount: '5000',
      month: 12,
      year: 2026,
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.budget.amountPaise).toBe(500000);
    const budgetId = createRes.body.data.budget.id;

    const dupRes = await agent.post('/api/budgets').send({
      category: 'Food',
      amount: '6000',
      month: 12,
      year: 2026,
    });
    expect(dupRes.status).toBe(409);

    expect((await agent.post('/api/budgets').send({ category: 'Food', amount: '0', month: 12, year: 2026 })).status).toBe(400);
    expect((await agent.post('/api/budgets').send({ category: 'Salary', amount: '1000', month: 12, year: 2026 })).status).toBe(400);
    expect((await agent.post('/api/budgets').send({ category: 'Transport', amount: '1000', month: 13, year: 2026 })).status).toBe(400);

    const updateRes = await agent.patch(`/api/budgets/${budgetId}`).send({ amount: '5500' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.budget.amountPaise).toBe(550000);

    const delRes = await agent.delete(`/api/budgets/${budgetId}`);
    expect(delRes.status).toBe(200);
  });

  it('calculates utilization strictly from the owner expense transactions for that month', async () => {
    const { agent: user1 } = await registerAndGetAgent({ email: 'b1@example.com' });
    const { agent: user2 } = await registerAndGetAgent({ email: 'b2@example.com' });

    await user1.post('/api/budgets').send({ category: 'Food', amount: '5000', month: 12, year: 2026 });
    await user1.post('/api/budgets').send({ category: 'Shopping', amount: '3000', month: 12, year: 2026 });

    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '3200',
      category: 'Food',
      description: 'Groceries',
      date: '2026-12-10',
      paymentMethod: 'UPI',
    });
    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '3200',
      category: 'Shopping',
      description: 'Winter jacket',
      date: '2026-12-12',
      paymentMethod: 'Card',
    });
    // Income or other month/user must not affect Food/Shopping spend
    await user1.post('/api/transactions').send({
      type: 'income',
      amount: '4000',
      category: 'Other',
      description: 'Refund',
      date: '2026-12-14',
      paymentMethod: 'Bank',
    });
    await user2.post('/api/transactions').send({
      type: 'expense',
      amount: '2000',
      category: 'Food',
      description: 'Other user food',
      date: '2026-12-15',
      paymentMethod: 'Cash',
    });

    const listRes = await user1.get('/api/budgets?month=12&year=2026');
    expect(listRes.status).toBe(200);

    const foodBudget = listRes.body.data.budgets.find((b) => b.category === 'Food');
    const shoppingBudget = listRes.body.data.budgets.find((b) => b.category === 'Shopping');

    expect(foodBudget.spentPaise).toBe(320000);
    expect(foodBudget.remainingPaise).toBe(180000);
    expect(foodBudget.utilizationPercent).toBe(64);
    expect(foodBudget.status).toBe('normal');

    expect(shoppingBudget.spentPaise).toBe(320000);
    expect(shoppingBudget.remainingPaise).toBe(-20000);
    expect(shoppingBudget.utilizationPercent).toBe(106.7);
    expect(shoppingBudget.status).toBe('exceeded');
  });
});
