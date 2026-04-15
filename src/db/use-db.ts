'use client';

import { useEffect, useState } from 'react';
import { db } from './database';
import { DRILL_LIBRARY } from './seed-drills';

export function useDbReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function seed() {
      const count = await db.drills.count();
      if (count === 0) {
        await db.drills.bulkAdd(DRILL_LIBRARY);
      }
      setReady(true);
    }
    seed();
  }, []);

  return ready;
}
