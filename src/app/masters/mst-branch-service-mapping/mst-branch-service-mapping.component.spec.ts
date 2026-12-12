import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstBranchServiceMappingComponent } from './mst-branch-service-mapping.component';

describe('MstBranchServiceMappingComponent', () => {
  let component: MstBranchServiceMappingComponent;
  let fixture: ComponentFixture<MstBranchServiceMappingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstBranchServiceMappingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstBranchServiceMappingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
