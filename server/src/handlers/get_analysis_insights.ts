import { db } from '../db';
import { analysisInsightsTable } from '../db/schema';
import { type AnalysisInsight, type AnalysisInsightFilter } from '../schema';
import { eq, and, gte, lte, SQL } from 'drizzle-orm';

export async function getAnalysisInsights(filter?: AnalysisInsightFilter): Promise<AnalysisInsight[]> {
  try {
    const conditions: SQL<unknown>[] = [];
    
    if (filter?.analysis_type) {
      conditions.push(eq(analysisInsightsTable.analysis_type, filter.analysis_type));
    }
    
    if (filter?.pokemon_id !== undefined) {
      conditions.push(eq(analysisInsightsTable.pokemon_id, filter.pokemon_id));
    }
    
    if (filter?.is_premium !== undefined) {
      conditions.push(eq(analysisInsightsTable.is_premium, filter.is_premium));
    }
    
    if (filter?.min_price !== undefined) {
      conditions.push(gte(analysisInsightsTable.price, filter.min_price.toString()));
    }
    
    if (filter?.max_price !== undefined) {
      conditions.push(lte(analysisInsightsTable.price, filter.max_price.toString()));
    }
    
    if (filter?.created_by !== undefined) {
      conditions.push(eq(analysisInsightsTable.created_by, filter.created_by));
    }
    
    const results = conditions.length > 0
      ? await db.select().from(analysisInsightsTable).where(and(...conditions)).execute()
      : await db.select().from(analysisInsightsTable).execute();
    
    // Convert numeric fields back to numbers
    return results.map(insight => ({
      ...insight,
      price: parseFloat(insight.price)
    }));
  } catch (error) {
    console.error('Get analysis insights failed:', error);
    throw error;
  }
}

export async function getAnalysisInsightById(id: number): Promise<AnalysisInsight | null> {
  try {
    const results = await db.select()
      .from(analysisInsightsTable)
      .where(eq(analysisInsightsTable.id, id))
      .execute();
    
    if (results.length === 0) {
      return null;
    }
    
    const insight = results[0];
    return {
      ...insight,
      price: parseFloat(insight.price)
    };
  } catch (error) {
    console.error('Get analysis insight by ID failed:', error);
    throw error;
  }
}

export async function getAnalysisInsightsByUser(userId: number): Promise<AnalysisInsight[]> {
  try {
    const results = await db.select()
      .from(analysisInsightsTable)
      .where(eq(analysisInsightsTable.created_by, userId))
      .execute();
    
    // Convert numeric fields back to numbers
    return results.map(insight => ({
      ...insight,
      price: parseFloat(insight.price)
    }));
  } catch (error) {
    console.error('Get analysis insights by user failed:', error);
    throw error;
  }
}