import { db } from '../db';
import { analysisInsightsTable, usersTable, pokemonTable } from '../db/schema';
import { type CreateAnalysisInsightInput, type AnalysisInsight } from '../schema';
import { eq } from 'drizzle-orm';

export const createAnalysisInsight = async (input: CreateAnalysisInsightInput): Promise<AnalysisInsight> => {
  try {
    // Verify that the creating user exists
    const user = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, input.created_by))
      .execute();

    if (user.length === 0) {
      throw new Error(`User with id ${input.created_by} not found`);
    }

    // If pokemon_id is provided, verify that the Pokemon exists
    if (input.pokemon_id !== null) {
      const pokemon = await db.select()
        .from(pokemonTable)
        .where(eq(pokemonTable.id, input.pokemon_id))
        .execute();

      if (pokemon.length === 0) {
        throw new Error(`Pokemon with id ${input.pokemon_id} not found`);
      }
    }

    // Insert analysis insight record
    const result = await db.insert(analysisInsightsTable)
      .values({
        title: input.title,
        description: input.description,
        analysis_type: input.analysis_type,
        pokemon_id: input.pokemon_id,
        content: input.content,
        price: input.price.toString(), // Convert number to string for numeric column
        created_by: input.created_by,
        is_premium: input.is_premium
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const insight = result[0];
    return {
      ...insight,
      price: parseFloat(insight.price) // Convert string back to number
    };
  } catch (error) {
    console.error('Analysis insight creation failed:', error);
    throw error;
  }
};