import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { points } from '../../../../gis/points';
import { catchError, of, tap } from 'rxjs';
import { SgrReportService } from '../../services/sgr-report.service';
import { AuthService } from '../../services/auth.service';
import { ReportStatus, SgrReport } from '../../models/sgr-report.model';

@Component({
  selector: 'app-sgr-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './sgr-reports.html',
  styleUrl: './sgr-reports.css',
})
export class SgrReports implements OnInit, OnDestroy {
  private reportService = inject(SgrReportService);
  private authService = inject(AuthService);
  private cleanupInterval: any;
  private latestReports: SgrReport[] = [];

  currentUser$ = this.authService.currentUser$;
  readonly reportsUnavailable = signal(false);
  reports$ = this.reportService.getLiveReports().pipe(
    tap((reports) => {
      this.latestReports = reports;
      this.reportService.cleanupExpiredReports(reports);
    }),
    catchError(() => {
      this.reportsUnavailable.set(true);
      return of([]);
    }),
  );

  private readonly requestedPoint = inject(ActivatedRoute).snapshot.queryParamMap.get('point');
  collectionPoints = points.map((point) => ({
    id: point.sourceId,
    name: `${point.name} · ${point.address}`,
  }));

  selectedPointId =
    this.collectionPoints.find((point) => point.id === this.requestedPoint)?.id ??
    this.collectionPoints[0]?.id ??
    '';
  status: ReportStatus = 'functional';
  bottlesCount = 0;
  comment = '';

  feedbackMessage = signal('');
  isError = signal(false);

  ngOnInit() {
    // Verifică la fiecare 30 de secunde dacă vreo raportare a depășit cele 5 minute de la expirare
    this.cleanupInterval = setInterval(() => {
      if (this.latestReports.length > 0) {
        this.reportService.cleanupExpiredReports(this.latestReports);
      }
    }, 30000);
  }

  ngOnDestroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }

  async onSubmit(user: any) {
    if (!user) return;
    this.feedbackMessage.set('');
    this.isError.set(false);

    const point = this.collectionPoints.find((p) => p.id === this.selectedPointId);

    try {
      await this.reportService.submitReport({
        pointId: this.selectedPointId,
        pointName: point?.name || this.selectedPointId,
        userId: user.uid,
        userName: user.displayName || 'Utilizator EcoDrop',
        status: this.status,
        bottlesCount: this.bottlesCount,
        comment: this.comment,
      });

      this.feedbackMessage.set('Raportare trimisă cu succes! (+10 puncte)');
      this.bottlesCount = 0;
      this.comment = '';
    } catch {
      this.isError.set(true);
      this.feedbackMessage.set(
        'Raportarea nu a putut fi trimisă. Verifică datele și încearcă din nou.',
      );
    }
  }

  async onConfirm(report: SgrReport, user: any) {
    if (!report.id || !user) return;
    this.feedbackMessage.set('');
    this.isError.set(false);

    try {
      await this.reportService.confirmReport(report, user.uid);
      this.feedbackMessage.set('Ai confirmat raportarea!');
    } catch {
      this.isError.set(true);
      this.feedbackMessage.set('Confirmarea nu a putut fi salvată. Încearcă din nou.');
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
