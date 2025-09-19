import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, analysisInsightsTable, subscriptionsTable } from '../db/schema';
import { type UpdateSubscriptionStatusInput } from '../schema';
import { updateSubscriptionStatus } from '../handlers/update_subscription_status';
import { eq } from 'drizzle-orm';

// Test setup helper - creates prerequisite data
const setupTestData = async () => {
  // Create test user
  const userResult = await db.insert(usersTable)
    .values({
      username: 'testuser',
      email: 'test@example.com'
    })
    .returning()
    .execute();

  // Create test analysis insight
  const insightResult = await db.insert(analysisInsightsTable)
    .values({
      title: 'Test Insight',
      description: 'A test insight',
      analysis_type: 'battle_performance',
      pokemon_id: null,
      content: JSON.stringify({ data: 'test' }),
      price: '9.99',
      created_by: userResult[0].id,
      is_premium: false
    })
    .returning()
    .execute();

  // Create test subscription
  const subscriptionResult = await db.insert(subscriptionsTable)
    .values({
      user_id: userResult[0].id,
      insight_id: insightResult[0].id,
      status: 'active'
    })
    .returning()
    .execute();

  return {
    user: userResult[0],
    insight: insightResult[0],
    subscription: subscriptionResult[0]
  };
};

describe('updateSubscriptionStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update subscription status to cancelled', async () => {
    const testData = await setupTestData();
    
    const input: UpdateSubscriptionStatusInput = {
      id: testData.subscription.id,
      status: 'cancelled'
    };

    const result = await updateSubscriptionStatus(input);

    expect(result.id).toEqual(testData.subscription.id);
    expect(result.status).toEqual('cancelled');
    expect(result.user_id).toEqual(testData.user.id);
    expect(result.insight_id).toEqual(testData.insight.id);
    expect(result.subscribed_at).toBeInstanceOf(Date);
  });

  it('should update subscription status to expired and set expires_at', async () => {
    const testData = await setupTestData();
    
    const input: UpdateSubscriptionStatusInput = {
      id: testData.subscription.id,
      status: 'expired'
    };

    const beforeUpdate = new Date();
    const result = await updateSubscriptionStatus(input);
    const afterUpdate = new Date();

    expect(result.id).toEqual(testData.subscription.id);
    expect(result.status).toEqual('expired');
    expect(result.expires_at).toBeInstanceOf(Date);
    expect(result.expires_at!.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
    expect(result.expires_at!.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
  });

  it('should update subscription status to inactive', async () => {
    const testData = await setupTestData();
    
    const input: UpdateSubscriptionStatusInput = {
      id: testData.subscription.id,
      status: 'inactive'
    };

    const result = await updateSubscriptionStatus(input);

    expect(result.id).toEqual(testData.subscription.id);
    expect(result.status).toEqual('inactive');
    expect(result.user_id).toEqual(testData.user.id);
    expect(result.insight_id).toEqual(testData.insight.id);
  });

  it('should reactivate subscription by setting status to active', async () => {
    const testData = await setupTestData();
    
    // First cancel the subscription
    await updateSubscriptionStatus({
      id: testData.subscription.id,
      status: 'cancelled'
    });

    // Then reactivate it
    const input: UpdateSubscriptionStatusInput = {
      id: testData.subscription.id,
      status: 'active'
    };

    const result = await updateSubscriptionStatus(input);

    expect(result.id).toEqual(testData.subscription.id);
    expect(result.status).toEqual('active');
    expect(result.user_id).toEqual(testData.user.id);
    expect(result.insight_id).toEqual(testData.insight.id);
  });

  it('should save updated status to database', async () => {
    const testData = await setupTestData();
    
    const input: UpdateSubscriptionStatusInput = {
      id: testData.subscription.id,
      status: 'cancelled'
    };

    await updateSubscriptionStatus(input);

    // Verify the change was persisted
    const subscriptions = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.id, testData.subscription.id))
      .execute();

    expect(subscriptions).toHaveLength(1);
    expect(subscriptions[0].status).toEqual('cancelled');
  });

  it('should throw error when subscription does not exist', async () => {
    const input: UpdateSubscriptionStatusInput = {
      id: 999,
      status: 'cancelled'
    };

    expect(updateSubscriptionStatus(input)).rejects.toThrow(/subscription with id 999 not found/i);
  });

  it('should handle all subscription statuses', async () => {
    const testData = await setupTestData();
    const statuses = ['active', 'inactive', 'expired', 'cancelled'] as const;

    for (const status of statuses) {
      const input: UpdateSubscriptionStatusInput = {
        id: testData.subscription.id,
        status
      };

      const result = await updateSubscriptionStatus(input);
      expect(result.status).toEqual(status);

      // Verify expires_at is set only for expired status
      if (status === 'expired') {
        expect(result.expires_at).toBeInstanceOf(Date);
      }
    }
  });
});