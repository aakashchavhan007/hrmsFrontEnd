import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SharedModule } from 'app/_shared/shared.module';

export interface ShiftDialogData {
  isEdit: boolean;
  shift?: any;
  orgId: number;
  branchId: number;
}

@Component({
  selector: 'app-shift-dialog',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './shift-dialog.component.html',
  styleUrls: ['./shift-dialog.component.scss']
})
export class ShiftDialogComponent implements OnInit {
  form!: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<ShiftDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ShiftDialogData
  ) {}

  ngOnInit(): void {
    const s = this.data.shift || {};
    this.form = this.fb.group({
      shiftCode: [s.shiftCode || '', [Validators.required, Validators.maxLength(20)]],
      shiftName: [s.shiftName || '', [Validators.required, Validators.maxLength(100)]],
      startTime: [this.formatTimeToHHmm(s.startTime || s.shiftStartTime) || '09:30', [Validators.required]],
      endTime: [this.formatTimeToHHmm(s.endTime || s.shiftEndTime) || '18:30', [Validators.required]],
      breakDurationMinutes: [s.breakDurationMinutes != null ? s.breakDurationMinutes : 60, [Validators.required, Validators.min(0)]],
      gracePeriodMinutes: [s.gracePeriodMinutes != null ? s.gracePeriodMinutes : 15, [Validators.required, Validators.min(0)]],
      nightShift: [s.nightShift || false]
    });

    // Automatically detect overnight shift when times change
    this.form.get('startTime')?.valueChanges.subscribe(() => this.checkNightShift());
    this.form.get('endTime')?.valueChanges.subscribe(() => this.checkNightShift());
    this.checkNightShift();
  }

  private checkNightShift(): void {
    const start = this.form.get('startTime')?.value;
    const end = this.form.get('endTime')?.value;
    if (start && end) {
      if (end < start) {
        this.form.get('nightShift')?.setValue(true, { emitEvent: false });
      }
    }
  }

  private formatTimeToHHmm(val: any): string {
    if (!val) return '';
    const str = String(val).trim();
    const match = str.match(/^(\d{1,2}):(\d{2})/);
    if (match) {
      return `${String(match[1]).padStart(2, '0')}:${match[2]}`;
    }
    return str;
  }

  onSave(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.value;
    let sTime = val.startTime;
    let eTime = val.endTime;
    if (sTime.length === 5) sTime += ':00';
    if (eTime.length === 5) eTime += ':00';

    const payload = {
      id: this.data.shift?.id || null,
      orgId: this.data.orgId,
      branchId: this.data.branchId,
      shiftCode: val.shiftCode.trim().toUpperCase(),
      shiftName: val.shiftName.trim(),
      startTime: sTime,
      endTime: eTime,
      breakDurationMinutes: Number(val.breakDurationMinutes),
      gracePeriodMinutes: Number(val.gracePeriodMinutes),
      nightShift: !!val.nightShift,
      activeFlag: this.data.shift?.activeFlag || 'Y'
    };

    this.dialogRef.close(payload);
  }

  onClose(): void {
    this.dialogRef.close(null);
  }
}
