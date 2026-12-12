import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeadBranchFormComponent } from './head-branch-form.component';

describe('HeadBranchFormComponent', () => {
  let component: HeadBranchFormComponent;
  let fixture: ComponentFixture<HeadBranchFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeadBranchFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeadBranchFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
