import { db } from '../db';
import { pokemonTable } from '../db/schema';
import { type Pokemon, type PokemonFilter } from '../schema';
import { eq, and, ilike, gte, lte, SQL } from 'drizzle-orm';

export async function getPokemon(filter?: PokemonFilter): Promise<Pokemon[]> {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [];

    if (filter) {
      // Name filter - case insensitive partial match
      if (filter.name) {
        conditions.push(ilike(pokemonTable.name, `%${filter.name}%`));
      }

      // Primary type filter
      if (filter.primary_type) {
        conditions.push(eq(pokemonTable.primary_type, filter.primary_type));
      }

      // Secondary type filter
      if (filter.secondary_type) {
        conditions.push(eq(pokemonTable.secondary_type, filter.secondary_type));
      }

      // Total stats filters will be handled after the query in application code
      // since calculating sums in Drizzle queries can be complex
    }

    // Execute query with or without conditions
    let results;
    if (conditions.length > 0) {
      const whereClause = conditions.length === 1 ? conditions[0] : and(...conditions);
      results = await db.select()
        .from(pokemonTable)
        .where(whereClause)
        .execute();
    } else {
      results = await db.select()
        .from(pokemonTable)
        .execute();
    }

    // Apply total stats filtering in application if needed
    if (filter && (filter.min_total_stats !== undefined || filter.max_total_stats !== undefined)) {
      results = results.filter(pokemon => {
        const totalStats = pokemon.base_hp + pokemon.base_attack + pokemon.base_defense + 
                          pokemon.base_sp_attack + pokemon.base_sp_defense + pokemon.base_speed;
        
        if (filter.min_total_stats !== undefined && totalStats < filter.min_total_stats) {
          return false;
        }
        
        if (filter.max_total_stats !== undefined && totalStats > filter.max_total_stats) {
          return false;
        }
        
        return true;
      });
    }

    return results;
  } catch (error) {
    console.error('Get Pokemon failed:', error);
    throw error;
  }
}

export async function getPokemonById(id: number): Promise<Pokemon | null> {
  try {
    const results = await db.select()
      .from(pokemonTable)
      .where(eq(pokemonTable.id, id))
      .execute();

    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error('Get Pokemon by ID failed:', error);
    throw error;
  }
}