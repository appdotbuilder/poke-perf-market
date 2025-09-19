import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, pokemonTable, analysisInsightsTable } from '../db/schema';
import { type AnalysisInsightFilter } from '../schema';
import { getAnalysisInsights, getAnalysisInsightById, getAnalysisInsightsByUser } from '../handlers/get_analysis_insights';

describe('getAnalysisInsights', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  async function createTestData() {
    // Create test users
    const users = await db.insert(usersTable)
      .values([
        { username: 'trainer1', email: 'trainer1@pokemon.com' },
        { username: 'trainer2', email: 'trainer2@pokemon.com' }
      ])
      .returning()
      .execute();

    // Create test pokemon
    const pokemon = await db.insert(pokemonTable)
      .values([
        {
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
        },
        {
          name: 'Charizard',
          pokedex_number: 6,
          primary_type: 'fire',
          secondary_type: 'flying',
          base_hp: 78,
          base_attack: 84,
          base_defense: 78,
          base_sp_attack: 109,
          base_sp_defense: 85,
          base_speed: 100
        }
      ])
      .returning()
      .execute();

    // Create test analysis insights
    const insights = await db.insert(analysisInsightsTable)
      .values([
        {
          title: 'Pikachu Battle Analysis',
          description: 'Comprehensive battle performance analysis',
          analysis_type: 'battle_performance',
          pokemon_id: pokemon[0].id,
          content: '{"analysis": "detailed battle data"}',
          price: '9.99',
          created_by: users[0].id,
          is_premium: false
        },
        {
          title: 'Electric Type Meta',
          description: 'Meta analysis of electric types',
          analysis_type: 'meta_analysis',
          pokemon_id: null,
          content: '{"meta": "electric type trends"}',
          price: '19.99',
          created_by: users[0].id,
          is_premium: true
        },
        {
          title: 'Charizard Stats Deep Dive',
          description: 'Statistical analysis of Charizard',
          analysis_type: 'stat_analysis',
          pokemon_id: pokemon[1].id,
          content: '{"stats": "comprehensive stat breakdown"}',
          price: '14.99',
          created_by: users[1].id,
          is_premium: true
        },
        {
          title: 'Free Battle Tips',
          description: 'Basic battle strategies',
          analysis_type: 'battle_performance',
          pokemon_id: null,
          content: '{"tips": "basic strategies"}',
          price: '0.00',
          created_by: users[1].id,
          is_premium: false
        }
      ])
      .returning()
      .execute();

    return { users, pokemon, insights };
  }

  describe('getAnalysisInsights', () => {
    it('should return all analysis insights when no filter is provided', async () => {
      await createTestData();

      const results = await getAnalysisInsights();

      expect(results).toHaveLength(4);
      expect(results[0].title).toEqual('Pikachu Battle Analysis');
      expect(typeof results[0].price).toBe('number');
      expect(results[0].price).toEqual(9.99);
      expect(results[0].created_at).toBeInstanceOf(Date);
    });

    it('should filter by analysis_type', async () => {
      await createTestData();

      const filter: AnalysisInsightFilter = {
        analysis_type: 'battle_performance'
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.analysis_type === 'battle_performance')).toBe(true);
      expect(results.map(r => r.title).sort()).toEqual(['Free Battle Tips', 'Pikachu Battle Analysis']);
    });

    it('should filter by pokemon_id', async () => {
      const { pokemon } = await createTestData();

      const filter: AnalysisInsightFilter = {
        pokemon_id: pokemon[0].id
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(1);
      expect(results[0].title).toEqual('Pikachu Battle Analysis');
      expect(results[0].pokemon_id).toEqual(pokemon[0].id);
    });

    it('should filter by is_premium', async () => {
      await createTestData();

      const filter: AnalysisInsightFilter = {
        is_premium: true
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.is_premium === true)).toBe(true);
      expect(results.map(r => r.title).sort()).toEqual(['Charizard Stats Deep Dive', 'Electric Type Meta']);
    });

    it('should filter by price range', async () => {
      await createTestData();

      const filter: AnalysisInsightFilter = {
        min_price: 10,
        max_price: 20
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.price >= 10 && r.price <= 20)).toBe(true);
      expect(results.map(r => r.title).sort()).toEqual(['Charizard Stats Deep Dive', 'Electric Type Meta']);
    });

    it('should filter by created_by', async () => {
      const { users } = await createTestData();

      const filter: AnalysisInsightFilter = {
        created_by: users[0].id
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.created_by === users[0].id)).toBe(true);
      expect(results.map(r => r.title).sort()).toEqual(['Electric Type Meta', 'Pikachu Battle Analysis']);
    });

    it('should apply multiple filters correctly', async () => {
      const { users } = await createTestData();

      const filter: AnalysisInsightFilter = {
        analysis_type: 'battle_performance',
        is_premium: false,
        created_by: users[0].id
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(1);
      expect(results[0].title).toEqual('Pikachu Battle Analysis');
      expect(results[0].analysis_type).toEqual('battle_performance');
      expect(results[0].is_premium).toBe(false);
      expect(results[0].created_by).toEqual(users[0].id);
    });

    it('should return empty array when no insights match filter', async () => {
      await createTestData();

      const filter: AnalysisInsightFilter = {
        analysis_type: 'move_efficiency'
      };

      const results = await getAnalysisInsights(filter);

      expect(results).toHaveLength(0);
    });
  });

  describe('getAnalysisInsightById', () => {
    it('should return analysis insight by ID', async () => {
      const { insights } = await createTestData();

      const result = await getAnalysisInsightById(insights[0].id);

      expect(result).not.toBeNull();
      expect(result!.id).toEqual(insights[0].id);
      expect(result!.title).toEqual('Pikachu Battle Analysis');
      expect(typeof result!.price).toBe('number');
      expect(result!.price).toEqual(9.99);
      expect(result!.created_at).toBeInstanceOf(Date);
    });

    it('should return null when insight does not exist', async () => {
      await createTestData();

      const result = await getAnalysisInsightById(99999);

      expect(result).toBeNull();
    });

    it('should handle numeric price conversion correctly', async () => {
      const { insights } = await createTestData();

      const result = await getAnalysisInsightById(insights[1].id);

      expect(result).not.toBeNull();
      expect(typeof result!.price).toBe('number');
      expect(result!.price).toEqual(19.99);
    });
  });

  describe('getAnalysisInsightsByUser', () => {
    it('should return all insights created by a user', async () => {
      const { users } = await createTestData();

      const results = await getAnalysisInsightsByUser(users[0].id);

      expect(results).toHaveLength(2);
      expect(results.every(r => r.created_by === users[0].id)).toBe(true);
      expect(results.map(r => r.title).sort()).toEqual(['Electric Type Meta', 'Pikachu Battle Analysis']);
      expect(results.every(r => typeof r.price === 'number')).toBe(true);
    });

    it('should return empty array when user has no insights', async () => {
      await createTestData();

      // Create a user with no insights
      const newUser = await db.insert(usersTable)
        .values({ username: 'newtrainer', email: 'new@pokemon.com' })
        .returning()
        .execute();

      const results = await getAnalysisInsightsByUser(newUser[0].id);

      expect(results).toHaveLength(0);
    });

    it('should return empty array when user does not exist', async () => {
      await createTestData();

      const results = await getAnalysisInsightsByUser(99999);

      expect(results).toHaveLength(0);
    });

    it('should handle numeric conversions for all returned insights', async () => {
      const { users } = await createTestData();

      const results = await getAnalysisInsightsByUser(users[1].id);

      expect(results).toHaveLength(2);
      expect(results.every(r => typeof r.price === 'number')).toBe(true);
      expect(results.find(r => r.title === 'Charizard Stats Deep Dive')?.price).toEqual(14.99);
      expect(results.find(r => r.title === 'Free Battle Tips')?.price).toEqual(0);
    });
  });
});