'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { getDrillById } from '@/db/seed-drills';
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
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Loading session...</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => router.back()} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
        &larr; Back
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {new Date(session.date).toLocaleDateString('en-US', {
            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
          })}
        </h1>
        {session.location && <p className="text-sm text-muted-foreground">{session.location}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-lg font-bold">{session.totalRounds}</p>
            <p className="text-xs text-muted-foreground">Rounds</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-lg font-bold">{entries.length}</p>
            <p className="text-xs text-muted-foreground">Drills</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-lg font-bold">
              {entries.reduce((sum, e) => sum + e.pointsDown, 0)}
            </p>
            <p className="text-xs text-muted-foreground">Points Down</p>
          </CardContent>
        </Card>
      </div>

      {session.notes && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Session Notes</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <p className="text-sm">{session.notes}</p>
          </CardContent>
        </Card>
      )}

      <Separator />

      <h2 className="text-sm font-semibold text-muted-foreground">Drill Log</h2>
      <div className="space-y-2">
        {entries.map(entry => {
          const drill = getDrillById(entry.drillId);
          const overPar = drill && drill.parTimes.beginner > 0 ? entry.time > drill.parTimes.beginner : false;
          return (
            <Card key={entry.id}>
              <CardContent className="p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium">{drill?.name || 'Unknown Drill'}</p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">{drill?.category}</Badge>
                      {entry.pointsDown > 0 && (
                        <Badge variant="destructive" className="text-[10px]">{entry.pointsDown} PD</Badge>
                      )}
                      {entry.misses > 0 && (
                        <Badge variant="destructive" className="text-[10px]">{entry.misses} miss</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-mono font-bold text-lg ${overPar ? 'text-destructive' : 'text-green-600'}`}>
                      {entry.time.toFixed(2)}s
                    </p>
                    {drill && drill.parTimes.beginner > 0 && (
                      <p className="text-xs text-muted-foreground">par: {drill.parTimes.beginner}s</p>
                    )}
                  </div>
                </div>
                {entry.notes && (
                  <p className="text-xs text-muted-foreground mt-2">{entry.notes}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
