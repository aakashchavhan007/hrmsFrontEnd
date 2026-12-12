import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewUserStaffFormComponent } from './new-user-staff-form.component';

describe('NewUserStaffFormComponent', () => {
  let component: NewUserStaffFormComponent;
  let fixture: ComponentFixture<NewUserStaffFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewUserStaffFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewUserStaffFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
