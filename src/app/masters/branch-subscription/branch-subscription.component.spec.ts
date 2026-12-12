import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BranchSubscriptionComponent } from './branch-subscription.component';

describe('BranchSubscriptionComponent', () => {
  let component: BranchSubscriptionComponent;
  let fixture: ComponentFixture<BranchSubscriptionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BranchSubscriptionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BranchSubscriptionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
