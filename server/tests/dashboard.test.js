import { describe, expect, it } from 'vitest';
import { registerAndGetAgent } from './helpers.js';

describe('Dashboard Summary API', () => {
  it('computes lifetime vs monthly totals, breakdowns, trends, budgets, and enforces user isolation', async () => {
    const { agent: user1 } = await registerAndGetAgent({ email: 'dash1@example.com' });
    const { agent: user2 } = await registerAndGetAgent({ email: 'dash2@example.com' });

    // Previous month (Nov 2026)
    await user1.post('/api/transactions').send({
      type: 'income',
      amount: '40000',
      category: 'Salary',
      description: 'Nov salary',
      date: '2026-11-01',
      paymentMethod: 'Bank',
    });
    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '10000',
      category: 'Bills',
      description: 'Nov rent',
      date: '2026-11-05',
      paymentMethod: 'UPI',
    });

    // Selected month (Dec 2026)
    await user1.post('/api/transactions').send({
      type: 'income',
      amount: '50000',
      category: 'Salary',
      description: 'Dec salary',
      date: '2026-12-01',
      paymentMethod: 'Bank',
    });
    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '12000',
      category: 'Bills',
      description: 'Dec rent',
      date: '2026-12-05',
      paymentMethod: 'Bank',
    });
    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '6500',
      category: 'Food',
      description: 'Monthly groceries',
      date: '2026-12-12',
      paymentMethod: 'UPI',
    });

    await user1.post('/api/budgets').send({
      category: 'Food',
      amount: '10000',
      month: 12,
      year: 2026,
    });

    // Noise from second user
    await user2.post('/api/transactions').send({
      type: 'income',
      amount: '99999',
      category: 'Salary',
      description: 'User 2 salary',
      date: '2026-12-01',
      paymentMethod: 'Bank',
    });

    const res = await user1.get('/api/dashboard/summary?month=12&year=2026');
    expect(res.status).toBe(200);

    const data = res.body.data;
    expect(data.income).toBe(5000000);
    expect(data.expenses).toBe(1850000);
    expect(data.netCashFlow).toBe(3150000);

    // Lifetime: (40000 + 50000) - (10000 + 12000 + 6500) = 61500 INR = 6150000 paise
    expect(data.lifetimeIncome).toBe(9000000);
    expect(data.lifetimeExpenses).toBe(2850000);
    expect(data.lifetimeBalance).toBe(6150000);

    expect(data.expenseBreakdown).toHaveLength(2);
    expect(data.expenseBreakdown[0].category).toBe('Bills');
    expect(data.expenseBreakdown[0].amountPaise).toBe(1200000);

    expect(data.recentTransactions).toHaveLength(3);
    expect(data.monthlyTrend).toHaveLength(6);
    expect(data.monthlyTrend[4]).toMatchObject({ month: 11, year: 2026, income: 4000000, expenses: 1000000 });
    expect(data.monthlyTrend[5]).toMatchObject({ month: 12, year: 2026, income: 5000000, expenses: 1850000 });

    expect(data.budgetOverview).toHaveLength(1);
    expect(data.budgetOverview[0].spentPaise).toBe(650000);
    expect(data.budgetOverview[0].utilizationPercent).toBe(65);
  });

  it('returns zeroed metrics for an empty month', async () => {
    const { agent } = await registerAndGetAgent();
    const res = await agent.get('/api/dashboard/summary?month=1&year=2025');

    expect(res.status).toBe(200);
    expect(res.body.data.income).toBe(0);
    expect(res.body.data.expenses).toBe(0);
    expect(res.body.data.netCashFlow).toBe(0);
    expect(res.body.data.lifetimeBalance).toBe(0);
    expect(res.body.data.expenseBreakdown).toEqual([]);
    expect(res.body.data.recentTransactions).toEqual([]);
    expect(res.body.data.budgetOverview).toEqual([]);
  });
});
