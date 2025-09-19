import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserInputSchema,
  createPokemonInputSchema,
  createAnalysisInsightInputSchema,
  createSubscriptionInputSchema,
  updateAnalysisInsightInputSchema,
  updateSubscriptionStatusInputSchema,
  pokemonFilterSchema,
  analysisInsightFilterSchema
} from './schema';

// Import handlers
import { createUser } from './handlers/create_user';
import { getUsers } from './handlers/get_users';
import { createPokemon } from './handlers/create_pokemon';
import { getPokemon, getPokemonById } from './handlers/get_pokemon';
import { createAnalysisInsight } from './handlers/create_analysis_insight';
import { 
  getAnalysisInsights, 
  getAnalysisInsightById, 
  getAnalysisInsightsByUser 
} from './handlers/get_analysis_insights';
import { updateAnalysisInsight } from './handlers/update_analysis_insight';
import { createSubscription } from './handlers/create_subscription';
import { 
  getSubscriptionsByUser, 
  getSubscriptionsByInsight, 
  getSubscriptionById 
} from './handlers/get_subscriptions';
import { updateSubscriptionStatus } from './handlers/update_subscription_status';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User endpoints
  createUser: publicProcedure
    .input(createUserInputSchema)
    .mutation(({ input }) => createUser(input)),
  
  getUsers: publicProcedure
    .query(() => getUsers()),

  // Pokemon endpoints
  createPokemon: publicProcedure
    .input(createPokemonInputSchema)
    .mutation(({ input }) => createPokemon(input)),
  
  getPokemon: publicProcedure
    .input(pokemonFilterSchema.optional())
    .query(({ input }) => getPokemon(input)),
  
  getPokemonById: publicProcedure
    .input(z.number())
    .query(({ input }) => getPokemonById(input)),

  // Analysis Insight endpoints
  createAnalysisInsight: publicProcedure
    .input(createAnalysisInsightInputSchema)
    .mutation(({ input }) => createAnalysisInsight(input)),
  
  getAnalysisInsights: publicProcedure
    .input(analysisInsightFilterSchema.optional())
    .query(({ input }) => getAnalysisInsights(input)),
  
  getAnalysisInsightById: publicProcedure
    .input(z.number())
    .query(({ input }) => getAnalysisInsightById(input)),
  
  getAnalysisInsightsByUser: publicProcedure
    .input(z.number())
    .query(({ input }) => getAnalysisInsightsByUser(input)),
  
  updateAnalysisInsight: publicProcedure
    .input(updateAnalysisInsightInputSchema)
    .mutation(({ input }) => updateAnalysisInsight(input)),

  // Subscription endpoints
  createSubscription: publicProcedure
    .input(createSubscriptionInputSchema)
    .mutation(({ input }) => createSubscription(input)),
  
  getSubscriptionsByUser: publicProcedure
    .input(z.number())
    .query(({ input }) => getSubscriptionsByUser(input)),
  
  getSubscriptionsByInsight: publicProcedure
    .input(z.number())
    .query(({ input }) => getSubscriptionsByInsight(input)),
  
  getSubscriptionById: publicProcedure
    .input(z.number())
    .query(({ input }) => getSubscriptionById(input)),
  
  updateSubscriptionStatus: publicProcedure
    .input(updateSubscriptionStatusInputSchema)
    .mutation(({ input }) => updateSubscriptionStatus(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Pokemon Marketplace TRPC server listening at port: ${port}`);
}

start();