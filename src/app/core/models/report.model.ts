import { SgrStatus } from './collection-point.model';

/** A community report about the state of an SGR machine. Reports expire after 24h. */
export interface Report {
  id: string;
  pointId: string;
  userId: string;
  status: Exclude<SgrStatus, 'necunoscut'>;
  createdAt: number;
}

export const REPORT_TTL_MS = 24 * 60 * 60 * 1000;
