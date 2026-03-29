'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { db } from '@/db/database';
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">IDPA Trainer</h1>
        <p className="text-sm text-muted-foreground">Train smarter. Shoot better.</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{stats.totalSessions}</p>
            <p className="text-xs text-muted-foreground">Sessions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{stats.totalRounds.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Rounds</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{stats.thisWeekSessions}</p>
            <p className="text-xs text-muted-foreground">This Week</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/session/new" className={cn(buttonVariants({ size: "lg" }), "h-14")}>
          Start Session
        </Link>
        <Link href="/drills" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-14")}>
          Browse Drills
        </Link>
      </div>

      {/* Recent Sessions */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Recent Sessions</h2>
        {stats.recentSessions.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              <p className="mb-2">No sessions yet</p>
              <p className="text-sm">Start your first training session to begin tracking your progress.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {stats.recentSessions.map((session) => (
              <Link key={session.id} href={`/history/${session.id}`}>
                <Card className="hover:bg-accent/50 transition-colors">
                  <CardContent className="p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">{new Date(session.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                        <p className="text-sm text-muted-foreground">{session.location || 'Range Session'}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary">{session.totalRounds} rds</Badge>
                        <p className="text-xs text-muted-foreground mt-1">{session.entries.length} drills</p>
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
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Training Tip</CardTitle>
        </CardHeader>
        <CardContent className="pb-4">
          <p className="text-sm">{getRandomTip()}</p>
        </CardContent>
      </Card>
    </div>
  );
}

const TIPS = [
  "Dry fire at least 3x per week. It's free and builds the same neural pathways as live fire.",
  "Focus on your draw from concealment — it's the single biggest time saver in IDPA.",
  "On your 1911: Practice disengaging the thumb safety during every single draw, live and dry.",
  "Track your par times. If you can't measure it, you can't improve it.",
  "The Wall Drill (dry fire) is the #1 cure for trigger flinch and anticipation.",
  "IDPA cover rules cost 3 seconds per infraction — more expensive than a miss. Practice using cover correctly.",
  "Video your practice sessions. You'll spot inefficiencies you can't feel.",
  "Consistency beats speed. A 2.0s draw every time beats a 1.5s draw that's sometimes 3.0s.",
  "Practice tactical reloads with retention at home — it's an IDPA-specific skill that many shooters neglect.",
  "Before each range session, pick 2-3 specific drills and skills to focus on. Don't just blast ammo.",
];

function getRandomTip() {
  return TIPS[Math.floor(Math.random() * TIPS.length)];
}
