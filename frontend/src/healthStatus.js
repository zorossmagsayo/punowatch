// One place that decides what "healthy" means. Change the numbers here and every page updates.
export const HEALTHY_MIN = 80   // % alive: at or above this is Healthy
export const AT_RISK_MIN = 50   // % alive: at or above this (but below healthy) is At risk

// rate is a percentage (0-100), or null when nothing has been visited yet.
export function getStatus(rate) {
  if (rate === null || rate === undefined) return { key: 'unknown', label: 'No data' }
  if (rate >= HEALTHY_MIN) return { key: 'healthy', label: 'Healthy' }
  if (rate >= AT_RISK_MIN) return { key: 'risk', label: 'At risk' }
  return { key: 'critical', label: 'Critical' }
}