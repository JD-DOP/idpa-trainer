import type { SkillArea, TrainingPlan, DailyWorkout, WorkoutDrill, DrillLogEntry } from '@/types';
import { DRILL_LIBRARY, getDrillsBySkill } from '@/db/seed-drills';

// IDPA skill weights — higher = more important for IDPA performance
const SKILL_WEIGHTS: Record<SkillArea, number> = {
  'draw': 1.5,
  'accuracy': 1.4,
  'trigger-control': 1.3,
  'recoil-management': 1.2,
  'target-transitions': 1.3,
  'reloads': 1.3,
  'movement': 1.1,
  'use-of-cover': 1.3,
  'sight-alignment': 1.2,
};

export interface SkillAssessment {
  skill: SkillArea;
  score: number; // 0-100
}

export function calculateSkillScores(logs: DrillLogEntry[]): SkillAssessment[] {
  const skills: SkillArea[] = ['draw', 'accuracy', 'trigger-control', 'recoil-management', 'target-transitions', 'reloads', 'movement', 'use-of-cover', 'sight-alignment'];

  return skills.map(skill => {
    const relevantDrills = DRILL_LIBRARY.filter(d => d.skills.includes(skill));
    const relevantLogs = logs.filter(log => relevantDrills.some(d => d.id === log.drillId));

    if (relevantLogs.length === 0) return { skill, score: 0 };

    // Score based on how close to par times the user performs
    let totalScore = 0;
    let count = 0;

    relevantLogs.forEach(log => {
      const drill = relevantDrills.find(d => d.id === log.drillId);
      if (!drill || drill.parTimes.beginner === 0) return;

      const parRange = drill.parTimes.beginner - drill.parTimes.advanced;
      if (parRange <= 0) return;

      // Score: 100 = advanced par, 50 = beginner par, 0 = 2x beginner par
      const timeScore = Math.max(0, Math.min(100,
        100 - ((log.time - drill.parTimes.advanced) / parRange) * 50
      ));

      // Penalty for points down and misses
      const accuracyPenalty = (log.pointsDown * 2) + (log.misses * 10);
      const finalScore = Math.max(0, timeScore - accuracyPenalty);

      totalScore += finalScore;
      count++;
    });

    return { skill, score: count > 0 ? Math.round(totalScore / count) : 0 };
  });
}

export function generateTrainingPlan(
  skillScores: SkillAssessment[],
  options: {
    weekCount: number;
    liveDaysPerWeek: number;
    dryDaysPerWeek: number;
    roundBudgetPerSession: number;
  }
): TrainingPlan {
  const { weekCount, liveDaysPerWeek, dryDaysPerWeek, roundBudgetPerSession } = options;

  // Find weakest skills (weighted by IDPA importance)
  const weightedScores = skillScores.map(s => ({
    ...s,
    weightedScore: s.score / SKILL_WEIGHTS[s.skill],
  })).sort((a, b) => a.weightedScore - b.weightedScore);

  const focusSkills = weightedScores.slice(0, 3).map(s => s.skill);
  const maintenanceSkills = weightedScores.slice(3).map(s => s.skill);

  const dailyWorkouts: DailyWorkout[] = [];
  let dayNum = 0;

  for (let week = 0; week < weekCount; week++) {
    // Live fire days
    for (let d = 0; d < liveDaysPerWeek; d++) {
      dayNum++;
      const workout = buildLiveFireDay(focusSkills, maintenanceSkills, roundBudgetPerSession, week, weekCount);
      dailyWorkouts.push({ ...workout, day: dayNum, isDryFire: false });
    }

    // Dry fire days
    for (let d = 0; d < dryDaysPerWeek; d++) {
      dayNum++;
      const workout = buildDryFireDay(focusSkills);
      dailyWorkouts.push({ ...workout, day: dayNum, isDryFire: true });
    }
  }

  return {
    id: crypto.randomUUID(),
    name: `${weekCount}-Week Plan: ${focusSkills.map(s => s.replace('-', ' ')).join(', ')}`,
    weekCount,
    startDate: new Date().toISOString(),
    skillFocus: focusSkills,
    dailyWorkouts,
    createdAt: new Date().toISOString(),
  };
}

function buildLiveFireDay(
  focusSkills: SkillArea[],
  maintenanceSkills: SkillArea[],
  roundBudget: number,
  currentWeek: number,
  totalWeeks: number,
): Omit<DailyWorkout, 'day' | 'isDryFire'> {
  const drills: WorkoutDrill[] = [];
  let roundsUsed = 0;

  // Warm-up: Draw drill (always)
  const warmup = DRILL_LIBRARY.find(d => d.id === 'draw-first-shot')!;
  drills.push({ drillId: warmup.id, reps: 5, targetParTime: warmup.parTimes.beginner, notes: 'Warm-up' });
  roundsUsed += warmup.roundCount * 5;

  // Focus block: 60% of remaining budget
  const focusBudget = (roundBudget - roundsUsed) * 0.6;
  const focusDrills = focusSkills.flatMap(skill =>
    DRILL_LIBRARY.filter(d => d.skills.includes(skill) && !d.isDryFire && d.roundCount > 0)
  );
  const uniqueFocusDrills = [...new Map(focusDrills.map(d => [d.id, d])).values()];

  let focusRoundsUsed = 0;
  for (const drill of uniqueFocusDrills.slice(0, 3)) {
    const reps = Math.max(1, Math.floor((focusBudget / 3) / drill.roundCount));
    if (focusRoundsUsed + drill.roundCount * reps > focusBudget) continue;

    // Progress par times across weeks
    const progressFactor = 1 - (currentWeek / totalWeeks) * 0.15;
    const targetPar = drill.parTimes.beginner * progressFactor;

    drills.push({ drillId: drill.id, reps, targetParTime: parseFloat(targetPar.toFixed(2)), notes: 'Focus' });
    focusRoundsUsed += drill.roundCount * reps;
    roundsUsed += drill.roundCount * reps;
  }

  // Maintenance block: 25% of remaining budget
  const maintBudget = (roundBudget - roundsUsed) * 0.8;
  const maintDrills = maintenanceSkills.flatMap(skill =>
    DRILL_LIBRARY.filter(d => d.skills.includes(skill) && !d.isDryFire && d.roundCount > 0)
  );
  const uniqueMaintDrills = [...new Map(maintDrills.map(d => [d.id, d])).values()];

  for (const drill of uniqueMaintDrills.slice(0, 2)) {
    const reps = Math.max(1, Math.floor(maintBudget / 2 / drill.roundCount));
    if (roundsUsed + drill.roundCount * reps > roundBudget) continue;
    drills.push({ drillId: drill.id, reps, targetParTime: drill.parTimes.beginner, notes: 'Maintenance' });
    roundsUsed += drill.roundCount * reps;
  }

  return {
    drills,
    estimatedRounds: roundsUsed,
    estimatedMinutes: drills.length * 5 + 10,
  };
}

function buildDryFireDay(focusSkills: SkillArea[]): Omit<DailyWorkout, 'day' | 'isDryFire'> {
  const dryDrills = DRILL_LIBRARY.filter(d => d.isDryFire);
  const drills: WorkoutDrill[] = [];

  // Always include wall drill
  const wallDrill = dryDrills.find(d => d.id === 'wall-drill');
  if (wallDrill) {
    drills.push({ drillId: wallDrill.id, reps: 50, targetParTime: 0, notes: 'Warm-up: 50 trigger presses' });
  }

  // Add draw practice
  const drawDrill = dryDrills.find(d => d.id === 'dry-draw-presentation');
  if (drawDrill) {
    drills.push({ drillId: drawDrill.id, reps: 25, targetParTime: drawDrill.parTimes.beginner, notes: 'Draw practice' });
  }

  // Add reload practice
  const reloadDrill = dryDrills.find(d => d.id === 'dry-reload-practice');
  if (reloadDrill) {
    drills.push({ drillId: reloadDrill.id, reps: 20, targetParTime: reloadDrill.parTimes.beginner, notes: 'Reload practice' });
  }

  // Trigger prep
  const triggerDrill = dryDrills.find(d => d.id === 'dry-trigger-prep');
  if (triggerDrill) {
    drills.push({ drillId: triggerDrill.id, reps: 30, targetParTime: 0, notes: 'Trigger control' });
  }

  return {
    drills,
    estimatedRounds: 0,
    estimatedMinutes: 20,
  };
}
