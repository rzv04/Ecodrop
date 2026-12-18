import { AfterViewInit, Component, DestroyRef, ElementRef, inject, OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { combineLatest, timer } from 'rxjs';
import type { mountGis } from '../../../../../gis/map';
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

    @media (max-width: 760px) {
      :host {
        padding: 0.75rem;
      }

      .map-toolbar .btn {
        min-height: 44px;
        text-align: left;
      }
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
  private pointFilter?: (point: RecyclingPoint) => boolean;

  ngAfterViewInit(): void {
    void this.loadMap().catch(() => {
      if (this.destroyRef.destroyed) return;
      const status = this.element.nativeElement.querySelector('#map-status');
      if (status)
        status.textContent =
          'Harta este indisponibilă momentan. Reîncarcă pagina pentru a încerca din nou.';
    });
  }

  private async loadMap(): Promise<void> {
    const { mountGis } = await import('../../../../../gis/map');
    if (this.destroyRef.destroyed) return;
    const document = this.element.nativeElement.ownerDocument;
    if (!document.getElementById('arcgis-theme')) {
      const stylesheet = document.createElement('link');
      stylesheet.id = 'arcgis-theme';
      stylesheet.rel = 'stylesheet';
      stylesheet.href =
        document.documentElement.dataset['theme'] === 'dark'
          ? 'arcgis-theme-dark.css'
          : 'arcgis-theme.css';
      document.head.append(stylesheet);
    }
    this.gis = mountGis(this.element.nativeElement, environment.arcgisApiKey, (point) => {
      void this.router.navigate(['/reports'], { queryParams: { point: point.sourceId } });
    });

    if (this.pointFilter) this.gis.filterPoints(this.pointFilter);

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
    this.pointFilter = filter;
    this.gis?.filterPoints(filter);
  }

  ngOnDestroy(): void {
    this.gis?.destroy();
  }
}
