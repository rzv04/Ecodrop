export type ReportStatus = 'functional' | 'plin' | 'defect';

export interface SgrReport {
  id?: string;
  pointId: string;
  pointName?: string;
  userId: string;
  userName?: string;
  status: ReportStatus;
  bottlesCount?: number;
  comment?: string;
  createdAt: any;
  expiresAt: any;
  confirmationsCount: number;
  confirmedBy: string[];      // Lista UID-urilor care au confirmat raportarea
  isValidated: boolean;
}