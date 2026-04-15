'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { getDrillById } from '@/db/seed-drills';
import { db } from '@/db/database';
import { CATEGORY_ICONS, TargetIcon, BulletIcon, LightningIcon } from '@/components/icons';
import type { DrillLogEntry } from '@/types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function DrillDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const drill = getDrillById(id);
  const [history, setHistory] = useState<DrillLogEntry[]>([]);

  useEffect(() => {
    if (!drill) return;
    db.drillLogs
      .where('drillId')
      .equals(drill.id)
      .sortBy('date')
      .then(setHistory);
  }, [drill]);

  if (!drill) {
    return (
      <div className="p-4 text-center pt-20">
        <TargetIcon className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
        <p className="text-muted-foreground">Drill not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const IconComponent = CATEGORY_ICONS[drill.category];
  const chartData = history.map(entry => ({
    date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    time: entry.time,
    parTime: entry.parTime,
  }));

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => router.back()} className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back
      </button>

      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-card via-card/80 to-card/50 border border-border/50 p-5">
        {IconComponent && <IconComponent className="absolute -right-6 -bottom-6 w-28 h-28 text-primary/5" />}
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight">{drill.name}</h1>
          <div className="flex gap-1.5 mt-2 flex-wrap">
            <Badge className="bg-primary/15 text-primary border-primary/20 hover:bg-primary/20">{drill.category}</Badge>
            {drill.skills.map(s => (
              <Badge key={s} variant="outline" className="text-[10px] border-border/50 text-muted-foreground">{s.replace('-', ' ')}</Badge>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{drill.description}</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <BulletIcon className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
            <p className="text-lg font-bold tabular-nums">{drill.roundCount || '\u2014'}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Rounds</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <TargetIcon className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
            <p className="text-lg font-bold tabular-nums">{drill.targetCount || '\u2014'}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Targets</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <MeasureIcon className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
            <p className="text-lg font-bold tabular-nums">{drill.distanceYards ? `${drill.distanceYards}yd` : '\u2014'}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Distance</p>
          </CardContent>
        </Card>
      </div>

      {/* Par Times */}
      {drill.parTimes.beginner > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <LightningIcon className="w-3 h-3 text-primary" />
              Par Times
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3 space-y-2">
            <ParTimeRow label="Beginner" time={drill.parTimes.beginner} color="text-green-400" />
            <ParTimeRow label="Intermediate" time={drill.parTimes.intermediate} color="text-yellow-400" />
            <ParTimeRow label="Advanced" time={drill.parTimes.advanced} color="text-red-400" />
          </CardContent>
        </Card>
      )}

      {/* Setup */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Setup</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm leading-relaxed">{drill.setupInstructions}</p>
        </CardContent>
      </Card>

      {/* Procedure */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Procedure</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm leading-relaxed">{drill.procedure}</p>
        </CardContent>
      </Card>

      {/* Coaching Tips */}
      <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-primary flex items-center gap-1.5">
            <LightningIcon className="w-3 h-3" />
            Coaching Tips
          </CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <ul className="space-y-2.5">
            {drill.coachingTips.map((tip, i) => (
              <li key={i} className="text-sm flex gap-2.5 leading-relaxed">
                <span className="text-primary shrink-0 mt-1 w-1 h-1 rounded-full bg-primary inline-block" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* IDPA Relevance */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Why This Matters for IDPA</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm leading-relaxed">{drill.idpaRelevance}</p>
        </CardContent>
      </Card>

      {/* Performance History */}
      {history.length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Your Performance</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} stroke="rgba(255,255,255,0.1)" />
                  <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} stroke="rgba(255,255,255,0.1)" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(20,20,30,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="time" stroke="#d4a854" strokeWidth={2} dot={{ r: 3, fill: '#d4a854' }} name="Your Time" />
                  {chartData[0]?.parTime > 0 && (
                    <Line type="monotone" dataKey="parTime" stroke="rgba(255,255,255,0.2)" strokeDasharray="5 5" strokeWidth={1} dot={false} name="Par Time" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <Separator className="my-3 bg-border/30" />
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Best</p>
                <p className="font-mono font-semibold text-green-400">{Math.min(...history.map(h => h.time)).toFixed(2)}s</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Average</p>
                <p className="font-mono font-semibold">{(history.reduce((s, h) => s + h.time, 0) / history.length).toFixed(2)}s</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Attempts</p>
                <p className="font-mono font-semibold">{history.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Link href={`/session/new?drill=${drill.id}`} className={cn(buttonVariants({ size: "lg" }), "w-full h-12 gap-2 text-base font-semibold")}>
        <LightningIcon className="w-4 h-4" />
        Log This Drill
      </Link>
    </div>
  );
}

function ParTimeRow({ label, time, color }: { label: string; time: number; color: string }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono font-semibold ${color}`}>{time}s</span>
    </div>
  );
}

function MeasureIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2 12h20" />
      <path d="M6 8v8" />
      <path d="M18 8v8" />
      <path d="M12 10v4" />
    </svg>
  );
}
