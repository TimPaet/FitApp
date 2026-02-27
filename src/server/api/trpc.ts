import 'server-only';
import { initTRPC, TRPCError } from '@trpc/server';
import { cache } from 'react';
import { auth } from '@/server/auth';
import { headers } from 'next/headers';
import { db } from '@/server/db';
import superjson from 'superjson';

export const createTRPCContext = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return { session, db };
});

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  // Set Postgres session variable for RLS policies
  await ctx.db.execute(
    `SELECT set_config('app.current_user_id', '${ctx.session.user.id}', true)`
  );
  return next({
    ctx: {
      ...ctx,
      userId: ctx.session.user.id,
      user: ctx.session.user,
    },
  });
});
