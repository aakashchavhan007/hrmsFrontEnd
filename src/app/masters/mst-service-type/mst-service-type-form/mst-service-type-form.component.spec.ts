import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstServiceTypeFormComponent } from './mst-service-type-form.component';

describe('MstServiceTypeFormComponent', () => {
  let component: MstServiceTypeFormComponent;
  let fixture: ComponentFixture<MstServiceTypeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstServiceTypeFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstServiceTypeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
