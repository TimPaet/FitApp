import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  boolean,
  timestamp,
  jsonb,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

// Pre-generated insight cards — populated nightly (Phase 7), read instantly on dashboard
export const aiInsights = pgTable(
  'ai_insights',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    insightType: text('insight_type').notNull(), // 'plateau_warning' | 'calorie_gap' | 'protein_gap' | 'recovery_flag' | 'positive_reinforcement'
    title: text('title').notNull(),
    body: text('body').notNull(),
    relatedData: jsonb('related_data'), // structured data that generated this insight
    isDismissed: boolean('is_dismissed').default(false).notNull(),
    isRead: boolean('is_read').default(false).notNull(),
    generatedAt: timestamp('generated_at').notNull(),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_ai_insights_user_unread').on(t.userId, t.isRead, t.generatedAt),
  ],
);

// Chat conversation threads per user
export const aiConversations = pgTable(
  'ai_conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title'), // auto-generated from first message
    isArchived: boolean('is_archived').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_ai_conversations_user_date').on(t.userId, t.updatedAt),
  ],
);

// Individual messages within a conversation
export const aiMessages = pgTable(
  'ai_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'assistant'
    content: text('content').notNull(),
    contextSnapshot: jsonb('context_snapshot'), // CoachingContext used for this message (for audit)
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_ai_messages_conversation').on(t.conversationId),
  ],
);

// Pre-generated weekly summaries
export const aiWeeklySummaries = pgTable(
  'ai_weekly_summaries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    weekStartDate: text('week_start_date').notNull(), // ISO date string: 'YYYY-MM-DD'
    content: text('content').notNull(),
    generatedAt: timestamp('generated_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_ai_weekly_summaries_user_week').on(t.userId, t.weekStartDate),
  ],
);
