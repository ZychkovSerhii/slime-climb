// Один шар звіту про баг на застосунок: створюється при першому відкритті (як src/leaderboard/index.js).
import { createBugReport } from './BugReportOverlay.js';

let instance = null;
export function bugReport() {
  instance ??= createBugReport();
  return instance;
}
export const bugReportOpen = () => Boolean(instance?.isOpen());
