import { EVENT_WEIGHTS } from '../models/index.js';
export const intentLabel = score => score >= 70 ? 'High Intent' : score >= 40 ? 'Medium Intent' : 'Low Intent';
export function computeIntent(activities) {
 const breakdown = {};
 for (const activity of activities) {
  if (!Object.hasOwn(EVENT_WEIGHTS, activity.type)) continue;
  breakdown[activity.type] = (breakdown[activity.type] || 0) + EVENT_WEIGHTS[activity.type];
 }
 return {score:Math.min(100,Object.values(breakdown).reduce((sum,n)=>sum+n,0)),breakdown};
}
