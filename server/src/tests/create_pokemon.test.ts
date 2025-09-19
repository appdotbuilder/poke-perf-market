import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pokemonTable } from '../db/schema';
import { type CreatePokemonInput } from '../schema';
import { createPokemon } from '../handlers/create_pokemon';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreatePokemonInput = {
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

// Test input with dual types
const dualTypeInput: CreatePokemonInput = {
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
};

describe('createPokemon', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a pokemon with single type', async () => {
    const result = await createPokemon(testInput);

    // Basic field validation
    expect(result.name).toEqual('Pikachu');
    expect(result.pokedex_number).toEqual(25);
    expect(result.primary_type).toEqual('electric');
    expect(result.secondary_type).toBeNull();
    expect(result.base_hp).toEqual(35);
    expect(result.base_attack).toEqual(55);
    expect(result.base_defense).toEqual(40);
    expect(result.base_sp_attack).toEqual(50);
    expect(result.base_sp_defense).toEqual(50);
    expect(result.base_speed).toEqual(90);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a pokemon with dual types', async () => {
    const result = await createPokemon(dualTypeInput);

    // Verify dual type handling
    expect(result.name).toEqual('Charizard');
    expect(result.pokedex_number).toEqual(6);
    expect(result.primary_type).toEqual('fire');
    expect(result.secondary_type).toEqual('flying');
    expect(result.base_hp).toEqual(78);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save pokemon to database', async () => {
    const result = await createPokemon(testInput);

    // Query using proper drizzle syntax
    const pokemon = await db.select()
      .from(pokemonTable)
      .where(eq(pokemonTable.id, result.id))
      .execute();

    expect(pokemon).toHaveLength(1);
    expect(pokemon[0].name).toEqual('Pikachu');
    expect(pokemon[0].pokedex_number).toEqual(25);
    expect(pokemon[0].primary_type).toEqual('electric');
    expect(pokemon[0].secondary_type).toBeNull();
    expect(pokemon[0].base_hp).toEqual(35);
    expect(pokemon[0].created_at).toBeInstanceOf(Date);
  });

  it('should create pokemon with zero stats', async () => {
    const zeroStatsInput: CreatePokemonInput = {
      name: 'Test Pokemon',
      pokedex_number: 999,
      primary_type: 'normal',
      secondary_type: null,
      base_hp: 0,
      base_attack: 0,
      base_defense: 0,
      base_sp_attack: 0,
      base_sp_defense: 0,
      base_speed: 0
    };

    const result = await createPokemon(zeroStatsInput);

    expect(result.base_hp).toEqual(0);
    expect(result.base_attack).toEqual(0);
    expect(result.base_defense).toEqual(0);
    expect(result.base_sp_attack).toEqual(0);
    expect(result.base_sp_defense).toEqual(0);
    expect(result.base_speed).toEqual(0);
  });

  it('should handle different pokemon types correctly', async () => {
    const typeTestInput: CreatePokemonInput = {
      name: 'Alakazam',
      pokedex_number: 65,
      primary_type: 'psychic',
      secondary_type: null,
      base_hp: 55,
      base_attack: 50,
      base_defense: 45,
      base_sp_attack: 135,
      base_sp_defense: 95,
      base_speed: 120
    };

    const result = await createPokemon(typeTestInput);
    
    expect(result.primary_type).toEqual('psychic');
    expect(result.secondary_type).toBeNull();

    // Verify in database
    const dbPokemon = await db.select()
      .from(pokemonTable)
      .where(eq(pokemonTable.id, result.id))
      .execute();

    expect(dbPokemon[0].primary_type).toEqual('psychic');
  });

  it('should enforce unique pokedex numbers', async () => {
    // Create first pokemon
    await createPokemon(testInput);

    // Try to create another pokemon with same pokedex number
    const duplicateInput: CreatePokemonInput = {
      ...testInput,
      name: 'Fake Pikachu'
    };

    await expect(createPokemon(duplicateInput)).rejects.toThrow(/unique/i);
  });
});