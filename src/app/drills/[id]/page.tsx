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
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Drill not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const chartData = history.map(entry => ({
    date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    time: entry.time,
    parTime: entry.parTime,
  }));

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => router.back()} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
        &larr; Back
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">{drill.name}</h1>
        <div className="flex gap-1.5 mt-2 flex-wrap">
          <Badge>{drill.category}</Badge>
          {drill.skills.map(s => (
            <Badge key={s} variant="outline">{s.replace('-', ' ')}</Badge>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{drill.description}</p>

      {/* Setup & Par Times */}
      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Rounds</p>
            <p className="text-lg font-bold">{drill.roundCount || '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Targets</p>
            <p className="text-lg font-bold">{drill.targetCount || '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Distance</p>
            <p className="text-lg font-bold">{drill.distanceYards ? `${drill.distanceYards}yd` : '—'}</p>
          </CardContent>
        </Card>
      </div>

      {/* Par Times */}
      {drill.parTimes.beginner > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Par Times</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Beginner</span>
              <span className="font-mono">{drill.parTimes.beginner}s</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Intermediate</span>
              <span className="font-mono">{drill.parTimes.intermediate}s</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Advanced</span>
              <span className="font-mono">{drill.parTimes.advanced}s</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Setup */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Setup</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm">{drill.setupInstructions}</p>
        </CardContent>
      </Card>

      {/* Procedure */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Procedure</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm">{drill.procedure}</p>
        </CardContent>
      </Card>

      {/* Coaching Tips */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Coaching Tips</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <ul className="space-y-2">
            {drill.coachingTips.map((tip, i) => (
              <li key={i} className="text-sm flex gap-2">
                <span className="text-primary shrink-0 mt-0.5">&#8226;</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* IDPA Relevance */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Why This Matters for IDPA</CardTitle>
        </CardHeader>
        <CardContent className="pb-3">
          <p className="text-sm">{drill.idpaRelevance}</p>
        </CardContent>
      </Card>

      {/* Performance History */}
      {history.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Your Performance</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="time" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} name="Your Time" />
                  {chartData[0]?.parTime > 0 && (
                    <Line type="monotone" dataKey="parTime" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" strokeWidth={1} dot={false} name="Par Time" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Best</p>
                <p className="font-mono font-medium">{Math.min(...history.map(h => h.time)).toFixed(2)}s</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Average</p>
                <p className="font-mono font-medium">{(history.reduce((s, h) => s + h.time, 0) / history.length).toFixed(2)}s</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Attempts</p>
                <p className="font-mono font-medium">{history.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Link href={`/session/new?drill=${drill.id}`} className={cn(buttonVariants({ size: "lg" }), "w-full h-12")}>
        Log This Drill
      </Link>
    </div>
  );
}
