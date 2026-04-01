'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
import { BrainIcon, LightningIcon, TargetIcon, FireIcon, EyeIcon, CATEGORY_ICONS } from '@/components/icons';
import { calculateSkillScores, generateTrainingPlan, type SkillAssessment } from '@/lib/training-engine';
import type { TrainingPlan } from '@/types';

const SKILL_COLORS: Record<string, string> = {
  'draw': 'bg-blue-400',
  'accuracy': 'bg-green-400',
  'trigger-control': 'bg-emerald-400',
  'recoil-management': 'bg-orange-400',
  'target-transitions': 'bg-purple-400',
  'reloads': 'bg-amber-400',
  'movement': 'bg-teal-400',
  'use-of-cover': 'bg-cyan-400',
  'sight-alignment': 'bg-pink-400',
};

export default function PlanPage() {
  const [skillScores, setSkillScores] = useState<SkillAssessment[]>([]);
  const [plan, setPlan] = useState<TrainingPlan | null>(null);
  const [savedPlans, setSavedPlans] = useState<TrainingPlan[]>([]);
  const [generating, setGenerating] = useState(false);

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
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <BrainIcon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Training Plan</h1>
          <p className="text-xs text-muted-foreground">AI-powered training recommendations</p>
        </div>
      </div>

      {/* Skill Scores */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TargetIcon className="w-3 h-3 text-primary" />
            Your Skill Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!hasData ? (
            <div className="text-center py-4">
              <TargetIcon className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Log some drill sessions first to see your skill profile.</p>
              <p className="text-xs text-muted-foreground/70 mt-1">The generator uses your performance data to identify weak areas.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {skillScores
                .sort((a, b) => a.score - b.score)
                .map(s => (
                  <div key={s.skill} className="flex items-center gap-2">
                    <span className="text-[10px] w-24 text-muted-foreground capitalize truncate">{s.skill.replace('-', ' ')}</span>
                    <div className="flex-1 h-1.5 bg-muted/30 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          s.score < 30 ? 'bg-red-400' : s.score < 60 ? 'bg-yellow-400' : 'bg-green-400'
                        }`}
                        style={{ width: `${Math.max(2, s.score)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono w-6 text-right text-muted-foreground">{s.score}</span>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Plan */}
      <Card className="bg-gradient-to-br from-card/80 to-card/40 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <LightningIcon className="w-3 h-3 text-primary" />
            Generate a Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Weeks</label>
              <Select value={weekCount} onValueChange={(v) => v && setWeekCount(v)}>
                <SelectTrigger className="bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 weeks</SelectItem>
                  <SelectItem value="4">4 weeks</SelectItem>
                  <SelectItem value="6">6 weeks</SelectItem>
                  <SelectItem value="8">8 weeks</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Rounds / session</label>
              <Select value={roundBudget} onValueChange={(v) => v && setRoundBudget(v)}>
                <SelectTrigger className="bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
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
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Live fire days/week</label>
              <Select value={liveDays} onValueChange={(v) => v && setLiveDays(v)}>
                <SelectTrigger className="bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 day</SelectItem>
                  <SelectItem value="2">2 days</SelectItem>
                  <SelectItem value="3">3 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Dry fire days/week</label>
              <Select value={dryDays} onValueChange={(v) => v && setDryDays(v)}>
                <SelectTrigger className="bg-background/50 border-border/50"><SelectValue /></SelectTrigger>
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
          <Button onClick={generate} disabled={generating} className="w-full gap-2">
            {generating ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <BrainIcon className="w-4 h-4" />
                Generate Training Plan
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Generated Plan */}
      {plan && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <Button size="sm" variant="outline" onClick={savePlan} className="gap-1.5 border-border/50">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Save
            </Button>
          </div>

          <div className="flex gap-1 flex-wrap">
            {plan.skillFocus.map(s => (
              <Badge key={s} className="text-[10px] bg-red-500/15 text-red-400 border-red-500/20">{s.replace('-', ' ')}</Badge>
            ))}
            <Badge variant="outline" className="text-[10px] border-border/50 text-muted-foreground">Focus areas</Badge>
          </div>

          {renderPlanWorkouts(plan)}
        </div>
      )}

      {/* Saved Plans */}
      {savedPlans.length > 0 && !plan && (
        <div className="space-y-3">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Saved Plans</h2>
          {savedPlans.map(p => (
            <Card key={p.id} className="bg-card/50 border-border/50 cursor-pointer hover:bg-card/80 hover:border-primary/20 transition-all" onClick={() => setPlan(p)}>
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <BrainIcon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">{p.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Created {new Date(p.createdAt).toLocaleDateString()} \u2014 {p.weekCount} weeks
                  </p>
                </div>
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
      <Card key={weekIdx} className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Week {weekIdx + 1}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {weekDays.map((day, dayIdx) => (
            <div key={dayIdx}>
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  {day.isDryFire ? (
                    <EyeIcon className="w-3 h-3 text-yellow-400" />
                  ) : (
                    <FireIcon className="w-3 h-3 text-orange-400" />
                  )}
                  Day {dayIdx + 1} {day.isDryFire ? '(Dry Fire)' : '(Live Fire)'}
                </span>
                <div className="flex gap-1">
                  {!day.isDryFire && <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-border/50 font-mono">{day.estimatedRounds} rds</Badge>}
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-border/50 font-mono">~{day.estimatedMinutes}m</Badge>
                </div>
              </div>
              <div className="space-y-1 ml-5">
                {day.drills.map((drill, drillIdx) => {
                  const drillDef = getDrillById(drill.drillId);
                  return (
                    <div key={drillIdx} className="text-xs flex justify-between text-muted-foreground">
                      <span className="truncate">{drillDef?.name} <span className="text-muted-foreground/50">x{drill.reps}</span></span>
                      {drill.targetParTime > 0 && <span className="font-mono text-primary/70 shrink-0 ml-2">par {drill.targetParTime}s</span>}
                    </div>
                  );
                })}
              </div>
              {dayIdx < weekDays.length - 1 && <Separator className="mt-3 bg-border/20" />}
            </div>
          ))}
        </CardContent>
      </Card>
    );
  });
}
