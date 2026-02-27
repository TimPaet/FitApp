export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type PrimaryGoal = 'lose_fat' | 'build_muscle' | 'maintain' | 'improve_performance';
export type BiologicalSex = 'male' | 'female';

export interface TDEEInput {
  weightKg: number;
  heightCm: number;
  ageYears: number;           // use 30 as default if date_of_birth not collected
  biologicalSex: BiologicalSex;
  activityLevel: ActivityLevel;
  primaryGoal: PrimaryGoal;
}

export interface MacroTargets {
  dailyCalorieTarget: number;
  dailyProteinTargetG: number;
  dailyCarbsTargetG: number;
  dailyFatTargetG: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

const GOAL_CALORIE_ADJUSTMENTS: Record<PrimaryGoal, number> = {
  lose_fat: -500,
  build_muscle: +250,
  maintain: 0,
  improve_performance: +100,
};

export function calculateMacroTargets(input: TDEEInput): MacroTargets {
  // Mifflin-St Jeor BMR
  const bmr =
    input.biologicalSex === 'male'
      ? 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears + 5
      : 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears - 161;

  const tdee = bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];
  const dailyCalorieTarget = Math.round(tdee + GOAL_CALORIE_ADJUSTMENTS[input.primaryGoal]);

  // Macro split: protein 30%, carbs 40%, fat 30% (reasonable defaults)
  const dailyProteinTargetG = Math.round((dailyCalorieTarget * 0.30) / 4);   // 4 kcal/g
  const dailyCarbsTargetG   = Math.round((dailyCalorieTarget * 0.40) / 4);   // 4 kcal/g
  const dailyFatTargetG     = Math.round((dailyCalorieTarget * 0.30) / 9);   // 9 kcal/g

  return { dailyCalorieTarget, dailyProteinTargetG, dailyCarbsTargetG, dailyFatTargetG };
}
