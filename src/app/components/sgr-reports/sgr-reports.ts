import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SgrReportService } from '../../services/sgr-report.service';
import { AuthService } from '../../services/auth.service';
import { ReportStatus, SgrReport } from '../../models/sgr-report.model';

@Component({
  selector: 'app-sgr-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sgr-reports.html',
  styleUrl: './sgr-reports.css'
})
export class SgrReports {
  private reportService = inject(SgrReportService);
  private authService = inject(AuthService);

  currentUser$ = this.authService.currentUser$;
  reports$ = this.reportService.getLiveReports();

  collectionPoints = [
    { id: 'kaufland-militari', name: 'Kaufland Militari - Aparat SGR' },
    { id: 'lidl-drumul-taberei', name: 'Lidl Drumul Taberei - Aparat SGR' },
    { id: 'carrefour-orhideea', name: 'Carrefour Orhideea - Aparat SGR' },
    { id: 'mega-image-crangasi', name: 'Mega Image Crângași - Aparat SGR' }
  ];

  selectedPointId = 'kaufland-militari';
  status: ReportStatus = 'functional';
  bottlesCount = 0;
  comment = '';

  feedbackMessage = signal('');
  isError = signal(false);

  async onSubmit(user: any) {
    if (!user) return;
    this.feedbackMessage.set('');
    this.isError.set(false);

    const point = this.collectionPoints.find(p => p.id === this.selectedPointId);

    try {
      await this.reportService.submitReport({
        pointId: this.selectedPointId,
        pointName: point?.name || this.selectedPointId,
        userId: user.uid,
        userName: user.displayName || user.email,
        status: this.status,
        bottlesCount: this.bottlesCount,
        comment: this.comment
      });

      this.feedbackMessage.set('Raportare trimisă cu succes! (+10 puncte)');
      this.bottlesCount = 0;
      this.comment = '';
    } catch (err: any) {
      this.isError.set(true);
      this.feedbackMessage.set(err.message || 'Eroare la trimiterea raportării.');
    }
  }

  async onConfirm(report: SgrReport, user: any) {
    if (!report.id || !user) return;
    this.feedbackMessage.set('');
    this.isError.set(false);

    try {
      await this.reportService.confirmReport(report, user.uid);
      this.feedbackMessage.set('Ai confirmat raportarea!');
    } catch (err: any) {
      this.isError.set(true);
      this.feedbackMessage.set(err.message || 'Nu ai putut confirma raportarea.');
    }
  }

  checkValid(report: SgrReport): boolean {
    return this.reportService.isReportValid(report);
  }

  canConfirm(report: SgrReport, user: any): boolean {
    if (!user || !this.checkValid(report) || report.isValidated) return false;
    if (report.userId === user.uid) return false;
    if (report.confirmedBy?.includes(user.uid)) return false;
    return true;
  }

  hasAlreadyConfirmed(report: SgrReport, user: any): boolean {
    if (!user) return false;
    return report.userId !== user.uid && !!report.confirmedBy?.includes(user.uid);
  }
}