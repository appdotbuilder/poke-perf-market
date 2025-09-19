import { db } from '../db';
import { subscriptionsTable, usersTable, analysisInsightsTable } from '../db/schema';
import { type CreateSubscriptionInput, type Subscription } from '../schema';
import { eq, and } from 'drizzle-orm';

export const createSubscription = async (input: CreateSubscriptionInput): Promise<Subscription> => {
  try {
    // Verify that the user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.user_id))
      .execute();

    if (user.length === 0) {
      throw new Error(`User with id ${input.user_id} not found`);
    }

    // Verify that the analysis insight exists
    const insight = await db.select()
      .from(analysisInsightsTable)
      .where(eq(analysisInsightsTable.id, input.insight_id))
      .execute();

    if (insight.length === 0) {
      throw new Error(`Analysis insight with id ${input.insight_id} not found`);
    }

    // Check if user already has an active subscription to this insight
    const existingSubscription = await db.select()
      .from(subscriptionsTable)
      .where(
        and(
          eq(subscriptionsTable.user_id, input.user_id),
          eq(subscriptionsTable.insight_id, input.insight_id),
          eq(subscriptionsTable.status, 'active')
        )
      )
      .execute();

    if (existingSubscription.length > 0) {
      throw new Error(`User already has an active subscription to this insight`);
    }

    // Create the subscription
    const result = await db.insert(subscriptionsTable)
      .values({
        user_id: input.user_id,
        insight_id: input.insight_id,
        status: 'active'
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Subscription creation failed:', error);
    throw error;
  }
};