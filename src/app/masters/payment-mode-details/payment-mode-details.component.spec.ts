import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentModeDetailsComponent } from './payment-mode-details.component';

describe('PaymentModeDetailsComponent', () => {
  let component: PaymentModeDetailsComponent;
  let fixture: ComponentFixture<PaymentModeDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentModeDetailsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentModeDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
