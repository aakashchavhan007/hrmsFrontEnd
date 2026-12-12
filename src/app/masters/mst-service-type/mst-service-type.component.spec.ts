import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstServiceTypeComponent } from './mst-service-type.component';

describe('MstServiceTypeComponent', () => {
  let component: MstServiceTypeComponent;
  let fixture: ComponentFixture<MstServiceTypeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstServiceTypeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstServiceTypeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
