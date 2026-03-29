export type SkillCategory = 'draw' | 'accuracy' | 'speed' | 'transitions' | 'reloads' | 'movement' | 'multi-skill' | 'dry-fire';

export type SkillArea = 'draw' | 'accuracy' | 'trigger-control' | 'recoil-management' | 'target-transitions' | 'reloads' | 'movement' | 'use-of-cover' | 'sight-alignment';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface ParTimes {
  beginner: number;
  intermediate: number;
  advanced: number;
}

export interface DrillDefinition {
  id: string;
  name: string;
  category: SkillCategory;
  skills: SkillArea[];
  description: string;
  setupInstructions: string;
  procedure: string;
  coachingTips: string[];
  parTimes: ParTimes;
  roundCount: number;
  targetCount: number;
  distanceYards: number;
  idpaRelevance: string;
  isDryFire: boolean;
}

export interface DrillLogEntry {
  id: string;
  sessionId: string;
  drillId: string;
  time: number; // seconds
  parTime: number;
  pointsDown: number;
  hits: number;
  misses: number;
  notes: string;
  date: string; // ISO date
}

export interface PracticeSession {
  id: string;
  date: string;
  location: string;
  totalRounds: number;
  totalTime: number;
  notes: string;
  drillEntryIds: string[];
}

export interface SkillScore {
  skill: SkillArea;
  score: number; // 0-100
  trend: 'improving' | 'stable' | 'declining';
  lastUpdated: string;
}

export interface TrainingPlan {
  id: string;
  name: string;
  weekCount: number;
  startDate: string;
  skillFocus: SkillArea[];
  dailyWorkouts: DailyWorkout[];
  createdAt: string;
}

export interface DailyWorkout {
  day: number;
  isDryFire: boolean;
  drills: WorkoutDrill[];
  estimatedRounds: number;
  estimatedMinutes: number;
}

export interface WorkoutDrill {
  drillId: string;
  reps: number;
  targetParTime: number;
  notes: string;
}
