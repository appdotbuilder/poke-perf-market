import { db } from '../db';
import { subscriptionsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Subscription } from '../schema';

export async function getSubscriptionsByUser(userId: number): Promise<Subscription[]> {
  try {
    const results = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.user_id, userId))
      .execute();

    return results;
  } catch (error) {
    console.error('Get subscriptions by user failed:', error);
    throw error;
  }
}

export async function getSubscriptionsByInsight(insightId: number): Promise<Subscription[]> {
  try {
    const results = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.insight_id, insightId))
      .execute();

    return results;
  } catch (error) {
    console.error('Get subscriptions by insight failed:', error);
    throw error;
  }
}

export async function getSubscriptionById(id: number): Promise<Subscription | null> {
  try {
    const results = await db.select()
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.id, id))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Get subscription by ID failed:', error);
    throw error;
  }
}