import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { pokemonTable, usersTable } from '../db/schema';
import { type CreatePokemonInput, type PokemonFilter } from '../schema';
import { getPokemon, getPokemonById } from '../handlers/get_pokemon';

// Test data
const testPokemon: CreatePokemonInput[] = [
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
  },
  {
    name: 'Blastoise',
    pokedex_number: 9,
    primary_type: 'water',
    secondary_type: null,
    base_hp: 79,
    base_attack: 83,
    base_defense: 100,
    base_sp_attack: 85,
    base_sp_defense: 105,
    base_speed: 78
  }
];

describe('getPokemon', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  beforeEach(async () => {
    // Insert test Pokemon data
    await db.insert(pokemonTable).values(testPokemon).execute();
  });

  it('should return all Pokemon when no filter is provided', async () => {
    const results = await getPokemon();

    expect(results).toHaveLength(3);
    expect(results.map(p => p.name)).toEqual(['Pikachu', 'Charizard', 'Blastoise']);
  });

  it('should filter Pokemon by name (case insensitive partial match)', async () => {
    const filter: PokemonFilter = {
      name: 'pika'
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Pikachu');
    expect(results[0].primary_type).toEqual('electric');
  });

  it('should filter Pokemon by primary type', async () => {
    const filter: PokemonFilter = {
      primary_type: 'fire'
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Charizard');
    expect(results[0].primary_type).toEqual('fire');
  });

  it('should filter Pokemon by secondary type', async () => {
    const filter: PokemonFilter = {
      secondary_type: 'flying'
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Charizard');
    expect(results[0].secondary_type).toEqual('flying');
  });

  it('should filter Pokemon by minimum total stats', async () => {
    // Charizard total: 534, Blastoise total: 530, Pikachu total: 320
    const filter: PokemonFilter = {
      min_total_stats: 500
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(2);
    const names = results.map(p => p.name);
    expect(names).toContain('Charizard');
    expect(names).toContain('Blastoise');
    expect(names).not.toContain('Pikachu');
  });

  it('should filter Pokemon by maximum total stats', async () => {
    // Pikachu total: 320, others are higher
    const filter: PokemonFilter = {
      max_total_stats: 400
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Pikachu');
  });

  it('should filter Pokemon by total stats range', async () => {
    // Should get Charizard and Blastoise (both in 500-600 range)
    const filter: PokemonFilter = {
      min_total_stats: 500,
      max_total_stats: 600
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(2);
    const names = results.map(p => p.name);
    expect(names).toContain('Charizard');
    expect(names).toContain('Blastoise');
  });

  it('should combine multiple filters', async () => {
    const filter: PokemonFilter = {
      primary_type: 'fire',
      min_total_stats: 500
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(1);
    expect(results[0].name).toEqual('Charizard');
    expect(results[0].primary_type).toEqual('fire');
  });

  it('should return empty array when no Pokemon match filters', async () => {
    const filter: PokemonFilter = {
      primary_type: 'dragon' // No dragon type Pokemon in test data
    };

    const results = await getPokemon(filter);

    expect(results).toHaveLength(0);
  });

  it('should return Pokemon with all expected fields', async () => {
    const results = await getPokemon();
    const pokemon = results[0];

    expect(pokemon.id).toBeDefined();
    expect(typeof pokemon.name).toBe('string');
    expect(typeof pokemon.pokedex_number).toBe('number');
    expect(typeof pokemon.primary_type).toBe('string');
    expect(typeof pokemon.base_hp).toBe('number');
    expect(typeof pokemon.base_attack).toBe('number');
    expect(typeof pokemon.base_defense).toBe('number');
    expect(typeof pokemon.base_sp_attack).toBe('number');
    expect(typeof pokemon.base_sp_defense).toBe('number');
    expect(typeof pokemon.base_speed).toBe('number');
    expect(pokemon.created_at).toBeInstanceOf(Date);
  });
});

describe('getPokemonById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let insertedPokemon: any;

  beforeEach(async () => {
    // Insert a test Pokemon and get its ID
    const results = await db.insert(pokemonTable).values(testPokemon[0]).returning().execute();
    insertedPokemon = results[0];
  });

  it('should return Pokemon when ID exists', async () => {
    const result = await getPokemonById(insertedPokemon.id);

    expect(result).not.toBeNull();
    expect(result?.name).toEqual('Pikachu');
    expect(result?.primary_type).toEqual('electric');
    expect(result?.pokedex_number).toEqual(25);
  });

  it('should return null when Pokemon ID does not exist', async () => {
    const result = await getPokemonById(99999);

    expect(result).toBeNull();
  });

  it('should return Pokemon with all expected fields', async () => {
    const result = await getPokemonById(insertedPokemon.id);

    expect(result).not.toBeNull();
    expect(result?.id).toBeDefined();
    expect(typeof result?.name).toBe('string');
    expect(typeof result?.pokedex_number).toBe('number');
    expect(typeof result?.primary_type).toBe('string');
    expect(typeof result?.base_hp).toBe('number');
    expect(typeof result?.base_attack).toBe('number');
    expect(typeof result?.base_defense).toBe('number');
    expect(typeof result?.base_sp_attack).toBe('number');
    expect(typeof result?.base_sp_defense).toBe('number');
    expect(typeof result?.base_speed).toBe('number');
    expect(result?.created_at).toBeInstanceOf(Date);
  });

  it('should handle invalid ID types gracefully', async () => {
    const result = await getPokemonById(0);

    expect(result).toBeNull();
  });
});