'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DRILL_LIBRARY } from '@/db/seed-drills';
import { CATEGORY_ICONS, CrosshairIcon } from '@/components/icons';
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
  'draw': 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  'accuracy': 'bg-green-500/15 text-green-400 border-green-500/20',
  'speed': 'bg-red-500/15 text-red-400 border-red-500/20',
  'transitions': 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  'reloads': 'bg-orange-500/15 text-orange-400 border-orange-500/20',
  'movement': 'bg-teal-500/15 text-teal-400 border-teal-500/20',
  'multi-skill': 'bg-pink-500/15 text-pink-400 border-pink-500/20',
  'dry-fire': 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
};

const CATEGORY_DOT_COLORS: Record<SkillCategory, string> = {
  'draw': 'bg-blue-400',
  'accuracy': 'bg-green-400',
  'speed': 'bg-red-400',
  'transitions': 'bg-purple-400',
  'reloads': 'bg-orange-400',
  'movement': 'bg-teal-400',
  'multi-skill': 'bg-pink-400',
  'dry-fire': 'bg-yellow-400',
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
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <CrosshairIcon className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Drill Library</h1>
          <p className="text-xs text-muted-foreground">{DRILL_LIBRARY.length} drills for IDPA fundamentals</p>
        </div>
      </div>

      <div className="relative">
        <Input
          placeholder="Search drills..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 bg-card/50 border-border/50 pl-10"
        />
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>

      {/* Category Pills */}
      <div className="overflow-x-auto -mx-4 px-4 pb-1">
        <div className="flex gap-1.5 w-max">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setCategory(cat.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                category === cat.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card/50 text-muted-foreground hover:bg-card hover:text-foreground border border-border/50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} drill{filtered.length !== 1 ? 's' : ''}</p>

      <div className="space-y-2">
        {filtered.map(drill => {
          const IconComponent = CATEGORY_ICONS[drill.category];
          return (
            <Link key={drill.id} href={`/drills/${drill.id}`}>
              <Card className="bg-card/50 border-border/50 hover:bg-card/80 hover:border-primary/20 transition-all mb-2">
                <CardContent className="p-3">
                  <div className="flex gap-3 items-start">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${CATEGORY_COLORS[drill.category]}`}>
                      {IconComponent && <IconComponent className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{drill.name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{drill.description}</p>
                      <div className="flex gap-1.5 mt-2 flex-wrap items-center">
                        <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_DOT_COLORS[drill.category]}`} />
                        <span className="text-[10px] text-muted-foreground capitalize">{drill.category}</span>
                        {drill.roundCount > 0 && (
                          <>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="text-[10px] text-muted-foreground">{drill.roundCount} rds</span>
                          </>
                        )}
                        {drill.isDryFire && (
                          <Badge variant="outline" className="text-[10px] h-4 px-1.5 bg-yellow-500/10 text-yellow-400 border-yellow-500/20">Dry Fire</Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Par</p>
                      <p className="text-sm font-mono font-semibold text-primary">
                        {drill.parTimes.beginner > 0 ? `${drill.parTimes.beginner}s` : '\u2014'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
