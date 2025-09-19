import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, pokemonTable, analysisInsightsTable } from '../db/schema';
import { type UpdateAnalysisInsightInput, type CreateUserInput, type CreatePokemonInput, type CreateAnalysisInsightInput } from '../schema';
import { updateAnalysisInsight } from '../handlers/update_analysis_insight';
import { eq } from 'drizzle-orm';

// Test data setup
const testUser: CreateUserInput = {
  username: 'testuser',
  email: 'test@example.com'
};

const testPokemon: CreatePokemonInput = {
  name: 'Pikachu',
  pokedex_number: 25,
  primary_type: 'electric',
  secondary_type: null,
  base_hp: 35,
  base_attack: 55,
  base_defense: 40,
  base_sp_attack: 50,
  base_sp_defense: 50,
  base_speed: 90
};

const testAnalysisInsight: CreateAnalysisInsightInput = {
  title: 'Original Title',
  description: 'Original description',
  analysis_type: 'stat_analysis',
  pokemon_id: null, // Will be set after creating pokemon
  content: '{"stats": "analysis"}',
  price: 9.99,
  created_by: 0, // Will be set after creating user
  is_premium: false
};

describe('updateAnalysisInsight', () => {
  let userId: number;
  let pokemonId: number;
  let insightId: number;

  beforeEach(async () => {
    await createDB();

    // Create prerequisite user
    const userResult = await db.insert(usersTable)
      .values({
        username: testUser.username,
        email: testUser.email
      })
      .returning()
      .execute();
    userId = userResult[0].id;

    // Create prerequisite pokemon
    const pokemonResult = await db.insert(pokemonTable)
      .values({
        name: testPokemon.name,
        pokedex_number: testPokemon.pokedex_number,
        primary_type: testPokemon.primary_type,
        secondary_type: testPokemon.secondary_type,
        base_hp: testPokemon.base_hp,
        base_attack: testPokemon.base_attack,
        base_defense: testPokemon.base_defense,
        base_sp_attack: testPokemon.base_sp_attack,
        base_sp_defense: testPokemon.base_sp_defense,
        base_speed: testPokemon.base_speed
      })
      .returning()
      .execute();
    pokemonId = pokemonResult[0].id;

    // Create test analysis insight
    const insightResult = await db.insert(analysisInsightsTable)
      .values({
        title: testAnalysisInsight.title,
        description: testAnalysisInsight.description,
        analysis_type: testAnalysisInsight.analysis_type,
        pokemon_id: pokemonId,
        content: testAnalysisInsight.content,
        price: testAnalysisInsight.price.toString(),
        created_by: userId,
        is_premium: testAnalysisInsight.is_premium
      })
      .returning()
      .execute();
    insightId = insightResult[0].id;
  });

  afterEach(resetDB);

  it('should update title only', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      title: 'Updated Title'
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.id).toEqual(insightId);
    expect(result.title).toEqual('Updated Title');
    expect(result.description).toEqual(testAnalysisInsight.description);
    expect(result.analysis_type).toEqual(testAnalysisInsight.analysis_type);
    expect(result.pokemon_id).toEqual(pokemonId);
    expect(result.content).toEqual(testAnalysisInsight.content);
    expect(result.price).toEqual(testAnalysisInsight.price);
    expect(result.created_by).toEqual(userId);
    expect(result.is_premium).toEqual(testAnalysisInsight.is_premium);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update multiple fields', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      title: 'New Title',
      description: 'New description',
      price: 19.99,
      is_premium: true
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.id).toEqual(insightId);
    expect(result.title).toEqual('New Title');
    expect(result.description).toEqual('New description');
    expect(result.price).toEqual(19.99);
    expect(result.is_premium).toEqual(true);
    expect(result.analysis_type).toEqual(testAnalysisInsight.analysis_type); // Unchanged
    expect(result.content).toEqual(testAnalysisInsight.content); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update content field', async () => {
    const newContent = '{"updated": "content", "version": 2}';
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      content: newContent
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.content).toEqual(newContent);
    expect(result.title).toEqual(testAnalysisInsight.title); // Unchanged
    expect(result.description).toEqual(testAnalysisInsight.description); // Unchanged
  });

  it('should update price with correct numeric conversion', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      price: 25.50
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.price).toEqual(25.50);
    expect(typeof result.price).toBe('number');
  });

  it('should update is_premium flag', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      is_premium: true
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.is_premium).toEqual(true);
    expect(result.title).toEqual(testAnalysisInsight.title); // Unchanged
  });

  it('should save updates to database', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      title: 'Database Updated Title',
      price: 15.75
    };

    await updateAnalysisInsight(updateInput);

    // Verify in database
    const insights = await db.select()
      .from(analysisInsightsTable)
      .where(eq(analysisInsightsTable.id, insightId))
      .execute();

    expect(insights).toHaveLength(1);
    expect(insights[0].title).toEqual('Database Updated Title');
    expect(parseFloat(insights[0].price)).toEqual(15.75);
    expect(insights[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent insight', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: 99999,
      title: 'Non-existent'
    };

    await expect(updateAnalysisInsight(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should handle zero price correctly', async () => {
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      price: 0
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.price).toEqual(0);
    expect(typeof result.price).toBe('number');
  });

  it('should always update updated_at timestamp', async () => {
    const beforeUpdate = new Date();
    
    const updateInput: UpdateAnalysisInsightInput = {
      id: insightId,
      title: 'Time Test'
    };

    const result = await updateAnalysisInsight(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
  });
});