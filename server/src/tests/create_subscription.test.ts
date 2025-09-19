import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { subscriptionsTable, usersTable, analysisInsightsTable } from '../db/schema';
import { type CreateSubscriptionInput } from '../schema';
import { createSubscription } from '../handlers/create_subscription';
import { eq, and } from 'drizzle-orm';

describe('createSubscription', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testInsightId: number;

  beforeEach(async () => {
    // Create test user
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com'
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create test analysis insight
    const insightResult = await db.insert(analysisInsightsTable)
      .values({
        title: 'Test Analysis',
        description: 'A test analysis insight',
        analysis_type: 'battle_performance',
        pokemon_id: null,
        content: '{"data": "test"}',
        price: '9.99',
        created_by: testUserId,
        is_premium: true
      })
      .returning()
      .execute();
    testInsightId = insightResult[0].id;
  });

  const testInput: CreateSubscriptionInput = {
    user_id: 0, // Will be set in tests
    insight_id: 0 // Will be set in tests
  };

  it('should create a subscription successfully', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    const result = await createSubscription(input);

    expect(result.user_id).toEqual(testUserId);
    expect(result.insight_id).toEqual(testInsightId);
    expect(result.status).toEqual('active');
    expect(result.id).toBeDefined();
    expect(result.subscribed_at).toBeInstanceOf(Date);
    expect(result.expires_at).toBeNull();
  });

  it('should save subscription to database', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    const result = await createSubscription(input);

    const subscriptions = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.id, result.id))
      .execute();

    expect(subscriptions).toHaveLength(1);
    expect(subscriptions[0].user_id).toEqual(testUserId);
    expect(subscriptions[0].insight_id).toEqual(testInsightId);
    expect(subscriptions[0].status).toEqual('active');
    expect(subscriptions[0].subscribed_at).toBeInstanceOf(Date);
  });

  it('should throw error when user does not exist', async () => {
    const input = {
      ...testInput,
      user_id: 999999, // Non-existent user ID
      insight_id: testInsightId
    };

    expect(createSubscription(input)).rejects.toThrow(/User with id 999999 not found/i);
  });

  it('should throw error when analysis insight does not exist', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: 999999 // Non-existent insight ID
    };

    expect(createSubscription(input)).rejects.toThrow(/Analysis insight with id 999999 not found/i);
  });

  it('should throw error when user already has active subscription', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    // Create first subscription
    await createSubscription(input);

    // Try to create duplicate subscription
    expect(createSubscription(input)).rejects.toThrow(/User already has an active subscription to this insight/i);
  });

  it('should allow subscription if existing subscription is not active', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    // Create first subscription
    const firstSubscription = await createSubscription(input);

    // Update first subscription to inactive
    await db.update(subscriptionsTable)
      .set({ status: 'expired' })
      .where(eq(subscriptionsTable.id, firstSubscription.id))
      .execute();

    // Should be able to create new subscription
    const result = await createSubscription(input);

    expect(result.status).toEqual('active');
    expect(result.id).not.toEqual(firstSubscription.id);
  });

  it('should handle multiple users subscribing to same insight', async () => {
    // Create second user
    const secondUserResult = await db.insert(usersTable)
      .values({
        username: 'testuser2',
        email: 'test2@example.com'
      })
      .returning()
      .execute();
    const secondUserId = secondUserResult[0].id;

    const input1 = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    const input2 = {
      ...testInput,
      user_id: secondUserId,
      insight_id: testInsightId
    };

    // Both users should be able to subscribe to the same insight
    const result1 = await createSubscription(input1);
    const result2 = await createSubscription(input2);

    expect(result1.user_id).toEqual(testUserId);
    expect(result2.user_id).toEqual(secondUserId);
    expect(result1.insight_id).toEqual(testInsightId);
    expect(result2.insight_id).toEqual(testInsightId);
    expect(result1.id).not.toEqual(result2.id);
  });

  it('should verify subscription exists in database with correct relationships', async () => {
    const input = {
      ...testInput,
      user_id: testUserId,
      insight_id: testInsightId
    };

    const result = await createSubscription(input);

    // Verify subscription exists with proper foreign key relationships
    const subscriptionWithJoin = await db.select()
      .from(subscriptionsTable)
      .innerJoin(usersTable, eq(subscriptionsTable.user_id, usersTable.id))
      .innerJoin(analysisInsightsTable, eq(subscriptionsTable.insight_id, analysisInsightsTable.id))
      .where(eq(subscriptionsTable.id, result.id))
      .execute();

    expect(subscriptionWithJoin).toHaveLength(1);
    expect(subscriptionWithJoin[0].users.username).toEqual('testuser');
    expect(subscriptionWithJoin[0].analysis_insights.title).toEqual('Test Analysis');
    expect(subscriptionWithJoin[0].subscriptions.status).toEqual('active');
  });
});