import { db } from '../db';
import { pokemonTable } from '../db/schema';
import { type CreatePokemonInput, type Pokemon } from '../schema';

export const createPokemon = async (input: CreatePokemonInput): Promise<Pokemon> => {
  try {
    // Insert pokemon record
    const result = await db.insert(pokemonTable)
      .values({
        name: input.name,
        pokedex_number: input.pokedex_number,
        primary_type: input.primary_type,
        secondary_type: input.secondary_type,
        base_hp: input.base_hp,
        base_attack: input.base_attack,
        base_defense: input.base_defense,
        base_sp_attack: input.base_sp_attack,
        base_sp_defense: input.base_sp_defense,
        base_speed: input.base_speed
      })
      .returning()
      .execute();

    // Return the created pokemon
    return result[0];
  } catch (error) {
    console.error('Pokemon creation failed:', error);
    throw error;
  }
};