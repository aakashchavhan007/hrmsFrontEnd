import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserExpenseTableComponent } from './user-expense-table.component';

describe('UserExpenseTableComponent', () => {
  let component: UserExpenseTableComponent;
  let fixture: ComponentFixture<UserExpenseTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserExpenseTableComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserExpenseTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
