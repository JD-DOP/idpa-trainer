'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DRILL_LIBRARY } from '@/db/seed-drills';
import type { SkillCategory } from '@/types';

const CATEGORIES: { value: SkillCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draw', label: 'Draw' },
  { value: 'accuracy', label: 'Accuracy' },
  { value: 'speed', label: 'Speed' },
  { value: 'transitions', label: 'Transitions' },
  { value: 'reloads', label: 'Reloads' },
  { value: 'movement', label: 'Movement' },
  { value: 'multi-skill', label: 'Multi-Skill' },
  { value: 'dry-fire', label: 'Dry Fire' },
];

const CATEGORY_COLORS: Record<SkillCategory, string> = {
  'draw': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'accuracy': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  'speed': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  'transitions': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  'reloads': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  'movement': 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
  'multi-skill': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  'dry-fire': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
};

export default function DrillsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SkillCategory | 'all'>('all');

  const filtered = useMemo(() => {
    return DRILL_LIBRARY.filter(drill => {
      const matchesCategory = category === 'all' || drill.category === category;
      const matchesSearch = search === '' ||
        drill.name.toLowerCase().includes(search.toLowerCase()) ||
        drill.description.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Drill Library</h1>

      <Input
        placeholder="Search drills..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-10"
      />

      <div className="overflow-x-auto -mx-4 px-4">
        <Tabs value={category} onValueChange={(v) => setCategory(v as SkillCategory | 'all')}>
          <TabsList className="w-max">
            {CATEGORIES.map(cat => (
              <TabsTrigger key={cat.value} value={cat.value} className="text-xs px-2.5">
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} drill{filtered.length !== 1 ? 's' : ''}</p>

      <div className="space-y-2">
        {filtered.map(drill => (
          <Link key={drill.id} href={`/drills/${drill.id}`}>
            <Card className="hover:bg-accent/50 transition-colors mb-2">
              <CardContent className="p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{drill.name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{drill.description}</p>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      <Badge variant="outline" className={`text-[10px] ${CATEGORY_COLORS[drill.category]}`}>
                        {drill.category}
                      </Badge>
                      {drill.roundCount > 0 && (
                        <Badge variant="outline" className="text-[10px]">{drill.roundCount} rds</Badge>
                      )}
                      {drill.isDryFire && (
                        <Badge variant="outline" className="text-[10px]">Dry Fire</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">Par</p>
                    <p className="text-sm font-mono font-medium">
                      {drill.parTimes.beginner > 0 ? `${drill.parTimes.beginner}s` : '—'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
