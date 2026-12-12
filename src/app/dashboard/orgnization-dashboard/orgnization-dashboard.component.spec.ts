import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrgnizationDashboardComponent } from './orgnization-dashboard.component';

describe('OrgnizationDashboardComponent', () => {
  let component: OrgnizationDashboardComponent;
  let fixture: ComponentFixture<OrgnizationDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrgnizationDashboardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrgnizationDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
