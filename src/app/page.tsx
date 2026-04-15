'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { db } from '@/db/database';
import { CrosshairIcon, TargetIcon, TimerIcon, FireIcon, LightningIcon, BulletIcon } from '@/components/icons';
import type { PracticeSession, DrillLogEntry } from '@/types';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalSessions: 0,
    totalRounds: 0,
    recentSessions: [] as (PracticeSession & { entries: DrillLogEntry[] })[],
    thisWeekSessions: 0,
  });

  useEffect(() => {
    async function loadStats() {
      const sessions = await db.sessions.orderBy('date').reverse().toArray();
      const totalRounds = sessions.reduce((sum, s) => sum + s.totalRounds, 0);

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const thisWeek = sessions.filter(s => new Date(s.date) >= weekAgo);

      const recent = sessions.slice(0, 3);
      const recentWithEntries = await Promise.all(
        recent.map(async (session) => {
          const entries = await db.drillLogs.where('sessionId').equals(session.id).toArray();
          return { ...session, entries };
        })
      );

      setStats({
        totalSessions: sessions.length,
        totalRounds: totalRounds,
        recentSessions: recentWithEntries,
        thisWeekSessions: thisWeek.length,
      });
    }
    loadStats();
  }, []);

  return (
    <div className="p-4 space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border border-primary/10 p-6">
        <CrosshairIcon className="absolute -right-4 -top-4 w-32 h-32 text-primary/10" />
        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight">IDPA Trainer</h1>
          <p className="text-sm text-muted-foreground mt-1">Train smarter. Shoot better.</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-3 text-center">
            <TargetIcon className="w-5 h-5 text-primary mx-auto mb-1.5 opacity-70" />
            <p className="text-2xl font-bold tabular-nums">{stats.totalSessions}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Sessions</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-3 text-center">
            <BulletIcon className="w-5 h-5 text-primary mx-auto mb-1.5 opacity-70" />
            <p className="text-2xl font-bold tabular-nums">{stats.totalRounds.toLocaleString()}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Rounds</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-3 text-center">
            <FireIcon className="w-5 h-5 text-primary mx-auto mb-1.5 opacity-70" />
            <p className="text-2xl font-bold tabular-nums">{stats.thisWeekSessions}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">This Week</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/session/new" className={cn(buttonVariants({ size: "lg" }), "h-14 gap-2 text-base font-semibold")}>
          <LightningIcon className="w-5 h-5" />
          Start Session
        </Link>
        <Link href="/drills" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-14 gap-2 text-base")}>
          <CrosshairIcon className="w-5 h-5" />
          Browse Drills
        </Link>
      </div>

      {/* Recent Sessions */}
      <div>
        <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">Recent Sessions</h2>
        {stats.recentSessions.length === 0 ? (
          <Card className="bg-card/30 border-dashed border-border/50">
            <CardContent className="p-8 text-center">
              <TargetIcon className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">No sessions yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Start your first training session to begin tracking your progress.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {stats.recentSessions.map((session) => (
              <Link key={session.id} href={`/history/${session.id}`}>
                <Card className="bg-card/50 border-border/50 hover:bg-card/80 hover:border-primary/20 transition-all">
                  <CardContent className="p-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                          <TimerIcon className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{new Date(session.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                          <p className="text-xs text-muted-foreground">{session.location || 'Range Session'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="font-mono text-[10px]">{session.totalRounds} rds</Badge>
                        <p className="text-[10px] text-muted-foreground mt-1">{session.entries.length} drills</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Training Tips */}
      <Card className="bg-gradient-to-br from-card/80 to-card/40 border-border/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <LightningIcon className="w-3 h-3 text-primary" />
            Training Tip
          </CardTitle>
        </CardHeader>
        <CardContent className="pb-4">
          <p className="text-sm leading-relaxed">{getRandomTip()}</p>
        </CardContent>
      </Card>
    </div>
  );
}

const TIPS = [
  "Dry fire at least 3x per week. It's free and builds the same neural pathways as live fire.",
  "Focus on your draw from concealment \u2014 it's the single biggest time saver in IDPA.",
  "On your 1911: Practice disengaging the thumb safety during every single draw, live and dry.",
  "Track your par times. If you can't measure it, you can't improve it.",
  "The Wall Drill (dry fire) is the #1 cure for trigger flinch and anticipation.",
  "IDPA cover rules cost 3 seconds per infraction \u2014 more expensive than a miss. Practice using cover correctly.",
  "Video your practice sessions. You'll spot inefficiencies you can't feel.",
  "Consistency beats speed. A 2.0s draw every time beats a 1.5s draw that's sometimes 3.0s.",
  "Practice tactical reloads with retention at home \u2014 it's an IDPA-specific skill that many shooters neglect.",
  "Before each range session, pick 2-3 specific drills and skills to focus on. Don't just blast ammo.",
];

function getRandomTip() {
  return TIPS[Math.floor(Math.random() * TIPS.length)];
}
