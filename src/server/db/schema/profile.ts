import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  numeric,
  integer,
  boolean,
  date,
  timestamp,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

export const userProfiles = pgTable(
  'user_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: 'cascade' }),
    displayName: text('display_name'),
    dateOfBirth: date('date_of_birth'),
    biologicalSex: text('biological_sex'), // 'male' | 'female'
    heightCm: numeric('height_cm', { precision: 5, scale: 1 }),
    activityLevel: text('activity_level'), // 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active'
    primaryGoal: text('primary_goal').notNull(), // 'lose_fat' | 'build_muscle' | 'maintain' | 'improve_performance'
    goalDescription: text('goal_description'),
    startingWeightKg: numeric('starting_weight_kg', { precision: 5, scale: 2 }),
    targetWeightKg: numeric('target_weight_kg', { precision: 5, scale: 2 }),
    targetDate: date('target_date'),
    weightUnit: text('weight_unit').default('kg'), // 'kg' | 'lbs' — display only, always store in kg
    distanceUnit: text('distance_unit').default('km'), // 'km' | 'miles' — display only, always store in meters
    onboardingCompleted: boolean('onboarding_completed').default(false).notNull(),
    coachingStyle: text('coaching_style').default('balanced'),
    // Seeded calorie targets — from calculateMacroTargets() in src/lib/calorie-calc.ts
    dailyCalorieTarget: integer('daily_calorie_target'),
    dailyProteinTargetG: numeric('daily_protein_target_g', { precision: 5, scale: 1 }),
    dailyCarbsTargetG: numeric('daily_carbs_target_g', { precision: 5, scale: 1 }),
    dailyFatTargetG: numeric('daily_fat_target_g', { precision: 5, scale: 1 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
