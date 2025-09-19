import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, analysisInsightsTable, subscriptionsTable } from '../db/schema';
import { getSubscriptionsByUser, getSubscriptionsByInsight, getSubscriptionById } from '../handlers/get_subscriptions';
import { type CreateUserInput, type CreateAnalysisInsightInput, type CreateSubscriptionInput } from '../schema';

// Test data
const testUser: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com'
};

const testUser2: CreateUserInput = {
  username: 'testuser2',
  email: 'test2@example.com'
};

const testInsight: CreateAnalysisInsightInput = {
  title: 'Test Analysis',
  description: 'A test analysis insight',
  analysis_type: 'battle_performance',
  pokemon_id: null,
  content: '{"data": "test"}',
  price: 9.99,
  created_by: 1, // Will be set to actual user ID
  is_premium: true
};

const testInsight2: CreateAnalysisInsightInput = {
  title: 'Test Analysis 2',
  description: 'Another test analysis insight',
  analysis_type: 'stat_analysis',
  pokemon_id: null,
  content: '{"data": "test2"}',
  price: 19.99,
  created_by: 1, // Will be set to actual user ID
  is_premium: false
};

describe('getSubscriptions handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getSubscriptionsByUser', () => {
    it('should return subscriptions for a specific user', async () => {
      // Create prerequisite data
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId = userResult[0].id;

      const insightResult = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight,
          created_by: userId,
          price: testInsight.price.toString()
        })
        .returning()
        .execute();
      const insightId = insightResult[0].id;

      const insightResult2 = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight2,
          created_by: userId,
          price: testInsight2.price.toString()
        })
        .returning()
        .execute();
      const insightId2 = insightResult2[0].id;

      // Create subscriptions
      const subscription1 = await db.insert(subscriptionsTable)
        .values({
          user_id: userId,
          insight_id: insightId,
          status: 'active'
        })
        .returning()
        .execute();

      const subscription2 = await db.insert(subscriptionsTable)
        .values({
          user_id: userId,
          insight_id: insightId2,
          status: 'expired'
        })
        .returning()
        .execute();

      // Test the handler
      const result = await getSubscriptionsByUser(userId);

      expect(result).toHaveLength(2);
      expect(result[0].user_id).toBe(userId);
      expect(result[1].user_id).toBe(userId);
      expect(result[0].id).toBeDefined();
      expect(result[0].subscribed_at).toBeInstanceOf(Date);
      
      // Verify both subscriptions are returned
      const subscriptionIds = result.map(sub => sub.id);
      expect(subscriptionIds).toContain(subscription1[0].id);
      expect(subscriptionIds).toContain(subscription2[0].id);
    });

    it('should return empty array for user with no subscriptions', async () => {
      // Create user but no subscriptions
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId = userResult[0].id;

      const result = await getSubscriptionsByUser(userId);

      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array for non-existent user', async () => {
      const result = await getSubscriptionsByUser(999);

      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getSubscriptionsByInsight', () => {
    it('should return subscriptions for a specific insight', async () => {
      // Create prerequisite data
      const userResult1 = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId1 = userResult1[0].id;

      const userResult2 = await db.insert(usersTable)
        .values(testUser2)
        .returning()
        .execute();
      const userId2 = userResult2[0].id;

      const insightResult = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight,
          created_by: userId1,
          price: testInsight.price.toString()
        })
        .returning()
        .execute();
      const insightId = insightResult[0].id;

      // Create multiple subscriptions for the same insight
      const subscription1 = await db.insert(subscriptionsTable)
        .values({
          user_id: userId1,
          insight_id: insightId,
          status: 'active'
        })
        .returning()
        .execute();

      const subscription2 = await db.insert(subscriptionsTable)
        .values({
          user_id: userId2,
          insight_id: insightId,
          status: 'inactive'
        })
        .returning()
        .execute();

      // Test the handler
      const result = await getSubscriptionsByInsight(insightId);

      expect(result).toHaveLength(2);
      expect(result[0].insight_id).toBe(insightId);
      expect(result[1].insight_id).toBe(insightId);
      expect(result[0].id).toBeDefined();
      expect(result[0].subscribed_at).toBeInstanceOf(Date);

      // Verify both subscriptions are returned
      const subscriptionIds = result.map(sub => sub.id);
      expect(subscriptionIds).toContain(subscription1[0].id);
      expect(subscriptionIds).toContain(subscription2[0].id);

      // Verify different users subscribed
      const userIds = result.map(sub => sub.user_id);
      expect(userIds).toContain(userId1);
      expect(userIds).toContain(userId2);
    });

    it('should return empty array for insight with no subscriptions', async () => {
      // Create insight but no subscriptions
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId = userResult[0].id;

      const insightResult = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight,
          created_by: userId,
          price: testInsight.price.toString()
        })
        .returning()
        .execute();
      const insightId = insightResult[0].id;

      const result = await getSubscriptionsByInsight(insightId);

      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return empty array for non-existent insight', async () => {
      const result = await getSubscriptionsByInsight(999);

      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getSubscriptionById', () => {
    it('should return a specific subscription by ID', async () => {
      // Create prerequisite data
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId = userResult[0].id;

      const insightResult = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight,
          created_by: userId,
          price: testInsight.price.toString()
        })
        .returning()
        .execute();
      const insightId = insightResult[0].id;

      const subscriptionResult = await db.insert(subscriptionsTable)
        .values({
          user_id: userId,
          insight_id: insightId,
          status: 'active',
          expires_at: new Date('2024-12-31')
        })
        .returning()
        .execute();
      const subscriptionId = subscriptionResult[0].id;

      // Test the handler
      const result = await getSubscriptionById(subscriptionId);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(subscriptionId);
      expect(result!.user_id).toBe(userId);
      expect(result!.insight_id).toBe(insightId);
      expect(result!.status).toBe('active');
      expect(result!.subscribed_at).toBeInstanceOf(Date);
      expect(result!.expires_at).toBeInstanceOf(Date);
    });

    it('should return null for non-existent subscription ID', async () => {
      const result = await getSubscriptionById(999);

      expect(result).toBeNull();
    });

    it('should handle subscription with null expires_at', async () => {
      // Create prerequisite data
      const userResult = await db.insert(usersTable)
        .values(testUser)
        .returning()
        .execute();
      const userId = userResult[0].id;

      const insightResult = await db.insert(analysisInsightsTable)
        .values({
          ...testInsight,
          created_by: userId,
          price: testInsight.price.toString()
        })
        .returning()
        .execute();
      const insightId = insightResult[0].id;

      const subscriptionResult = await db.insert(subscriptionsTable)
        .values({
          user_id: userId,
          insight_id: insightId,
          status: 'active',
          expires_at: null // Permanent subscription
        })
        .returning()
        .execute();
      const subscriptionId = subscriptionResult[0].id;

      // Test the handler
      const result = await getSubscriptionById(subscriptionId);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(subscriptionId);
      expect(result!.expires_at).toBeNull();
    });
  });
});