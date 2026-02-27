import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  numeric,
  date,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';
import { exercises, workoutSets } from './workout';

export const bodyWeightEntries = pgTable(
  'body_weight_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    loggedDate: date('logged_date').notNull(),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
    timeOfDay: text('time_of_day').default('morning'), // 'morning' | 'evening'
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_body_weight_user_date').on(t.userId, t.loggedDate),
  ],
);

export const bodyMeasurements = pgTable(
  'body_measurements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    loggedDate: date('logged_date').notNull(),
    waistCm: numeric('waist_cm', { precision: 5, scale: 1 }),
    hipsCm: numeric('hips_cm', { precision: 5, scale: 1 }),
    chestCm: numeric('chest_cm', { precision: 5, scale: 1 }),
    leftArmCm: numeric('left_arm_cm', { precision: 4, scale: 1 }),
    rightArmCm: numeric('right_arm_cm', { precision: 4, scale: 1 }),
    leftThighCm: numeric('left_thigh_cm', { precision: 5, scale: 1 }),
    rightThighCm: numeric('right_thigh_cm', { precision: 5, scale: 1 }),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_body_measurements_user_date').on(t.userId, t.loggedDate),
  ],
);

// Materialized personal records — updated post-session via Server Action or background job
// Stores the best set (highest estimated 1RM, then highest weight, then most reps) per exercise per user
export const personalRecords = pgTable(
  'personal_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id),
    // PR values
    weightKg: numeric('weight_kg', { precision: 6, scale: 2 }),
    reps: numeric('reps', { precision: 4, scale: 0 }),
    estimated1rmKg: numeric('estimated_1rm_kg', { precision: 7, scale: 2 }), // Epley formula
    // Source
    workoutSetId: uuid('workout_set_id').references(() => workoutSets.id, {
      onDelete: 'set null',
    }),
    achievedAt: timestamp('achieved_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_personal_records_user_exercise').on(t.userId, t.exerciseId),
  ],
);
