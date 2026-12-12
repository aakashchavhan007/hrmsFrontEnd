import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupperDashboardComponent } from './supper-dashboard.component';

describe('SupperDashboardComponent', () => {
  let component: SupperDashboardComponent;
  let fixture: ComponentFixture<SupperDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupperDashboardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupperDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
