import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlanServiceMappingComponent } from './plan-service-mapping.component';

describe('PlanServiceMappingComponent', () => {
  let component: PlanServiceMappingComponent;
  let fixture: ComponentFixture<PlanServiceMappingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlanServiceMappingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlanServiceMappingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
