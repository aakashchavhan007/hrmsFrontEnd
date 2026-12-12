import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchPlanMappingFormComponent } from './branch-plan-mapping-form.component';

describe('BranchPlanMappingFormComponent', () => {
  let component: BranchPlanMappingFormComponent;
  let fixture: ComponentFixture<BranchPlanMappingFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchPlanMappingFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchPlanMappingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
