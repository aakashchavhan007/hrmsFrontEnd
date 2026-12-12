import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';

@Component({
  selector: 'app-edit-attendance-dialog',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './edit-attendance-dialog.component.html',
  styleUrl: './edit-attendance-dialog.component.scss'
})
export class EditAttendanceDialogComponent implements OnInit {
  userName: string = '';
  yearMonthLabel: string = '';
  
  dayHeaders: any[] = [];
  row1Days: any[] = [];
  row2Days: any[] = [];

  attendance: any;
  bulkMark: string = '';

  constructor(
    public dialogRef: MatDialogRef<EditAttendanceDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    this.userName = this.data.userName;
    const formattedMonth = String(this.data.month).padStart(2, '0');
    this.yearMonthLabel = `${this.data.year}/${formattedMonth}`;
    this.dayHeaders = this.data.dayHeaders;
    this.attendance = { ...this.data.attendance };

    this.splitDays();
  }

  splitDays() {
    // Split day headers into row 1 (days 1-15) and row 2 (days 16-end)
    this.row1Days = this.dayHeaders.filter(d => d.dayNum <= 15);
    this.row2Days = this.dayHeaders.filter(d => d.dayNum > 15);
  }

  padDay(dayNum: number): string {
    return String(dayNum).padStart(2, '0');
  }

  isHolidayChecked(dayNum: number): boolean {
    // If the value is 'WO', it's checked as a weekend off / holiday
    return this.attendance[`day${dayNum}`] === 'WO';
  }

  onHolidayToggle(dayNum: number, checked: boolean) {
    if (checked) {
      this.attendance[`day${dayNum}`] = 'WO';
    } else {
      // If unchecked, it becomes a working day (present by default)
      this.attendance[`day${dayNum}`] = 'PR';
    }
  }

  isPresentChecked(dayNum: number): boolean {
    return this.attendance[`day${dayNum}`] === 'PR';
  }

  onPresentToggle(dayNum: number, checked: boolean) {
    this.attendance[`day${dayNum}`] = checked ? 'PR' : 'AB';
  }

  onBulkMarkChange(event: any) {
    const action = event.value;
    if (!action) return;

    this.dayHeaders.forEach(day => {
      const key = `day${day.dayNum}`;
      const isCurrentlyHoliday = this.attendance[key] === 'WO';

      if (action === 'PR') {
        // Set to present unless it is a weekend off
        this.attendance[key] = isCurrentlyHoliday ? 'WO' : 'PR';
      } else if (action === 'AB') {
        // Set to absent unless it is a weekend off
        this.attendance[key] = isCurrentlyHoliday ? 'WO' : 'AB';
      }
    });

    this.bulkMark = ''; // Reset select
  }

  onClear() {
    // Reset weekdays to PR and weekends to WO
    this.dayHeaders.forEach(day => {
      const key = `day${day.dayNum}`;
      this.attendance[key] = day.isWeekend ? 'WO' : 'PR';
    });
  }

  onSave() {
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        const orgId = this.data.organizationId || 1;
        const payload = {
          organizationId: orgId,
          month: Number(this.data.month),
          year: Number(this.data.year),
          attendanceData: [{
            userId: this.data.userId,
            attendance: this.attendance
          }]
        };

        this.masterService.saveAttendance(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Attendance Saved Successfully.");
            this.dialogRef.close(this.attendance);
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save attendance.");
          }
        });
      }
    });
  }

  onClose() {
    this.dialogRef.close();
  }
}
