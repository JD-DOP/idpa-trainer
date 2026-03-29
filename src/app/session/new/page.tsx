'use client';

import { useState, useEffect } from 'react';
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
import type { DrillLogEntry, PracticeSession, DrillDefinition } from '@/types';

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

    // Reset form but keep drill selected for easy re-runs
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
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">New Session</h1>
        <Badge variant="outline">{entries.length} drill{entries.length !== 1 ? 's' : ''} logged</Badge>
      </div>

      {/* Session Info */}
      <Input
        placeholder="Location (e.g., Range name)"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />

      <Separator />

      {/* Log a Drill */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Log a Drill</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={selectedDrillId} onValueChange={(v) => v && setSelectedDrillId(v)}>
            <SelectTrigger>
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
            <p className="text-xs text-muted-foreground">
              Par: {selectedDrill.parTimes.beginner}s (beginner) / {selectedDrill.parTimes.intermediate}s (int) / {selectedDrill.parTimes.advanced}s (adv)
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Time (seconds)</label>
              <Input
                type="number"
                step="0.01"
                placeholder="e.g., 2.35"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Points Down</label>
              <Input
                type="number"
                placeholder="0"
                value={pointsDown}
                onChange={(e) => setPointsDown(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Hits</label>
              <Input
                type="number"
                placeholder={selectedDrill ? String(selectedDrill.roundCount) : '—'}
                value={hits}
                onChange={(e) => setHits(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Misses</label>
              <Input
                type="number"
                placeholder="0"
                value={misses}
                onChange={(e) => setMisses(e.target.value)}
              />
            </div>
          </div>

          <Textarea
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />

          <Button onClick={addEntry} disabled={!selectedDrillId || !time} className="w-full">
            Add to Session
          </Button>
        </CardContent>
      </Card>

      {/* Logged Entries */}
      {entries.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Logged Drills</h2>
          {entries.map((entry, i) => {
            const drill = getDrillById(entry.drillId);
            return (
              <Card key={i}>
                <CardContent className="p-3 flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium">{drill?.name}</p>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      <span>{entry.time}s</span>
                      {entry.pointsDown > 0 && <span>{entry.pointsDown} PD</span>}
                      {entry.notes && <span>- {entry.notes}</span>}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeEntry(i)} className="text-destructive h-8 px-2">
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
          />
          <Button onClick={saveSession} disabled={saving} className="w-full h-12" size="lg">
            {saving ? 'Saving...' : `Save Session (${entries.length} drill${entries.length !== 1 ? 's' : ''})`}
          </Button>
        </>
      )}
    </div>
  );
}
