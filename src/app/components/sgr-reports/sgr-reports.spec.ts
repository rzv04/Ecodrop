import { SgrReportService } from '../../services/sgr-report.service';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SgrReports } from './sgr-reports';

describe('SgrReports', () => {
  let component: SgrReports;
  let fixture: ComponentFixture<SgrReports>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SgrReports],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser$: of(null) } },
        {
          provide: SgrReportService,
          useValue: { getLiveReports: () => of([]), cleanupExpiredReports: async () => {} },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SgrReports);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
