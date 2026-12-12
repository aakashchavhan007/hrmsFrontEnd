import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstReminderFormComponent } from './mst-reminder-form.component';

describe('MstReminderFormComponent', () => {
  let component: MstReminderFormComponent;
  let fixture: ComponentFixture<MstReminderFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstReminderFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstReminderFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
