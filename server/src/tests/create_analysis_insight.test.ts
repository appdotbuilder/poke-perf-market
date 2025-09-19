import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { analysisInsightsTable, usersTable, pokemonTable } from '../db/schema';
import { type CreateAnalysisInsightInput } from '../schema';
import { createAnalysisInsight } from '../handlers/create_analysis_insight';
import { eq } from 'drizzle-orm';

describe('createAnalysisInsight', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;
  let testPokemonId: number;

  beforeEach(async () => {
    // Create a test user for the created_by foreign key
    const userResult = await db.insert(usersTable)
      .values({
        username: 'testuser',
        email: 'test@example.com'
      })
      .returning()
      .execute();
    testUserId = userResult[0].id;

    // Create a test Pokemon for pokemon_id foreign key
    const pokemonResult = await db.insert(pokemonTable)
      .values({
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
      })
      .returning()
      .execute();
    testPokemonId = pokemonResult[0].id;
  });

  const createTestInput = (overrides: Partial<CreateAnalysisInsightInput> = {}): CreateAnalysisInsightInput => ({
    title: 'Battle Performance Analysis',
    description: 'Comprehensive analysis of Pokemon battle performance',
    analysis_type: 'battle_performance',
    pokemon_id: testPokemonId,
    content: '{"stats": {"win_rate": 0.75, "avg_damage": 120}}',
    price: 9.99,
    created_by: testUserId,
    is_premium: false,
    ...overrides
  });

  it('should create an analysis insight with Pokemon reference', async () => {
    const testInput = createTestInput();
    const result = await createAnalysisInsight(testInput);

    // Basic field validation
    expect(result.title).toEqual('Battle Performance Analysis');
    expect(result.description).toEqual(testInput.description);
    expect(result.analysis_type).toEqual('battle_performance');
    expect(result.pokemon_id).toEqual(testPokemonId);
    expect(result.content).toEqual(testInput.content);
    expect(result.price).toEqual(9.99);
    expect(typeof result.price).toEqual('number'); // Verify numeric conversion
    expect(result.created_by).toEqual(testUserId);
    expect(result.is_premium).toEqual(false);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create an analysis insight without Pokemon reference', async () => {
    const testInput = createTestInput({ pokemon_id: null });
    const result = await createAnalysisInsight(testInput);

    expect(result.title).toEqual('Battle Performance Analysis');
    expect(result.pokemon_id).toBeNull();
    expect(result.price).toEqual(9.99);
    expect(result.created_by).toEqual(testUserId);
    expect(result.id).toBeDefined();
  });

  it('should create a premium analysis insight', async () => {
    const testInput = createTestInput({
      title: 'Premium Meta Analysis',
      analysis_type: 'meta_analysis',
      price: 19.99,
      is_premium: true
    });
    const result = await createAnalysisInsight(testInput);

    expect(result.title).toEqual('Premium Meta Analysis');
    expect(result.analysis_type).toEqual('meta_analysis');
    expect(result.price).toEqual(19.99);
    expect(result.is_premium).toEqual(true);
  });

  it('should save analysis insight to database', async () => {
    const testInput = createTestInput();
    const result = await createAnalysisInsight(testInput);

    // Query using proper drizzle syntax
    const insights = await db.select()
      .from(analysisInsightsTable)
      .where(eq(analysisInsightsTable.id, result.id))
      .execute();

    expect(insights).toHaveLength(1);
    expect(insights[0].title).toEqual('Battle Performance Analysis');
    expect(insights[0].description).toEqual(testInput.description);
    expect(insights[0].analysis_type).toEqual('battle_performance');
    expect(insights[0].pokemon_id).toEqual(testPokemonId);
    expect(insights[0].content).toEqual(testInput.content);
    expect(parseFloat(insights[0].price)).toEqual(9.99); // Verify stored as string, converted to number
    expect(insights[0].created_by).toEqual(testUserId);
    expect(insights[0].is_premium).toEqual(false);
    expect(insights[0].created_at).toBeInstanceOf(Date);
    expect(insights[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle different analysis types correctly', async () => {
    const analysisTypes = [
      'battle_performance',
      'stat_analysis', 
      'type_effectiveness',
      'move_efficiency',
      'team_synergy',
      'meta_analysis'
    ] as const;

    for (const analysisType of analysisTypes) {
      const testInput = createTestInput({
        title: `${analysisType} test`,
        analysis_type: analysisType
      });
      
      const result = await createAnalysisInsight(testInput);
      expect(result.analysis_type).toEqual(analysisType);
      expect(result.title).toEqual(`${analysisType} test`);
    }
  });

  it('should handle zero price correctly', async () => {
    const testInput = createTestInput({ price: 0 });
    const result = await createAnalysisInsight(testInput);

    expect(result.price).toEqual(0);
    expect(typeof result.price).toEqual('number');
  });

  it('should handle decimal prices correctly', async () => {
    const testInput = createTestInput({ price: 15.49 });
    const result = await createAnalysisInsight(testInput);

    expect(result.price).toEqual(15.49);
    expect(typeof result.price).toEqual('number');
  });

  it('should throw error when created_by user does not exist', async () => {
    const testInput = createTestInput({ created_by: 99999 });

    await expect(createAnalysisInsight(testInput))
      .rejects.toThrow(/User with id 99999 not found/i);
  });

  it('should throw error when pokemon_id does not exist', async () => {
    const testInput = createTestInput({ pokemon_id: 99999 });

    await expect(createAnalysisInsight(testInput))
      .rejects.toThrow(/Pokemon with id 99999 not found/i);
  });

  it('should handle large content strings', async () => {
    const largeContent = JSON.stringify({
      detailed_analysis: 'A'.repeat(1000),
      metrics: { value1: 1, value2: 2, value3: 3 },
      recommendations: ['rec1', 'rec2', 'rec3']
    });

    const testInput = createTestInput({ content: largeContent });
    const result = await createAnalysisInsight(testInput);

    expect(result.content).toEqual(largeContent);
    expect(result.content.length).toBeGreaterThan(1000);
  });
});