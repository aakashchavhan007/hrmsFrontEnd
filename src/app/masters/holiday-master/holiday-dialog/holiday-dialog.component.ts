import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SharedModule } from 'app/_shared/shared.module';
import moment from 'moment';

@Component({
  selector: 'app-holiday-dialog',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './holiday-dialog.component.html',
  styleUrls: ['./holiday-dialog.component.scss']
})
export class HolidayDialogComponent implements OnInit {
  holidayForm!: FormGroup;
  isEdit = false;
  isSaving = false;
  holidayId: number | null = null;
  activeFlag: string = 'Y';

  constructor(
    private fb: FormBuilder,
    private masterService: MasterServiceService,
    public dialogRef: MatDialogRef<HolidayDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.isEdit = !!(this.data && this.data.holiday && this.data.holiday.id);
    this.holidayId = this.isEdit ? this.data.holiday.id : null;
    this.activeFlag = this.isEdit ? (this.data.holiday.activeFlag || 'Y') : 'Y';

    let initialDate = null;
    if (this.isEdit && this.data.holiday.holiday) {
      initialDate = moment(this.data.holiday.holiday, 'YYYY-MM-DD');
    }

    this.holidayForm = this.fb.group({
      holidayName: [this.isEdit ? this.data.holiday.holidayName : '', [Validators.required, Validators.maxLength(150)]],
      holidayDate: [initialDate, [Validators.required]]
    });
  }

  onClose(): void {
    this.dialogRef.close(false);
  }

  onSave(): void {
    if (this.holidayForm.invalid) {
      this.holidayForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const formVal = this.holidayForm.value;

    let formattedDate = '';
    if (moment.isMoment(formVal.holidayDate)) {
      formattedDate = formVal.holidayDate.format('YYYY-MM-DD');
    } else if (formVal.holidayDate instanceof Date) {
      formattedDate = moment(formVal.holidayDate).format('YYYY-MM-DD');
    } else if (typeof formVal.holidayDate === 'string') {
      formattedDate = moment(formVal.holidayDate).format('YYYY-MM-DD');
    }

    const payload: any = {
      id: this.holidayId,
      holidayName: formVal.holidayName.trim(),
      holiday: formattedDate,
      activeFlag: this.activeFlag
    };

    this.masterService.saveHoliday(payload).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        let responseObj = res;
        if (typeof res === 'string') {
          try {
            responseObj = JSON.parse(res);
          } catch (e) {
            responseObj = { status: 'success', message: res };
          }
        }

        if (responseObj?.status?.toLowerCase() === 'failed' || responseObj?.status?.toLowerCase() === 'failure') {
          this.masterService.showError(responseObj.message || 'Failed to save holiday');
          return;
        }

        this.masterService.showSuccess(responseObj?.message || 'Holiday saved successfully');
        this.dialogRef.close(true);
      },
      error: (err: any) => {
        this.isSaving = false;
        console.error('Error saving holiday:', err);
        const errMsg = err?.error?.message || err?.message || 'Unable to save holiday';
        this.masterService.showError(errMsg);
      }
    });
  }
}
