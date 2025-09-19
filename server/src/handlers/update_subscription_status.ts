import { db } from '../db';
import { subscriptionsTable } from '../db/schema';
import { type UpdateSubscriptionStatusInput, type Subscription } from '../schema';
import { eq } from 'drizzle-orm';

export const updateSubscriptionStatus = async (input: UpdateSubscriptionStatusInput): Promise<Subscription> => {
  try {
    // Update subscription status
    const result = await db.update(subscriptionsTable)
      .set({ 
        status: input.status,
        // Set expires_at to now if status is 'expired', otherwise keep existing value
        ...(input.status === 'expired' && { expires_at: new Date() })
      })
      .where(eq(subscriptionsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Subscription with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Subscription status update failed:', error);
    throw error;
  }
};