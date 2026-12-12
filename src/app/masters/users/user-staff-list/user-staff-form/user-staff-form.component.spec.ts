import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserStaffFormComponent } from './user-staff-form.component';

describe('UserStaffFormComponent', () => {
  let component: UserStaffFormComponent;
  let fixture: ComponentFixture<UserStaffFormComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [UserStaffFormComponent]
    });
    fixture = TestBed.createComponent(UserStaffFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
