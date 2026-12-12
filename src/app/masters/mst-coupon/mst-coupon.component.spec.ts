import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstCouponComponent } from './mst-coupon.component';

describe('MstCouponComponent', () => {
  let component: MstCouponComponent;
  let fixture: ComponentFixture<MstCouponComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstCouponComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstCouponComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
