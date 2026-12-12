import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstReminderComponent } from './mst-reminder.component';

describe('MstReminderComponent', () => {
  let component: MstReminderComponent;
  let fixture: ComponentFixture<MstReminderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstReminderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstReminderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
