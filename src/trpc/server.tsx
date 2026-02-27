import 'server-only';
import { createTRPCOptionsProxy } from '@trpc/tanstack-react-query';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { cache } from 'react';
import { createTRPCContext } from '@/server/api/trpc';
import { appRouter, type AppRouter } from '@/server/api/routers/_app';
import { getQueryClient } from './query-client';

// Cache context creation per request
const getCachedContext = cache(createTRPCContext);

/**
 * Server-side tRPC caller using the new v11 options proxy API.
 * Calls procedures directly (no HTTP round-trip).
 * Usage: const data = await trpc.someRouter.someProcedure.query(input)
 */
export const trpc = createTRPCOptionsProxy<AppRouter>({
  router: appRouter,
  ctx: getCachedContext,
  queryClient: getQueryClient,
});

/**
 * Wraps page/layout with dehydrated query state for client-side hydration.
 * Usage: <HydrateClient>{children}</HydrateClient>
 */
export function HydrateClient({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {children}
    </HydrationBoundary>
  );
}
