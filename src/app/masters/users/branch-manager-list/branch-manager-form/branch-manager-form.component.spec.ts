import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchManagerFormComponent } from './branch-manager-form.component';

describe('BranchManagerFormComponent', () => {
  let component: BranchManagerFormComponent;
  let fixture: ComponentFixture<BranchManagerFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchManagerFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchManagerFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
