'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
import type { PracticeSession, DrillLogEntry, SkillArea } from '@/types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function HistoryPage() {
  const [sessions, setSessions] = useState<(PracticeSession & { entries: DrillLogEntry[] })[]>([]);
  const [allLogs, setAllLogs] = useState<DrillLogEntry[]>([]);

  useEffect(() => {
    async function load() {
      const allSessions = await db.sessions.orderBy('date').reverse().toArray();
      const withEntries = await Promise.all(
        allSessions.map(async s => {
          const entries = await db.drillLogs.where('sessionId').equals(s.id).toArray();
          return { ...s, entries };
        })
      );
      setSessions(withEntries);
      setAllLogs(await db.drillLogs.orderBy('date').toArray());
    }
    load();
  }, []);

  // Skill distribution from all drill logs
  const skillCounts: Record<string, number> = {};
  allLogs.forEach(log => {
    const drill = getDrillById(log.drillId);
    drill?.skills.forEach(skill => {
      skillCounts[skill] = (skillCounts[skill] || 0) + 1;
    });
  });
  const skillData = Object.entries(skillCounts)
    .map(([skill, count]) => ({ skill: skill.replace('-', ' '), count }))
    .sort((a, b) => b.count - a.count);

  // Rounds over time
  const roundsOverTime = sessions
    .slice()
    .reverse()
    .map(s => ({
      date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      rounds: s.totalRounds,
    }));

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">History</h1>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <p className="mb-2">No sessions recorded yet</p>
            <Link href="/session/new" className={cn(buttonVariants(), "mt-2")}>
              Start Your First Session
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Overview Charts */}
          {allLogs.length >= 2 && (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Rounds Per Session</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={roundsOverTime}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="rounds" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Skills Trained</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis dataKey="skill" type="category" tick={{ fontSize: 10 }} width={90} />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Session List */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3">All Sessions</h2>
            <div className="space-y-2">
              {sessions.map(session => (
                <Link key={session.id} href={`/history/${session.id}`}>
                  <Card className="hover:bg-accent/50 transition-colors mb-2">
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">
                            {new Date(session.date).toLocaleDateString('en-US', {
                              weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
                            })}
                          </p>
                          <p className="text-sm text-muted-foreground">{session.location || 'Range Session'}</p>
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {[...new Set(session.entries.map(e => getDrillById(e.drillId)?.category).filter(Boolean))].map(cat => (
                              <Badge key={cat} variant="outline" className="text-[10px]">{cat}</Badge>
                            ))}
                          </div>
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
          </div>
        </>
      )}
    </div>
  );
}
