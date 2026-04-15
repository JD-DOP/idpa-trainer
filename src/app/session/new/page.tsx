'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { db } from '@/db/database';
import { DRILL_LIBRARY, getDrillById } from '@/db/seed-drills';
import { LightningIcon, TargetIcon, TimerIcon, CATEGORY_ICONS } from '@/components/icons';
import type { DrillLogEntry, PracticeSession } from '@/types';

export default function NewSessionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedDrill = searchParams.get('drill');

  const [location, setLocation] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [entries, setEntries] = useState<Omit<DrillLogEntry, 'id' | 'sessionId'>[]>([]);
  const [saving, setSaving] = useState(false);

  // Current entry form
  const [selectedDrillId, setSelectedDrillId] = useState(preselectedDrill || '');
  const [time, setTime] = useState('');
  const [pointsDown, setPointsDown] = useState('');
  const [hits, setHits] = useState('');
  const [misses, setMisses] = useState('');
  const [notes, setNotes] = useState('');

  const selectedDrill = selectedDrillId ? getDrillById(selectedDrillId) : null;

  function addEntry() {
    if (!selectedDrillId || !time) return;
    const drill = getDrillById(selectedDrillId);
    if (!drill) return;

    setEntries(prev => [...prev, {
      drillId: selectedDrillId,
      time: parseFloat(time),
      parTime: drill.parTimes.beginner,
      pointsDown: parseInt(pointsDown) || 0,
      hits: parseInt(hits) || drill.roundCount,
      misses: parseInt(misses) || 0,
      notes: notes,
      date: new Date().toISOString(),
    }]);

    setTime('');
    setPointsDown('');
    setHits('');
    setMisses('');
    setNotes('');
  }

  function removeEntry(index: number) {
    setEntries(prev => prev.filter((_, i) => i !== index));
  }

  async function saveSession() {
    if (entries.length === 0) return;
    setSaving(true);

    const sessionId = crypto.randomUUID();
    const totalRounds = entries.reduce((sum, e) => {
      const drill = getDrillById(e.drillId);
      return sum + (drill?.roundCount || 0);
    }, 0);

    const drillEntries: DrillLogEntry[] = entries.map(e => ({
      ...e,
      id: crypto.randomUUID(),
      sessionId,
    }));

    const session: PracticeSession = {
      id: sessionId,
      date: new Date().toISOString(),
      location,
      totalRounds,
      totalTime: entries.reduce((sum, e) => sum + e.time, 0),
      notes: sessionNotes,
      drillEntryIds: drillEntries.map(e => e.id),
    };

    await db.drillLogs.bulkAdd(drillEntries);
    await db.sessions.add(session);

    router.push(`/history/${sessionId}`);
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <LightningIcon className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">New Session</h1>
        </div>
        <Badge variant="outline" className="font-mono border-primary/20 text-primary">{entries.length} logged</Badge>
      </div>

      {/* Session Info */}
      <div className="relative">
        <Input
          placeholder="Location (e.g., Range name)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="bg-card/50 border-border/50 pl-10"
        />
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      </div>

      <Separator className="bg-border/30" />

      {/* Log a Drill */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TargetIcon className="w-3 h-3 text-primary" />
            Log a Drill
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={selectedDrillId} onValueChange={(v) => v && setSelectedDrillId(v)}>
            <SelectTrigger className="bg-background/50 border-border/50">
              <SelectValue placeholder="Select a drill" />
            </SelectTrigger>
            <SelectContent>
              {DRILL_LIBRARY.map(drill => (
                <SelectItem key={drill.id} value={drill.id}>
                  {drill.name} {drill.isDryFire ? '(Dry)' : `(${drill.roundCount}rds)`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedDrill && (
            <div className="flex gap-3 text-xs text-muted-foreground bg-primary/5 rounded-lg p-2.5">
              <TimerIcon className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <span>Par: <span className="text-green-400 font-mono">{selectedDrill.parTimes.beginner}s</span> (beg) / <span className="text-yellow-400 font-mono">{selectedDrill.parTimes.intermediate}s</span> (int) / <span className="text-red-400 font-mono">{selectedDrill.parTimes.advanced}s</span> (adv)</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Time (seconds)</label>
              <Input
                type="number"
                step="0.01"
                placeholder="e.g., 2.35"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-background/50 border-border/50 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Points Down</label>
              <Input
                type="number"
                placeholder="0"
                value={pointsDown}
                onChange={(e) => setPointsDown(e.target.value)}
                className="bg-background/50 border-border/50 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Hits</label>
              <Input
                type="number"
                placeholder={selectedDrill ? String(selectedDrill.roundCount) : '\u2014'}
                value={hits}
                onChange={(e) => setHits(e.target.value)}
                className="bg-background/50 border-border/50 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Misses</label>
              <Input
                type="number"
                placeholder="0"
                value={misses}
                onChange={(e) => setMisses(e.target.value)}
                className="bg-background/50 border-border/50 font-mono"
              />
            </div>
          </div>

          <Textarea
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="bg-background/50 border-border/50"
          />

          <Button onClick={addEntry} disabled={!selectedDrillId || !time} className="w-full gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add to Session
          </Button>
        </CardContent>
      </Card>

      {/* Logged Entries */}
      {entries.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Logged Drills</h2>
          {entries.map((entry, i) => {
            const drill = getDrillById(entry.drillId);
            const IconComponent = drill ? CATEGORY_ICONS[drill.category] : null;
            return (
              <Card key={i} className="bg-card/50 border-border/50">
                <CardContent className="p-3 flex justify-between items-center gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {IconComponent && (
                      <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                        <IconComponent className="w-3.5 h-3.5 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{drill?.name}</p>
                      <div className="flex gap-2 text-xs text-muted-foreground">
                        <span className="font-mono text-primary">{entry.time}s</span>
                        {entry.pointsDown > 0 && <span className="text-red-400">{entry.pointsDown} PD</span>}
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeEntry(i)} className="text-destructive h-7 px-2 text-xs shrink-0">
                    Remove
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Session Notes & Save */}
      {entries.length > 0 && (
        <>
          <Textarea
            placeholder="Session notes (optional)"
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            rows={2}
            className="bg-card/50 border-border/50"
          />
          <Button onClick={saveSession} disabled={saving} className="w-full h-12 gap-2 text-base font-semibold" size="lg">
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Save Session ({entries.length} drill{entries.length !== 1 ? 's' : ''})
              </>
            )}
          </Button>
        </>
      )}
    </div>
  );
}
