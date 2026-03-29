'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
import { calculateSkillScores, generateTrainingPlan, type SkillAssessment } from '@/lib/training-engine';
import type { TrainingPlan } from '@/types';

export default function PlanPage() {
  const [skillScores, setSkillScores] = useState<SkillAssessment[]>([]);
  const [plan, setPlan] = useState<TrainingPlan | null>(null);
  const [savedPlans, setSavedPlans] = useState<TrainingPlan[]>([]);
  const [generating, setGenerating] = useState(false);

  // Options
  const [weekCount, setWeekCount] = useState('4');
  const [liveDays, setLiveDays] = useState('2');
  const [dryDays, setDryDays] = useState('3');
  const [roundBudget, setRoundBudget] = useState('100');

  useEffect(() => {
    async function load() {
      const logs = await db.drillLogs.toArray();
      const scores = calculateSkillScores(logs);
      setSkillScores(scores);

      const plans = await db.trainingPlans.orderBy('startDate').reverse().toArray();
      setSavedPlans(plans);
    }
    load();
  }, []);

  async function generate() {
    setGenerating(true);
    const newPlan = generateTrainingPlan(skillScores, {
      weekCount: parseInt(weekCount),
      liveDaysPerWeek: parseInt(liveDays),
      dryDaysPerWeek: parseInt(dryDays),
      roundBudgetPerSession: parseInt(roundBudget),
    });
    setPlan(newPlan);
    setGenerating(false);
  }

  async function savePlan() {
    if (!plan) return;
    await db.trainingPlans.add(plan);
    setSavedPlans(prev => [plan, ...prev]);
  }

  const hasData = skillScores.some(s => s.score > 0);

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Training Plan</h1>

      {/* Skill Scores */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Your Skill Profile</CardTitle>
        </CardHeader>
        <CardContent>
          {!hasData ? (
            <p className="text-sm text-muted-foreground">Log some drill sessions first to see your skill profile. The training plan generator uses your performance data to identify weak areas.</p>
          ) : (
            <div className="space-y-2">
              {skillScores
                .sort((a, b) => a.score - b.score)
                .map(s => (
                  <div key={s.skill} className="flex items-center gap-2">
                    <span className="text-xs w-28 text-muted-foreground capitalize">{s.skill.replace('-', ' ')}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          s.score < 30 ? 'bg-red-500' : s.score < 60 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.max(2, s.score)}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono w-8 text-right">{s.score}</span>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Plan */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Generate a Plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Weeks</label>
              <Select value={weekCount} onValueChange={(v) => v && setWeekCount(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 weeks</SelectItem>
                  <SelectItem value="4">4 weeks</SelectItem>
                  <SelectItem value="6">6 weeks</SelectItem>
                  <SelectItem value="8">8 weeks</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Rounds / session</label>
              <Select value={roundBudget} onValueChange={(v) => v && setRoundBudget(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">50 rounds</SelectItem>
                  <SelectItem value="100">100 rounds</SelectItem>
                  <SelectItem value="150">150 rounds</SelectItem>
                  <SelectItem value="200">200 rounds</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Live fire days/week</label>
              <Select value={liveDays} onValueChange={(v) => v && setLiveDays(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="2">2 days</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Dry fire days/week</label>
              <Select value={dryDays} onValueChange={(v) => v && setDryDays(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="2">2 days</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                  <SelectItem value="4">4 days</SelectItem>
                  <SelectItem value="5">5 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={generate} disabled={generating} className="w-full">
            {generating ? 'Generating...' : 'Generate Training Plan'}
          </Button>
        </CardContent>
      </Card>

      {/* Generated Plan */}
      {plan && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <Button size="sm" variant="outline" onClick={savePlan}>Save Plan</Button>
          </div>

          <div className="flex gap-1 flex-wrap">
            {plan.skillFocus.map(s => (
              <Badge key={s} variant="destructive" className="text-xs">{s.replace('-', ' ')}</Badge>
            ))}
            <Badge variant="outline" className="text-xs">Focus areas</Badge>
          </div>

          {renderPlanWorkouts(plan)}
        </div>
      )}

      {/* Saved Plans */}
      {savedPlans.length > 0 && !plan && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Saved Plans</h2>
          {savedPlans.map(p => (
            <Card key={p.id} className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => setPlan(p)}>
              <CardContent className="p-3">
                <p className="font-medium text-sm">{p.name}</p>
                <p className="text-xs text-muted-foreground">
                  Created {new Date(p.createdAt).toLocaleDateString()} - {p.weekCount} weeks
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function renderPlanWorkouts(plan: TrainingPlan) {
  const totalDaysPerWeek = plan.dailyWorkouts.length / plan.weekCount;

  return Array.from({ length: plan.weekCount }, (_, weekIdx) => {
    const weekDays = plan.dailyWorkouts.slice(weekIdx * totalDaysPerWeek, (weekIdx + 1) * totalDaysPerWeek);

    return (
      <Card key={weekIdx}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Week {weekIdx + 1}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {weekDays.map((day, dayIdx) => (
            <div key={dayIdx}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-medium">
                  Day {dayIdx + 1} {day.isDryFire ? '(Dry Fire)' : '(Live Fire)'}
                </span>
                <div className="flex gap-1">
                  {!day.isDryFire && <Badge variant="outline" className="text-[10px]">{day.estimatedRounds} rds</Badge>}
                  <Badge variant="outline" className="text-[10px]">~{day.estimatedMinutes} min</Badge>
                </div>
              </div>
              <div className="space-y-1 ml-2">
                {day.drills.map((drill, drillIdx) => {
                  const drillDef = getDrillById(drill.drillId);
                  return (
                    <div key={drillIdx} className="text-xs flex justify-between text-muted-foreground">
                      <span>{drillDef?.name} x{drill.reps}</span>
                      {drill.targetParTime > 0 && <span className="font-mono">par {drill.targetParTime}s</span>}
                    </div>
                  );
                })}
              </div>
              {dayIdx < weekDays.length - 1 && <Separator className="mt-2" />}
            </div>
          ))}
        </CardContent>
      </Card>
    );
  });
}
