import { experience } from './practice';

// Project years are the practice's record of work, not dates of completion.
// No photo, drawing or file name establishes whether a job is complete.
export function projectFacts(id: string): [string, string][] {
  const year = experience.find(item => item.project === id || item.companion === id)?.year;
  return year ? [['Project year', String(year)]] : [];
}
