import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeadBranchListComponent } from './head-branch-list.component';

describe('HeadBranchListComponent', () => {
  let component: HeadBranchListComponent;
  let fixture: ComponentFixture<HeadBranchListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeadBranchListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeadBranchListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
