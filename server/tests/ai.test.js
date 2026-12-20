import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createCompletionMock = vi.fn();

vi.mock('groq-sdk', () => {
  return {
    default: class MockGroq {
      constructor() {
        this.chat = {
          completions: {
            create: createCompletionMock,
          },
        };
      }
    },
  };
});

import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { Budget } from '../src/models/Budget.js';
import { Transaction } from '../src/models/Transaction.js';
import { registerAndGetAgent } from './helpers.js';

describe('Groq GenAI Integration API', () => {
  beforeEach(() => {
    env.groqApiKey = 'gsk_test_mock_key';
    delete process.env.ENABLE_AI_RATE_LIMIT_TEST;
    createCompletionMock.mockReset();
  });

  afterEach(() => {
    delete process.env.ENABLE_AI_RATE_LIMIT_TEST;
  });

  it('rejects unauthenticated requests to all AI endpoints with 401', async () => {
    expect((await request(app).post('/api/ai/chat').send({ question: 'Analyze spending' })).status).toBe(401);
    expect((await request(app).get('/api/ai/monthly-report')).status).toBe(401);
    expect((await request(app).get('/api/ai/budget-suggestions')).status).toBe(401);
    expect((await request(app).post('/api/ai/parse-transaction').send({ text: 'Spent 200 on lunch' })).status).toBe(401);
    expect((await request(app).get('/api/ai/spending-insights')).status).toBe(401);
  });

  it('validates chat input and answers using only authenticated user anonymized context', async () => {
    const { agent: user1 } = await registerAndGetAgent({
      name: 'Secret Name One',
      email: 'secret1@example.com',
    });
    const { agent: user2 } = await registerAndGetAgent({
      name: 'Other User Two',
      email: 'other2@example.com',
    });

    await user1.post('/api/transactions').send({
      type: 'expense',
      amount: '6500',
      category: 'Food',
      description: 'Groceries',
      date: '2026-12-10',
      paymentMethod: 'UPI',
    });
    await user2.post('/api/transactions').send({
      type: 'expense',
      amount: '99999',
      category: 'Travel',
      description: 'Private user2 flight',
      date: '2026-12-10',
      paymentMethod: 'Card',
    });

    const invalidRes = await user1.post('/api/ai/chat').send({ question: 'a' });
    expect(invalidRes.status).toBe(400);

    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: 'Observation: You spent ₹6,500 on Food in December 2026.',
          },
        },
      ],
    });

    const res = await user1.post('/api/ai/chat').send({
      question: 'How much did I spend on food?',
      month: 12,
      year: 2026,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.answer).toContain('6,500');
    expect(res.body.data.contextSnapshot.expenses).toBe(6500);

    // Ensure PII and other user data were never sent to Groq
    const sentPayload = JSON.stringify(createCompletionMock.mock.calls[0][0].messages);
    expect(sentPayload).toContain('6500');
    expect(sentPayload).not.toContain('Secret Name One');
    expect(sentPayload).not.toContain('secret1@example.com');
    expect(sentPayload).not.toContain('99999');
    expect(sentPayload).not.toContain('Private user2 flight');
  });

  it('generates structured monthly report and budget advisor recommendations without mutating DB', async () => {
    const { agent } = await registerAndGetAgent();

    await agent.post('/api/transactions').send({
      type: 'income',
      amount: '50000',
      category: 'Salary',
      description: 'Monthly pay',
      date: '2026-12-01',
      paymentMethod: 'Bank',
    });
    await agent.post('/api/transactions').send({
      type: 'expense',
      amount: '6000',
      category: 'Food',
      description: 'Dining',
      date: '2026-12-12',
      paymentMethod: 'UPI',
    });
    await agent.post('/api/budgets').send({
      category: 'Food',
      amount: '5000',
      month: 12,
      year: 2026,
    });

    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              summary: 'In December 2026, income was ₹50,000 and expenses were ₹6,000.',
              positiveHabits: ['Positive net cash flow of ₹44,000.'],
              attentionAreas: ['Food spending exceeded the ₹5,000 budget by ₹1,000.'],
              recommendations: ['Consider capping dining out to stay under ₹5,000.'],
            }),
          },
        },
      ],
    });

    const reportRes = await agent.get('/api/ai/monthly-report?month=12&year=2026');
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.metrics.income).toBe(50000);
    expect(reportRes.body.data.metrics.expenses).toBe(6000);
    expect(reportRes.body.data.report.recommendations).toHaveLength(1);

    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              overallAdvice: 'Adjust Food budget or reduce frequent dining expenses.',
              recommendations: [
                {
                  category: 'Food',
                  actionType: 'decrease',
                  currentBudgetRupees: 5000,
                  suggestedBudgetRupees: 4500,
                  potentialMonthlySavingsRupees: 500,
                  reason: 'Food exceeded its monthly limit.',
                },
              ],
            }),
          },
        },
      ],
    });

    const advisorRes = await agent.get('/api/ai/budget-suggestions?month=12&year=2026');
    expect(advisorRes.status).toBe(200);
    expect(advisorRes.body.data.recommendations[0].category).toBe('Food');
    expect(advisorRes.body.data.recommendations[0].existingBudget.limit).toBe(5000);

    // Budget in DB must remain unchanged at 500000 paise
    const budgetsInDb = await Budget.find({});
    expect(budgetsInDb).toHaveLength(1);
    expect(budgetsInDb[0].amountPaise).toBe(500000);
  });

  it('parses natural-language transactions into a draft without saving to MongoDB and rejects invalid AI output', async () => {
    const { agent } = await registerAndGetAgent();

    const emptyTextRes = await agent.post('/api/ai/parse-transaction').send({ text: 'hi' });
    expect(emptyTextRes.status).toBe(400);

    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              type: 'expense',
              amount: 450,
              category: 'Food',
              description: 'Dinner',
              paymentMethod: 'UPI',
              date: '2026-12-18',
              notes: '',
            }),
          },
        },
      ],
    });

    const parseRes = await agent.post('/api/ai/parse-transaction').send({
      text: 'I spent 450 rupees on dinner through UPI yesterday.',
    });
    expect(parseRes.status).toBe(200);
    expect(parseRes.body.data.requiresConfirmation).toBe(true);
    expect(parseRes.body.data.draft).toMatchObject({
      type: 'expense',
      amount: 450,
      category: 'Food',
      paymentMethod: 'UPI',
      date: '2026-12-18',
    });

    // Must not auto-insert transaction
    expect(await Transaction.countDocuments({})).toBe(0);

    // Malformed / invalid schema JSON from AI must be rejected with 502
    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              type: 'expense',
              amount: 450,
              category: 'UnsupportedCategory',
              description: 'Bad',
              paymentMethod: 'UPI',
              date: '2026-12-18',
            }),
          },
        },
      ],
    });

    const badAiRes = await agent.post('/api/ai/parse-transaction').send({
      text: 'Spent 450 on something',
    });
    expect(badAiRes.status).toBe(502);
    expect(badAiRes.body.error.code).toBe('AI_INVALID_RESPONSE');
  });

  it('detects backend spending anomalies and handles Groq provider failures cleanly', async () => {
    const { agent } = await registerAndGetAgent();

    await agent.post('/api/transactions').send({
      type: 'expense',
      amount: '4000',
      category: 'Shopping',
      description: 'Clothes',
      date: '2026-12-15',
      paymentMethod: 'Card',
    });
    await agent.post('/api/budgets').send({
      category: 'Shopping',
      amount: '3000',
      month: 12,
      year: 2026,
    });

    createCompletionMock.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              headline: 'Shopping exceeded its monthly budget.',
              insights: [
                {
                  title: 'Shopping Budget Exceeded',
                  category: 'Shopping',
                  severity: 'critical',
                  explanation: 'Shopping spend of ₹4,000 exceeded the ₹3,000 budget.',
                  suggestedAction: 'Pause non-essential shopping for the rest of the month.',
                },
              ],
            }),
          },
        },
      ],
    });

    const insightsRes = await agent.get('/api/ai/spending-insights?month=12&year=2026');
    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.data.anomalies.length).toBeGreaterThan(0);
    expect(insightsRes.body.data.insights[0].verifiedMetric).toContain('133.3%');

    // Groq provider error -> controlled 503
    createCompletionMock.mockRejectedValueOnce(new Error('Network timeout'));
    const failRes = await agent.get('/api/ai/spending-insights?month=12&year=2026');
    expect(failRes.status).toBe(503);
    expect(failRes.body.error.code).toBe('AI_UNAVAILABLE');
  });

  it('enforces per-user AI rate limiting (429)', async () => {
    const { agent } = await registerAndGetAgent();
    process.env.ENABLE_AI_RATE_LIMIT_TEST = 'true';

    createCompletionMock.mockResolvedValue({
      choices: [{ message: { content: 'Answer from AI.' } }],
    });

    for (let i = 0; i < 3; i += 1) {
      const ok = await agent.post('/api/ai/chat').send({ question: `Question ${i + 1}` });
      expect(ok.status).toBe(200);
    }

    const limited = await agent.post('/api/ai/chat').send({ question: 'Question 4' });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});
