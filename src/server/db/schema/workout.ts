import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

// Global + user-private exercise library
export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => user.id, { onDelete: 'cascade' }), // NULL = global/seeded
    name: text('name').notNull(),
    muscleGroup: text('muscle_group'), // 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'cardio'
    equipment: text('equipment'), // 'barbell' | 'dumbbell' | 'machine' | 'bodyweight' | 'cable' | 'other'
    isBodyweight: boolean('is_bodyweight').default(false).notNull(),
    instructions: text('instructions'),
    isArchived: boolean('is_archived').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    // RLS: user sees global exercises (user_id IS NULL) + their own private exercises
    pgPolicy('exercise_visibility', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id IS NULL OR user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_exercises_user').on(t.userId),
    index('idx_exercises_muscle').on(t.muscleGroup),
  ],
);

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name'),
    notes: text('notes'),
    startedAt: timestamp('started_at').notNull(),
    finishedAt: timestamp('finished_at'),
    durationMin: integer('duration_min'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_workout_sessions_user_date').on(t.userId, t.startedAt),
  ],
);

// Workout templates (saved for reuse)
export const workoutTemplates = pgTable(
  'workout_templates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    notes: text('notes'),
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
    index('idx_workout_templates_user').on(t.userId),
  ],
);

export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workoutSessionId: uuid('workout_session_id')
      .notNull()
      .references(() => workoutSessions.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id),
    orderIndex: integer('order_index').notNull().default(0),
    notes: text('notes'),
    restSeconds: integer('rest_seconds'),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_workout_exercises_user_exercise').on(t.userId, t.exerciseId),
    index('idx_workout_exercises_session').on(t.workoutSessionId),
  ],
);

// Template exercises (mirrors workout_exercises but attached to templates)
export const templateExercises = pgTable(
  'template_exercises',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workoutTemplateId: uuid('workout_template_id')
      .notNull()
      .references(() => workoutTemplates.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id),
    orderIndex: integer('order_index').notNull().default(0),
    defaultSets: integer('default_sets'),
    defaultReps: integer('default_reps'),
    defaultWeightKg: numeric('default_weight_kg', { precision: 6, scale: 2 }),
  },
  () => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
  ],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workoutExerciseId: uuid('workout_exercise_id')
      .notNull()
      .references(() => workoutExercises.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    reps: integer('reps'),
    weightKg: numeric('weight_kg', { precision: 6, scale: 2 }), // NULL for bodyweight sets
    isBodyweight: boolean('is_bodyweight').default(false).notNull(),
    isCompleted: boolean('is_completed').default(false).notNull(),
    isPersonalRecord: boolean('is_personal_record').default(false).notNull(),
    rpe: numeric('rpe', { precision: 3, scale: 1 }), // Rate of Perceived Exertion 1-10
    notes: text('notes'),
    completedAt: timestamp('completed_at'),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_workout_sets_exercise').on(t.workoutExerciseId),
  ],
);

// Cardio sessions (separate from gym workout sessions)
export const cardioSessions = pgTable(
  'cardio_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    activityType: text('activity_type').notNull(), // 'run' | 'cycle' | 'swim' | 'row' | 'walk' | 'other'
    durationMin: integer('duration_min').notNull(),
    distanceMeters: numeric('distance_meters', { precision: 8, scale: 1 }),
    // Pace stored as seconds per km — derived from distance/duration, also stored for query perf
    paceSecsPerKm: numeric('pace_secs_per_km', { precision: 7, scale: 2 }),
    notes: text('notes'),
    loggedAt: timestamp('logged_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_cardio_sessions_user_date').on(t.userId, t.loggedAt),
  ],
);
