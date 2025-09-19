import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const pokemonTypeEnum = pgEnum('pokemon_type', [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'
]);

export const analysisTypeEnum = pgEnum('analysis_type', [
  'battle_performance', 'stat_analysis', 'type_effectiveness',
  'move_efficiency', 'team_synergy', 'meta_analysis'
]);

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active', 'inactive', 'expired', 'cancelled'
]);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Pokemon table
export const pokemonTable = pgTable('pokemon', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  pokedex_number: integer('pokedex_number').notNull().unique(),
  primary_type: pokemonTypeEnum('primary_type').notNull(),
  secondary_type: pokemonTypeEnum('secondary_type'), // Nullable by default
  base_hp: integer('base_hp').notNull(),
  base_attack: integer('base_attack').notNull(),
  base_defense: integer('base_defense').notNull(),
  base_sp_attack: integer('base_sp_attack').notNull(),
  base_sp_defense: integer('base_sp_defense').notNull(),
  base_speed: integer('base_speed').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Analysis insights table
export const analysisInsightsTable = pgTable('analysis_insights', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  analysis_type: analysisTypeEnum('analysis_type').notNull(),
  pokemon_id: integer('pokemon_id'), // Foreign key to pokemon table, nullable
  content: text('content').notNull(), // JSON string containing analysis data
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  created_by: integer('created_by').notNull(), // Foreign key to users table
  is_premium: boolean('is_premium').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Subscriptions table
export const subscriptionsTable = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull(), // Foreign key to users table
  insight_id: integer('insight_id').notNull(), // Foreign key to analysis_insights table
  status: subscriptionStatusEnum('status').default('active').notNull(),
  subscribed_at: timestamp('subscribed_at').defaultNow().notNull(),
  expires_at: timestamp('expires_at'), // Nullable for permanent subscriptions
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  createdInsights: many(analysisInsightsTable),
  subscriptions: many(subscriptionsTable),
}));

export const pokemonRelations = relations(pokemonTable, ({ many }) => ({
  analysisInsights: many(analysisInsightsTable),
}));

export const analysisInsightsRelations = relations(analysisInsightsTable, ({ one, many }) => ({
  pokemon: one(pokemonTable, {
    fields: [analysisInsightsTable.pokemon_id],
    references: [pokemonTable.id],
  }),
  creator: one(usersTable, {
    fields: [analysisInsightsTable.created_by],
    references: [usersTable.id],
  }),
  subscriptions: many(subscriptionsTable),
}));

export const subscriptionsRelations = relations(subscriptionsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [subscriptionsTable.user_id],
    references: [usersTable.id],
  }),
  insight: one(analysisInsightsTable, {
    fields: [subscriptionsTable.insight_id],
    references: [analysisInsightsTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Pokemon = typeof pokemonTable.$inferSelect;
export type NewPokemon = typeof pokemonTable.$inferInsert;

export type AnalysisInsight = typeof analysisInsightsTable.$inferSelect;
export type NewAnalysisInsight = typeof analysisInsightsTable.$inferInsert;

export type Subscription = typeof subscriptionsTable.$inferSelect;
export type NewSubscription = typeof subscriptionsTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  users: usersTable,
  pokemon: pokemonTable,
  analysisInsights: analysisInsightsTable,
  subscriptions: subscriptionsTable,
};