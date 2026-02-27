import {
  pgTable,
  pgPolicy,
  uuid,
  text,
  numeric,
  boolean,
  date,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { user } from './auth';

// Global + user-private food database
// pg_trgm GIN index on name added in migration SQL (see Task 2)
export const foodItems = pgTable(
  'food_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => user.id, { onDelete: 'cascade' }), // NULL = global USDA data
    name: text('name').notNull(),
    brand: text('brand'),
    barcode: text('barcode'),
    usdaFdcId: text('usda_fdc_id'),
    // Per-100g values (canonical storage unit)
    caloriesPer100g: numeric('calories_per_100g', { precision: 6, scale: 1 }).notNull(),
    proteinPer100g: numeric('protein_per_100g', { precision: 5, scale: 2 }).notNull(),
    carbsPer100g: numeric('carbs_per_100g', { precision: 5, scale: 2 }).notNull(),
    fatPer100g: numeric('fat_per_100g', { precision: 5, scale: 2 }).notNull(),
    fiberPer100g: numeric('fiber_per_100g', { precision: 5, scale: 2 }),
    sugarPer100g: numeric('sugar_per_100g', { precision: 5, scale: 2 }),
    saturatedFatPer100g: numeric('saturated_fat_per_100g', { precision: 5, scale: 2 }),
    sodiumMgPer100g: numeric('sodium_mg_per_100g', { precision: 7, scale: 2 }),
    // Default serving
    servingSizeG: numeric('serving_size_g', { precision: 7, scale: 2 }),
    servingUnit: text('serving_unit'), // 'g' | 'ml' | 'oz' | 'cup' | etc.
    isVerified: boolean('is_verified').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    // RLS: user sees global foods (user_id IS NULL) + their own custom foods
    pgPolicy('food_visibility', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id IS NULL OR user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_food_items_user').on(t.userId),
    index('idx_food_items_barcode').on(t.barcode),
    index('idx_food_items_usda_fdc').on(t.usdaFdcId),
    // Note: pg_trgm GIN index on name created in raw SQL in migration (see Task 2)
  ],
);

// Daily meal containers (one per meal slot per date per user)
export const meals = pgTable(
  'meals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    loggedDate: date('logged_date').notNull(),
    mealSlot: text('meal_slot').notNull(), // 'breakfast' | 'lunch' | 'dinner' | 'snacks'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_meals_user_date').on(t.userId, t.loggedDate),
  ],
);

// Individual food log entries within a meal
// DENORMALIZED: macros stored at log time so changing food DB data doesn't alter history
export const mealEntries = pgTable(
  'meal_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    mealId: uuid('meal_id')
      .notNull()
      .references(() => meals.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    foodItemId: uuid('food_item_id').references(() => foodItems.id, { onDelete: 'set null' }),
    foodName: text('food_name').notNull(), // denormalized snapshot at log time
    quantityG: numeric('quantity_g', { precision: 7, scale: 2 }).notNull(),
    // Macros denormalized at log time — canonical, never recalculated from food_items
    calories: numeric('calories', { precision: 6, scale: 1 }).notNull(),
    proteinG: numeric('protein_g', { precision: 5, scale: 2 }).notNull(),
    carbsG: numeric('carbs_g', { precision: 5, scale: 2 }).notNull(),
    fatG: numeric('fat_g', { precision: 5, scale: 2 }).notNull(),
    fiberG: numeric('fiber_g', { precision: 5, scale: 2 }),
    loggedAt: timestamp('logged_at').defaultNow().notNull(),
  },
  (t) => [
    pgPolicy('user_isolation', {
      as: 'permissive',
      for: 'all',
      using: sql`user_id = current_setting('app.current_user_id')::uuid`,
      withCheck: sql`user_id = current_setting('app.current_user_id')::uuid`,
    }),
    index('idx_meal_entries_meal').on(t.mealId),
    index('idx_meal_entries_user_date').on(t.userId, t.loggedAt),
  ],
);
