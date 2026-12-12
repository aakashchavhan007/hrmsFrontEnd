import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchPlanMappingComponent } from './branch-plan-mapping.component';

describe('BranchPlanMappingComponent', () => {
  let component: BranchPlanMappingComponent;
  let fixture: ComponentFixture<BranchPlanMappingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchPlanMappingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchPlanMappingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
