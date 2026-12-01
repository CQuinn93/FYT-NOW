// Imports free-exercise-db (https://github.com/yuhonas/free-exercise-db, Unlicense / public domain)
// into a compact JSON bundled with the app. Pinned to a commit so data and image URLs never shift.
//
//   node scripts/import-exercise-db.mjs
//
// Output row: [id, name, muscle, secondaryMuscles, equipment, level, category, instructions, imageCount]

import { writeFile } from 'node:fs/promises';

export const COMMIT = 'f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5';
const SRC = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${COMMIT}/dist/exercises.json`;
const OUT = new URL('../src/data/exercise-db.json', import.meta.url);

const muscle = (m) => m.replace(/ /g, '_'); // "lower back" -> "lower_back" (matches the app's Muscle type)

const res = await fetch(SRC);
if (!res.ok) throw new Error(`Download failed: ${res.status}`);
const data = await res.json();

const rows = data
  .filter((e) => e.id && e.name && e.primaryMuscles?.length)
  .map((e) => [
    e.id,
    e.name.trim(),
    muscle(e.primaryMuscles[0]),
    (e.secondaryMuscles ?? []).map(muscle),
    e.equipment ?? null,
    e.level ?? null,
    e.category ?? null,
    (e.instructions ?? []).map((s) => s.trim()).filter(Boolean),
    // Images are always `${id}/0.jpg`, `${id}/1.jpg`, … so only the count is stored.
    (e.images ?? []).length,
  ])
  .sort((a, b) => a[1].localeCompare(b[1]));

await writeFile(OUT, JSON.stringify({ source: 'free-exercise-db', license: 'Unlicense', commit: COMMIT, exercises: rows }));
console.log(`Wrote ${rows.length} exercises to ${OUT.pathname}`);
