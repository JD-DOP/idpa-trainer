'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
import { TimerIcon, TrendUpIcon, TargetIcon, LightningIcon, CATEGORY_ICONS } from '@/components/icons';
import type { PracticeSession, DrillLogEntry } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <TrendUpIcon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">History</h1>
          <p className="text-xs text-muted-foreground">{sessions.length} session{sessions.length !== 1 ? 's' : ''} recorded</p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <Card className="bg-card/30 border-dashed border-border/50">
          <CardContent className="p-8 text-center">
            <TimerIcon className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">No sessions recorded yet</p>
            <p className="text-sm text-muted-foreground/70 mt-1 mb-4">Start training to see your progress here.</p>
            <Link href="/session/new" className={cn(buttonVariants(), "gap-2")}>
              <LightningIcon className="w-4 h-4" />
              Start Your First Session
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Overview Charts */}
          {allLogs.length >= 2 && (
            <>
              <Card className="bg-card/50 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Rounds Per Session</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={roundsOverTime}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} stroke="rgba(255,255,255,0.1)" />
                        <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} stroke="rgba(255,255,255,0.1)" />
                        <Tooltip contentStyle={{ backgroundColor: 'rgba(20,20,30,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="rounds" fill="#d4a854" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card/50 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Skills Trained</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis type="number" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} stroke="rgba(255,255,255,0.1)" />
                        <YAxis dataKey="skill" type="category" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} width={90} stroke="rgba(255,255,255,0.1)" />
                        <Tooltip contentStyle={{ backgroundColor: 'rgba(20,20,30,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="count" fill="#d4a854" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Session List */}
          <div>
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">All Sessions</h2>
            <div className="space-y-2">
              {sessions.map(session => (
                <Link key={session.id} href={`/history/${session.id}`}>
                  <Card className="bg-card/50 border-border/50 hover:bg-card/80 hover:border-primary/20 transition-all mb-2">
                    <CardContent className="p-3">
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                            <TimerIcon className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">
                              {new Date(session.date).toLocaleDateString('en-US', {
                                weekday: 'short', month: 'short', day: 'numeric'
                              })}
                            </p>
                            <p className="text-xs text-muted-foreground">{session.location || 'Range Session'}</p>
                            <div className="flex gap-1 mt-1.5 flex-wrap">
                              {[...new Set(session.entries.map(e => getDrillById(e.drillId)?.category).filter(Boolean))].map(cat => (
                                <span key={cat} className="w-1.5 h-1.5 rounded-full bg-primary/50" title={cat} />
                              ))}
                            </div>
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
          </div>
        </>
      )}
    </div>
  );
}
