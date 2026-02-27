CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"display_name" text,
	"date_of_birth" date,
	"biological_sex" text,
	"height_cm" numeric(5, 1),
	"activity_level" text,
	"primary_goal" text NOT NULL,
	"goal_description" text,
	"starting_weight_kg" numeric(5, 2),
	"target_weight_kg" numeric(5, 2),
	"target_date" date,
	"weight_unit" text DEFAULT 'kg',
	"distance_unit" text DEFAULT 'km',
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"coaching_style" text DEFAULT 'balanced',
	"daily_calorie_target" integer,
	"daily_protein_target_g" numeric(5, 1),
	"daily_carbs_target_g" numeric(5, 1),
	"daily_fat_target_g" numeric(5, 1),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "user_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cardio_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"activity_type" text NOT NULL,
	"duration_min" integer NOT NULL,
	"distance_meters" numeric(8, 1),
	"pace_secs_per_km" numeric(7, 2),
	"notes" text,
	"logged_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cardio_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"name" text NOT NULL,
	"muscle_group" text,
	"equipment" text,
	"is_bodyweight" boolean DEFAULT false NOT NULL,
	"instructions" text,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercises" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "template_exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workout_template_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"default_sets" integer,
	"default_reps" integer,
	"default_weight_kg" numeric(6, 2)
);
--> statement-breakpoint
ALTER TABLE "template_exercises" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workout_exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workout_session_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"rest_seconds" integer
);
--> statement-breakpoint
ALTER TABLE "workout_exercises" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text,
	"notes" text,
	"started_at" timestamp NOT NULL,
	"finished_at" timestamp,
	"duration_min" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workout_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workout_sets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workout_exercise_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"set_number" integer NOT NULL,
	"reps" integer,
	"weight_kg" numeric(6, 2),
	"is_bodyweight" boolean DEFAULT false NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"is_personal_record" boolean DEFAULT false NOT NULL,
	"rpe" numeric(3, 1),
	"notes" text,
	"completed_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "workout_sets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workout_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workout_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "food_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"name" text NOT NULL,
	"brand" text,
	"barcode" text,
	"usda_fdc_id" text,
	"calories_per_100g" numeric(6, 1) NOT NULL,
	"protein_per_100g" numeric(5, 2) NOT NULL,
	"carbs_per_100g" numeric(5, 2) NOT NULL,
	"fat_per_100g" numeric(5, 2) NOT NULL,
	"fiber_per_100g" numeric(5, 2),
	"sugar_per_100g" numeric(5, 2),
	"saturated_fat_per_100g" numeric(5, 2),
	"sodium_mg_per_100g" numeric(7, 2),
	"serving_size_g" numeric(7, 2),
	"serving_unit" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "food_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "meal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meal_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"food_item_id" uuid,
	"food_name" text NOT NULL,
	"quantity_g" numeric(7, 2) NOT NULL,
	"calories" numeric(6, 1) NOT NULL,
	"protein_g" numeric(5, 2) NOT NULL,
	"carbs_g" numeric(5, 2) NOT NULL,
	"fat_g" numeric(5, 2) NOT NULL,
	"fiber_g" numeric(5, 2),
	"logged_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meal_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"logged_date" date NOT NULL,
	"meal_slot" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "meals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "body_measurements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"logged_date" date NOT NULL,
	"waist_cm" numeric(5, 1),
	"hips_cm" numeric(5, 1),
	"chest_cm" numeric(5, 1),
	"left_arm_cm" numeric(4, 1),
	"right_arm_cm" numeric(4, 1),
	"left_thigh_cm" numeric(5, 1),
	"right_thigh_cm" numeric(5, 1),
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "body_measurements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "body_weight_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"logged_date" date NOT NULL,
	"weight_kg" numeric(5, 2) NOT NULL,
	"time_of_day" text DEFAULT 'morning',
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "body_weight_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "personal_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"weight_kg" numeric(6, 2),
	"reps" numeric(4, 0),
	"estimated_1rm_kg" numeric(7, 2),
	"workout_set_id" uuid,
	"achieved_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "personal_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_conversations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_insights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"insight_type" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"related_data" jsonb,
	"is_dismissed" boolean DEFAULT false NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"generated_at" timestamp NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_insights" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"context_snapshot" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_weekly_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_start_date" text NOT NULL,
	"content" text NOT NULL,
	"generated_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_weekly_summaries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cardio_sessions" ADD CONSTRAINT "cardio_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_exercises" ADD CONSTRAINT "template_exercises_workout_template_id_workout_templates_id_fk" FOREIGN KEY ("workout_template_id") REFERENCES "public"."workout_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_exercises" ADD CONSTRAINT "template_exercises_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_exercises" ADD CONSTRAINT "template_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_workout_session_id_workout_sessions_id_fk" FOREIGN KEY ("workout_session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_workout_exercise_id_workout_exercises_id_fk" FOREIGN KEY ("workout_exercise_id") REFERENCES "public"."workout_exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_templates" ADD CONSTRAINT "workout_templates_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "food_items" ADD CONSTRAINT "food_items_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_entries" ADD CONSTRAINT "meal_entries_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_entries" ADD CONSTRAINT "meal_entries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_entries" ADD CONSTRAINT "meal_entries_food_item_id_food_items_id_fk" FOREIGN KEY ("food_item_id") REFERENCES "public"."food_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "body_measurements" ADD CONSTRAINT "body_measurements_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "body_weight_entries" ADD CONSTRAINT "body_weight_entries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_workout_set_id_workout_sets_id_fk" FOREIGN KEY ("workout_set_id") REFERENCES "public"."workout_sets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_ai_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_weekly_summaries" ADD CONSTRAINT "ai_weekly_summaries_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_cardio_sessions_user_date" ON "cardio_sessions" USING btree ("user_id","logged_at");--> statement-breakpoint
CREATE INDEX "idx_exercises_user" ON "exercises" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_exercises_muscle" ON "exercises" USING btree ("muscle_group");--> statement-breakpoint
CREATE INDEX "idx_workout_exercises_user_exercise" ON "workout_exercises" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "idx_workout_exercises_session" ON "workout_exercises" USING btree ("workout_session_id");--> statement-breakpoint
CREATE INDEX "idx_workout_sessions_user_date" ON "workout_sessions" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "idx_workout_sets_exercise" ON "workout_sets" USING btree ("workout_exercise_id");--> statement-breakpoint
CREATE INDEX "idx_workout_templates_user" ON "workout_templates" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_food_items_user" ON "food_items" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_food_items_barcode" ON "food_items" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "idx_food_items_usda_fdc" ON "food_items" USING btree ("usda_fdc_id");--> statement-breakpoint
CREATE INDEX "idx_meal_entries_meal" ON "meal_entries" USING btree ("meal_id");--> statement-breakpoint
CREATE INDEX "idx_meal_entries_user_date" ON "meal_entries" USING btree ("user_id","logged_at");--> statement-breakpoint
CREATE INDEX "idx_meals_user_date" ON "meals" USING btree ("user_id","logged_date");--> statement-breakpoint
CREATE INDEX "idx_body_measurements_user_date" ON "body_measurements" USING btree ("user_id","logged_date");--> statement-breakpoint
CREATE INDEX "idx_body_weight_user_date" ON "body_weight_entries" USING btree ("user_id","logged_date");--> statement-breakpoint
CREATE INDEX "idx_personal_records_user_exercise" ON "personal_records" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "idx_ai_conversations_user_date" ON "ai_conversations" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "idx_ai_insights_user_unread" ON "ai_insights" USING btree ("user_id","is_read","generated_at");--> statement-breakpoint
CREATE INDEX "idx_ai_messages_conversation" ON "ai_messages" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "idx_ai_weekly_summaries_user_week" ON "ai_weekly_summaries" USING btree ("user_id","week_start_date");--> statement-breakpoint
CREATE POLICY "user_isolation" ON "user_profiles" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "cardio_sessions" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "exercise_visibility" ON "exercises" AS PERMISSIVE FOR ALL TO public USING (user_id IS NULL OR user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "template_exercises" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "workout_exercises" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "workout_sessions" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "workout_sets" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "workout_templates" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "food_visibility" ON "food_items" AS PERMISSIVE FOR ALL TO public USING (user_id IS NULL OR user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "meal_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "meals" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "body_measurements" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "body_weight_entries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "personal_records" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "ai_conversations" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "ai_insights" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "ai_messages" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);--> statement-breakpoint
CREATE POLICY "user_isolation" ON "ai_weekly_summaries" AS PERMISSIVE FOR ALL TO public USING (user_id = current_setting('app.current_user_id')::uuid) WITH CHECK (user_id = current_setting('app.current_user_id')::uuid);
--> statement-breakpoint
-- Enable pg_trgm for fuzzy food name search (Phase 5)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_food_items_name_trgm ON food_items USING gin (name gin_trgm_ops);