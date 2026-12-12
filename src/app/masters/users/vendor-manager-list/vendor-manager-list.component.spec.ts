import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VendorManagerListComponent } from './vendor-manager-list.component';

describe('VendorManagerListComponent', () => {
  let component: VendorManagerListComponent;
  let fixture: ComponentFixture<VendorManagerListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VendorManagerListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VendorManagerListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
