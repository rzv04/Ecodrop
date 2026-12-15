import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SgrReports } from './sgr-reports';

describe('SgrReports', () => {
  let component: SgrReports;
  let fixture: ComponentFixture<SgrReports>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SgrReports],
    }).compileComponents();

    fixture = TestBed.createComponent(SgrReports);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
