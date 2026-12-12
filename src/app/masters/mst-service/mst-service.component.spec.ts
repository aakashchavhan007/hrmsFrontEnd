import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstServiceComponent } from './mst-service.component';

describe('MstServiceComponent', () => {
  let component: MstServiceComponent;
  let fixture: ComponentFixture<MstServiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstServiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstServiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
