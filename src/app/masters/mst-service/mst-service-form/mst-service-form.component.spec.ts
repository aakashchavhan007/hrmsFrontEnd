import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstServiceFormComponent } from './mst-service-form.component';

describe('MstServiceFormComponent', () => {
  let component: MstServiceFormComponent;
  let fixture: ComponentFixture<MstServiceFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstServiceFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstServiceFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
