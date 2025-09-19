import { z } from 'zod';

// Pokemon types enum
export const pokemonTypeSchema = z.enum([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
]);

export type PokemonType = z.infer<typeof pokemonTypeSchema>;

// Analysis type enum
export const analysisTypeSchema = z.enum([
  'battle_performance', 'stat_analysis', 'type_effectiveness',
  'move_efficiency', 'team_synergy', 'meta_analysis'
]);

export type AnalysisType = z.infer<typeof analysisTypeSchema>;

// Subscription status enum
export const subscriptionStatusSchema = z.enum([
  'active', 'inactive', 'expired', 'cancelled'
]);

export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

// User schema
export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().email(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// Pokemon schema
export const pokemonSchema = z.object({
  id: z.number(),
  name: z.string(),
  pokedex_number: z.number().int(),
  primary_type: pokemonTypeSchema,
  secondary_type: pokemonTypeSchema.nullable(),
  base_hp: z.number().int(),
  base_attack: z.number().int(),
  base_defense: z.number().int(),
  base_sp_attack: z.number().int(),
  base_sp_defense: z.number().int(),
  base_speed: z.number().int(),
  created_at: z.coerce.date()
});

export type Pokemon = z.infer<typeof pokemonSchema>;

// Analysis Insight schema
export const analysisInsightSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  analysis_type: analysisTypeSchema,
  pokemon_id: z.number().nullable(),
  content: z.string(), // JSON string containing analysis data
  price: z.number(),
  created_by: z.number(),
  is_premium: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AnalysisInsight = z.infer<typeof analysisInsightSchema>;

// Subscription schema
export const subscriptionSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  insight_id: z.number(),
  status: subscriptionStatusSchema,
  subscribed_at: z.coerce.date(),
  expires_at: z.coerce.date().nullable()
});

export type Subscription = z.infer<typeof subscriptionSchema>;

// Input schemas for creating records

export const createUserInputSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email()
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

export const createPokemonInputSchema = z.object({
  name: z.string().min(1),
  pokedex_number: z.number().int().positive(),
  primary_type: pokemonTypeSchema,
  secondary_type: pokemonTypeSchema.nullable(),
  base_hp: z.number().int().nonnegative(),
  base_attack: z.number().int().nonnegative(),
  base_defense: z.number().int().nonnegative(),
  base_sp_attack: z.number().int().nonnegative(),
  base_sp_defense: z.number().int().nonnegative(),
  base_speed: z.number().int().nonnegative()
});

export type CreatePokemonInput = z.infer<typeof createPokemonInputSchema>;

export const createAnalysisInsightInputSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  analysis_type: analysisTypeSchema,
  pokemon_id: z.number().nullable(),
  content: z.string(),
  price: z.number().nonnegative(),
  created_by: z.number(),
  is_premium: z.boolean().default(false)
});

export type CreateAnalysisInsightInput = z.infer<typeof createAnalysisInsightInputSchema>;

export const createSubscriptionInputSchema = z.object({
  user_id: z.number(),
  insight_id: z.number()
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionInputSchema>;

// Filter schemas

export const pokemonFilterSchema = z.object({
  name: z.string().optional(),
  primary_type: pokemonTypeSchema.optional(),
  secondary_type: pokemonTypeSchema.optional(),
  min_total_stats: z.number().int().nonnegative().optional(),
  max_total_stats: z.number().int().nonnegative().optional()
});

export type PokemonFilter = z.infer<typeof pokemonFilterSchema>;

export const analysisInsightFilterSchema = z.object({
  analysis_type: analysisTypeSchema.optional(),
  pokemon_id: z.number().optional(),
  is_premium: z.boolean().optional(),
  min_price: z.number().nonnegative().optional(),
  max_price: z.number().nonnegative().optional(),
  created_by: z.number().optional()
});

export type AnalysisInsightFilter = z.infer<typeof analysisInsightFilterSchema>;

// Update schemas

export const updateAnalysisInsightInputSchema = z.object({
  id: z.number(),
  title: z.string().optional(),
  description: z.string().optional(),
  content: z.string().optional(),
  price: z.number().nonnegative().optional(),
  is_premium: z.boolean().optional()
});

export type UpdateAnalysisInsightInput = z.infer<typeof updateAnalysisInsightInputSchema>;

export const updateSubscriptionStatusInputSchema = z.object({
  id: z.number(),
  status: subscriptionStatusSchema
});

export type UpdateSubscriptionStatusInput = z.infer<typeof updateSubscriptionStatusInputSchema>;