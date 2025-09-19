import { db } from '../db';
import { analysisInsightsTable } from '../db/schema';
import { type UpdateAnalysisInsightInput, type AnalysisInsight } from '../schema';
import { eq } from 'drizzle-orm';

export const updateAnalysisInsight = async (input: UpdateAnalysisInsightInput): Promise<AnalysisInsight> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.title !== undefined) {
      updateData.title = input.title;
    }
    
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    
    if (input.content !== undefined) {
      updateData.content = input.content;
    }
    
    if (input.price !== undefined) {
      updateData.price = input.price.toString(); // Convert number to string for numeric column
    }
    
    if (input.is_premium !== undefined) {
      updateData.is_premium = input.is_premium;
    }

    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update the analysis insight
    const result = await db.update(analysisInsightsTable)
      .set(updateData)
      .where(eq(analysisInsightsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Analysis insight with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const insight = result[0];
    return {
      ...insight,
      price: parseFloat(insight.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Analysis insight update failed:', error);
    throw error;
  }
};