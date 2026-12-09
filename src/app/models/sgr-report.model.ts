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
  createdAt: Date;
  confirmationsCount: number;
  isValidated: boolean;
}
