export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type PrimaryGoal = 'lose_fat' | 'build_muscle' | 'maintain' | 'improve_performance';
export type BiologicalSex = 'male' | 'female';
export type WeightUnit = 'kg' | 'lbs';
export type DistanceUnit = 'km' | 'miles';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string | null;
  dateOfBirth: string | null;
  biologicalSex: BiologicalSex | null;
  heightCm: string | null;
  activityLevel: ActivityLevel | null;
  primaryGoal: PrimaryGoal;
  goalDescription: string | null;
  startingWeightKg: string | null;
  targetWeightKg: string | null;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  onboardingCompleted: boolean;
  dailyCalorieTarget: number | null;
  dailyProteinTargetG: string | null;
  dailyCarbsTargetG: string | null;
  dailyFatTargetG: string | null;
}
