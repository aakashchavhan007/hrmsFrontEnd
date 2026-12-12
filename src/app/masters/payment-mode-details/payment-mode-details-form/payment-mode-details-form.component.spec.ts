import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentModeDetailsFormComponent } from './payment-mode-details-form.component';

describe('PaymentModeDetailsFormComponent', () => {
  let component: PaymentModeDetailsFormComponent;
  let fixture: ComponentFixture<PaymentModeDetailsFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentModeDetailsFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaymentModeDetailsFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
