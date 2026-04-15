'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
import { TargetIcon, BulletIcon, TimerIcon, CATEGORY_ICONS } from '@/components/icons';
import type { PracticeSession, DrillLogEntry } from '@/types';

export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [entries, setEntries] = useState<DrillLogEntry[]>([]);

  useEffect(() => {
    async function load() {
      const s = await db.sessions.get(id);
      if (s) {
        setSession(s);
        const e = await db.drillLogs.where('sessionId').equals(id).toArray();
        setEntries(e);
      }
    }
    load();
  }, [id]);

  if (!session) {
    return (
      <div className="p-4 text-center pt-20">
        <TimerIcon className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4 animate-pulse" />
        <p className="text-muted-foreground">Loading session...</p>
      </div>
    );
  }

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
        <TimerIcon className="absolute -right-4 -bottom-4 w-24 h-24 text-primary/5" />
        <div className="relative">
          <h1 className="text-xl font-bold tracking-tight">
            {new Date(session.date).toLocaleDateString('en-US', {
              weekday: 'long', month: 'long', day: 'numeric'
            })}
          </h1>
          {session.location && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {session.location}
            </p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <BulletIcon className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-bold tabular-nums">{session.totalRounds}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Rounds</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <TargetIcon className="w-4 h-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-bold tabular-nums">{entries.length}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Drills</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-3 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-primary mx-auto mb-1">
              <path d="m6 9 6 6 6-6" />
            </svg>
            <p className="text-lg font-bold tabular-nums">
              {entries.reduce((sum, e) => sum + e.pointsDown, 0)}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Pts Down</p>
          </CardContent>
        </Card>
      </div>

      {session.notes && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Session Notes</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <p className="text-sm leading-relaxed">{session.notes}</p>
          </CardContent>
        </Card>
      )}

      <Separator className="bg-border/30" />

      <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Drill Log</h2>
      <div className="space-y-2">
        {entries.map(entry => {
          const drill = getDrillById(entry.drillId);
          const overPar = drill && drill.parTimes.beginner > 0 ? entry.time > drill.parTimes.beginner : false;
          const IconComponent = drill ? CATEGORY_ICONS[drill.category] : null;
          return (
            <Card key={entry.id} className="bg-card/50 border-border/50">
              <CardContent className="p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {IconComponent && (
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <IconComponent className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{drill?.name || 'Unknown Drill'}</p>
                      <div className="flex gap-1.5 mt-1 flex-wrap">
                        {entry.pointsDown > 0 && (
                          <Badge variant="destructive" className="text-[10px] h-4 px-1.5">{entry.pointsDown} PD</Badge>
                        )}
                        {entry.misses > 0 && (
                          <Badge variant="destructive" className="text-[10px] h-4 px-1.5">{entry.misses} miss</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-mono font-bold text-lg ${overPar ? 'text-red-400' : 'text-green-400'}`}>
                      {entry.time.toFixed(2)}s
                    </p>
                    {drill && drill.parTimes.beginner > 0 && (
                      <p className="text-[10px] text-muted-foreground font-mono">par {drill.parTimes.beginner}s</p>
                    )}
                  </div>
                </div>
                {entry.notes && (
                  <p className="text-xs text-muted-foreground mt-2 pl-10">{entry.notes}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
