import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import moment from 'moment';

@Component({
  selector: 'app-deduct-salary-dialog',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="p-4" style="min-width: 380px; max-width: 450px; font-family: 'Outfit', sans-serif;">
      <!-- Header -->
      <div class="d-flex justify-content-between align-items-center mb-4 border-bottom pb-2">
        <h3 class="mb-0 fw-semibold text-primary font-18">
          <mat-icon class="align-middle me-1">account_balance_wallet</mat-icon> Process Advance Deduction
        </h3>
        <button mat-icon-button (click)="closeDialog()"><mat-icon>close</mat-icon></button>
      </div>

      <!-- Employee Info Banner -->
      <div class="p-3 bg-light rounded-3 border mb-4">
        <div class="d-flex justify-content-between mb-1 font-13 text-secondary">
          <span>Employee Name:</span>
          <span class="fw-semibold text-dark">{{ data.employeeName }}</span>
        </div>
        <div class="d-flex justify-content-between mb-1 font-13 text-secondary">
          <span>Original Advance:</span>
          <span class="fw-semibold text-dark">₹ {{ data.advanceAmount | number:'1.2-2' }}</span>
        </div>
        <div class="d-flex justify-content-between font-13 text-secondary">
          <span>Outstanding Balance:</span>
          <span class="fw-bold text-danger">₹ {{ data.balanceAmount | number:'1.2-2' }}</span>
        </div>
      </div>

      <!-- Form -->
      <form [formGroup]="form" autocomplete="off" (ngSubmit)="saveDeduction()">
        
        <!-- Deduction Amount -->
        <mat-form-field appearance="outline" class="w-100 mb-3">
          <mat-label>Deduction Amount*</mat-label>
          <input matInput type="number" formControlName="deductionAmount" placeholder="Enter amount to deduct..." />
          <span matPrefix class="pe-2">₹</span>
          @if (form.get('deductionAmount')?.hasError('required') && form.get('deductionAmount')?.touched) {
            <mat-error>Deduction amount is required.</mat-error>
          }
          @if (form.get('deductionAmount')?.hasError('min') && form.get('deductionAmount')?.touched) {
            <mat-error>Deduction amount must be greater than zero.</mat-error>
          }
          @if (form.get('deductionAmount')?.hasError('exceedsBalance') && form.get('deductionAmount')?.touched) {
            <mat-error>Deduction exceeds outstanding balance of ₹{{ data.balanceAmount | number:'1.2-2' }}.</mat-error>
          }
        </mat-form-field>

        <!-- Recovery Year Month -->
        <mat-form-field appearance="outline" class="w-100 mb-3">
          <mat-label>Recovery Year/Month*</mat-label>
          <mat-select formControlName="yearMonth">
            @for (item of yearMonthsList; track item.value) {
              <mat-option [value]="item.value">{{ item.label }}</mat-option>
            }
          </mat-select>
          @if (form.get('yearMonth')?.hasError('required') && form.get('yearMonth')?.touched) {
            <mat-error>Recovery period is required.</mat-error>
          }
        </mat-form-field>

        <!-- Remarks -->
        <mat-form-field appearance="outline" class="w-100 mb-4">
          <mat-label>Remarks / Notes</mat-label>
          <textarea matInput formControlName="remarks" rows="2" placeholder="Add remarks..."></textarea>
        </mat-form-field>

        <!-- Action Footer -->
        <div class="d-flex justify-content-end gap-2 border-top pt-3">
          <button mat-flat-button color="primary" type="submit" class="px-4 font-14 py-2" style="border-radius: 6px;">
            Deduct
          </button>
          <button mat-flat-button color="warn" type="button" class="px-4 font-14 py-2" style="border-radius: 6px;" (click)="closeDialog()">
            Cancel
          </button>
        </div>

      </form>
    </div>
  `
})
export class DeductSalaryDialogComponent implements OnInit {
  form!: FormGroup;
  yearMonthsList: { value: number; label: string }[] = [];

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private dialogRef: MatDialogRef<DeductSalaryDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit() {
    this.generateYearMonthsList();

    this.form = this.fb.group({
      advanceId: [this.data.id],
      userId: [this.data.userId],
      deductionAmount: [null, [Validators.required, Validators.min(1), this.balanceValidator.bind(this)]],
      yearMonth: [this.yearMonthsList[1].value, Validators.required], // default to current month
      remarks: ['']
    });
  }

  generateYearMonthsList() {
    // Generate previous month, current month, and next 4 months for convenience
    for (let i = -1; i <= 4; i++) {
      const m = moment().add(i, 'months');
      this.yearMonthsList.push({
        value: Number(m.format('YYYYMM')),
        label: m.format('MMMM YYYY')
      });
    }
  }

  balanceValidator(control: AbstractControl): ValidationErrors | null {
    if (control.value && control.value > this.data.balanceAmount) {
      return { exceedsBalance: true };
    }
    return null;
  }

  saveDeduction() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        const payload = this.form.getRawValue();
        this.masterService.saveEmployeeAdvanceDeduction(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess(`₹${payload.deductionAmount} recovered successfully.`);
            this.dialogRef.close(true);
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save deduction recovery.");
          }
        });
      }
    });
  }

  closeDialog() {
    this.dialogRef.close(false);
  }
}
