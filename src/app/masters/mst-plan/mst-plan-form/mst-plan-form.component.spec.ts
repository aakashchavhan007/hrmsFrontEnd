import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstPlanFormComponent } from './mst-plan-form.component';

describe('MstPlanFormComponent', () => {
  let component: MstPlanFormComponent;
  let fixture: ComponentFixture<MstPlanFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstPlanFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstPlanFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
