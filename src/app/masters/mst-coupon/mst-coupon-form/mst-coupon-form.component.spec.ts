import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstCouponFormComponent } from './mst-coupon-form.component';

describe('MstCouponFormComponent', () => {
  let component: MstCouponFormComponent;
  let fixture: ComponentFixture<MstCouponFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstCouponFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstCouponFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
