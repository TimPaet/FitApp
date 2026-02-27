'use client';

import { createTRPCContext } from '@trpc/tanstack-react-query';
import { type AppRouter } from '@/server/api/routers/_app';

/**
 * tRPC v11 context — provides TRPCProvider and useTRPC hook.
 * Usage in Client Components:
 *   const trpc = useTRPC();
 *   const query = useQuery(trpc.user.getProfile.queryOptions());
 */
export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();
