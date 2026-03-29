import Dexie, { type EntityTable } from 'dexie';
import type { DrillDefinition, DrillLogEntry, PracticeSession, TrainingPlan } from '@/types';

const db = new Dexie('IDPATrainer') as Dexie & {
  drills: EntityTable<DrillDefinition, 'id'>;
  drillLogs: EntityTable<DrillLogEntry, 'id'>;
  sessions: EntityTable<PracticeSession, 'id'>;
  trainingPlans: EntityTable<TrainingPlan, 'id'>;
};

db.version(1).stores({
  drills: 'id, name, category, *skills',
  drillLogs: 'id, sessionId, drillId, date',
  sessions: 'id, date',
  trainingPlans: 'id, startDate',
});

export { db };
