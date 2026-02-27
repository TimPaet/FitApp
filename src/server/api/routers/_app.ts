import { router } from '@/server/api/trpc';

export const appRouter = router({
  // Routers added per phase. userRouter added in Plan 01-04.
});

export type AppRouter = typeof appRouter;
