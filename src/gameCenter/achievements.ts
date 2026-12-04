import catalogue from './catalogue.json';

export const ACHIEVEMENTS = catalogue;
export const ACHIEVEMENT_PREFIX = 'com.interest.neontrickster.achievement.';
export type AchievementKey = typeof catalogue[number]['key'];
export interface AchievementSave { earned?: string[] }
export interface ClearFacts {
  stageId: number; previewContent: boolean; deaths: number; previewUsed: boolean;
  spring: boolean; key: boolean; gravity: boolean; portal: boolean; laserStage: boolean;
}
/** Facts are recorded only on a real clear. Skips do not call this function. */
export function recordClear(memory: AchievementSave, facts: ClearFacts): void {
  if (facts.previewContent || !Number.isInteger(facts.stageId) || facts.stageId < 1 || facts.stageId > 100) return;
  const known = new Set(catalogue.map(a => a.key));
  const earned = new Set((memory.earned ?? []).filter(key => known.has(key)));
  for (const [fact, key] of [[facts.spring, 'spring_clear'], [facts.key, 'key_clear'], [facts.gravity, 'gravity_clear'], [facts.portal, 'portal_clear'], [facts.laserStage, 'laser_clear']] as const) {
    if (fact) earned.add(key);
  }
  if (facts.deaths === 0 && !facts.previewUsed && [10, 25, 100].includes(facts.stageId)) earned.add(`clean_${facts.stageId}`);
  memory.earned = [...earned].sort();
}
/** Original save records prove clears, but cannot prove past preview or mechanic use. */
export function achievementProgress(bestDeaths: Record<number, number>, memory: AchievementSave): { id: string; percent: number }[] {
  const clears = Object.entries(bestDeaths).filter(([key, deaths]) => {
    const index = Number(key);
    return String(index) === key && Number.isInteger(index) && index >= 0 && index < 100 && Number.isInteger(deaths) && deaths >= 0;
  }).length;
  const earned = new Set(memory.earned ?? []);
  const targets: Record<string, number> = { first_clear: 1, clear_20: 20, clear_50: 50, clear_100: 100 };
  return catalogue.map(a => ({ id: ACHIEVEMENT_PREFIX + a.key, percent: targets[a.key] ? Math.min(100, clears / targets[a.key] * 100) : earned.has(a.key) ? 100 : 0 }));
}
