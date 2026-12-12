import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstBranchServiceMappingFormComponent } from './mst-branch-service-mapping-form.component';

describe('MstBranchServiceMappingFormComponent', () => {
  let component: MstBranchServiceMappingFormComponent;
  let fixture: ComponentFixture<MstBranchServiceMappingFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstBranchServiceMappingFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstBranchServiceMappingFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
