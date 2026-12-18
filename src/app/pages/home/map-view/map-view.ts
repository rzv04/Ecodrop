import { AfterViewInit, Component, DestroyRef, ElementRef, inject, OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { combineLatest, timer } from 'rxjs';
import { mountGis } from '../../../../../gis/map';
import type { RecyclingPoint } from '../../../../../gis/points';
import { environment } from '../../../../environments/environment';
import { SgrReportService } from '../../../services/sgr-report.service';

@Component({
  selector: 'app-map-view',
  templateUrl: './map-view.html',
  styles: `
    :host {
      display: block;
      padding: 1rem;
    }
  `,
})
export class MapView implements AfterViewInit, OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly router = inject(Router);
  private readonly reports = inject(SgrReportService);
  private readonly liveReports$ = this.reports.getLiveReports();
  private readonly destroyRef = inject(DestroyRef);
  private gis?: ReturnType<typeof mountGis>;

  ngAfterViewInit(): void {
    const document = this.element.nativeElement.ownerDocument;
    if (!document.getElementById('arcgis-theme')) {
      const stylesheet = document.createElement('link');
      stylesheet.id = 'arcgis-theme';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = 'arcgis-theme.css';
      document.head.append(stylesheet);
    }
    this.gis = mountGis(this.element.nativeElement, environment.arcgisApiKey, (point) => {
      void this.router.navigate(['/reports'], { queryParams: { point: point.sourceId } });
    });

    combineLatest([this.liveReports$, timer(0, 30_000)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([reports]) => {
          const statuses = new Map<string, RecyclingPoint['status']>();
          for (const report of reports) {
            if (statuses.has(report.pointId) || !this.reports.isReportValid(report)) continue;
            const status = {
              functional: 'functional',
              plin: 'full',
              defect: 'outOfOrder',
            } as const;
            statuses.set(report.pointId, status[report.status]);
          }
          this.gis?.updateStatuses(statuses);
        },
        error: () => this.gis?.updateStatuses(new Map()),
      });
  }

  filterPoints(filter: (point: RecyclingPoint) => boolean): void {
    this.gis?.filterPoints(filter);
  }

  ngOnDestroy(): void {
    this.gis?.destroy();
  }
}
