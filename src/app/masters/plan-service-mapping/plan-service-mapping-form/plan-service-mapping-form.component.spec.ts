import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PlanServiceMappingFormComponent } from './plan-service-mapping-form.component';

describe('PlanServiceMappingFormComponent', () => {
  let component: PlanServiceMappingFormComponent;
  let fixture: ComponentFixture<PlanServiceMappingFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlanServiceMappingFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PlanServiceMappingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
