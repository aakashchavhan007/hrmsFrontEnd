import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchSubscriptionFormComponent } from './branch-subscription-form.component';

describe('BranchSubscriptionFormComponent', () => {
  let component: BranchSubscriptionFormComponent;
  let fixture: ComponentFixture<BranchSubscriptionFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchSubscriptionFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchSubscriptionFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
