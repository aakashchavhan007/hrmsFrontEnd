import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstPlanComponent } from './mst-plan.component';

describe('MstPlanComponent', () => {
  let component: MstPlanComponent;
  let fixture: ComponentFixture<MstPlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstPlanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstPlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
