import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { EmployeePortalService } from '../employee-portal.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import moment from 'moment';
import { forkJoin, of, catchError } from 'rxjs';

@Component({
  selector: 'app-employee-leave',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  templateUrl: './employee-leave.component.html',
  styleUrls: ['./employee-leave.component.scss'],
})
export class EmployeeLeaveComponent implements OnInit {
  loading = true;
  submitting = false;
  showApplyForm = false;

  currentUser: any = {};
  profile: any = {};
  allocations: any[] = [];
  leaveTypes: any[] = [];
  myLeaves: any[] = [];

  applyForm!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private masterService: MasterServiceService,
    private employeePortalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    this.applyForm = this.fb.group({
      leaveTypeId: [null, Validators.required],
      applFromDate: ['', Validators.required],
      applToDate: ['', Validators.required],
      totalLeaveDays: [{ value: 0, disabled: true }],
      leaveSubject: ['Leave Application', Validators.required],
      reason: ['', Validators.required],
      leaveAddress: ['', Validators.required],
    });

    this.applyForm.get('applFromDate')?.valueChanges.subscribe(() => this.recalcDays());
    this.applyForm.get('applToDate')?.valueChanges.subscribe(() => this.recalcDays());

    this.loadLeaveData();
  }

  loadLeaveData(): void {
    this.loading = true;
    const userId = this.currentUser?.id;
    forkJoin({
      profileRes: this.employeePortalService.getMyProfile().pipe(catchError(() => of(null))),
      allocRes: userId ? this.masterService.getLeaveDetailsByUserId(userId).pipe(catchError(() => of(null))) : of(null),
      typesRes: this.masterService.getAllLeaveTypes({ page: 0, size: 100 }).pipe(catchError(() => of(null))),
      ledgerRes: this.masterService.getAllEmployeeLeaveLedger({ pageNo: 0, pageSize: 100, sortBy: 'createDtTm', sortDir: 'DESC' }).pipe(catchError(() => of(null))),
    }).subscribe(({ profileRes, allocRes, typesRes, ledgerRes }) => {
      this.profile = profileRes?.profile || {};
      this.allocations = allocRes?.leaveAllocations || [];
      this.leaveTypes = typesRes?.content || typesRes?.mstLeaveTypeDtoList || (Array.isArray(typesRes) ? typesRes : []);
      const allLedgers = ledgerRes?.employeeLeaveLedgerDtoList || ledgerRes?.content || [];
      this.myLeaves = userId
        ? allLedgers.filter((row: any) => Number(row.userId) === Number(userId))
        : allLedgers;
      this.loading = false;
    });
  }

  recalcDays(): void {
    const fromVal = this.applyForm.get('applFromDate')?.value;
    const toVal = this.applyForm.get('applToDate')?.value;
    if (fromVal && toVal) {
      const from = moment(fromVal);
      const to = moment(toVal);
      const days = to.isSameOrAfter(from) ? to.diff(from, 'days') + 1 : 0;
      this.applyForm.get('totalLeaveDays')?.setValue(days, { emitEvent: false });
    } else {
      this.applyForm.get('totalLeaveDays')?.setValue(0, { emitEvent: false });
    }
  }

  submitLeave(): void {
    this.applyForm.markAllAsTouched();
    if (this.applyForm.invalid) return;

    const raw = this.applyForm.getRawValue();
    if (!raw.totalLeaveDays || raw.totalLeaveDays < 1) {
      this.snackbar.showError('To Date must be on or after From Date.');
      return;
    }

    const matchingAlloc = this.allocations.find(
      (a: any) => Number(a.leaveTypeId) === Number(raw.leaveTypeId)
    );
    if (matchingAlloc && raw.totalLeaveDays > Number(matchingAlloc.unUsedLeaves || 0)) {
      this.snackbar.showError('Applied leave days exceed available leave balance.');
      return;
    }

    const payload = {
      userId: this.currentUser?.id,
      leaveSubject: raw.leaveSubject || 'Leave Application',
      reason: raw.reason,
      totalLeaveDays: raw.totalLeaveDays,
      status: 'APPLICATION_CREATED',
      designationId: this.profile?.designationId || 202,
      leaveTypeId: Number(raw.leaveTypeId),
      applFromDate: moment(raw.applFromDate).format('YYYY-MM-DDTHH:mm:ss'),
      applToDate: moment(raw.applToDate).format('YYYY-MM-DDTHH:mm:ss'),
      leaveAddress: raw.leaveAddress,
    };

    this.submitting = true;
    this.masterService.saveEmployeeLeaveLedger(payload).subscribe({
      next: (respStr: any) => {
        this.submitting = false;
        let parsed: any = respStr;
        if (typeof respStr === 'string') {
          try {
            parsed = JSON.parse(respStr);
          } catch {}
        }
        if (parsed?.status && String(parsed.status).toLowerCase() === 'failed') {
          this.snackbar.showError(parsed.message || 'Unable to apply leave.');
          return;
        }
        this.snackbar.showSuccess('Leave application submitted.');
        this.showApplyForm = false;
        this.applyForm.reset({ leaveSubject: 'Leave Application', totalLeaveDays: 0 });
        this.loadLeaveData();
      },
      error: (err) => {
        this.submitting = false;
        this.snackbar.showError(err?.error?.message || 'Failed to submit leave application.');
      },
    });
  }

  getStatusBadge(status: string): string {
    const s = String(status || '').toUpperCase();
    if (s.includes('APPROV')) return 'bg-success-subtle text-success border-success-subtle';
    if (s.includes('REJECT') || s.includes('CANCEL')) return 'bg-danger-subtle text-danger border-danger-subtle';
    return 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
  }

  canCancel(status: string): boolean {
    return String(status || '').toUpperCase() === 'APPLICATION_CREATED';
  }

  cancelLeave(item: any): void {
    if (!item?.id) return;
    this.employeePortalService.cancelMyLeave(item.id).subscribe({
      next: () => {
        this.snackbar.showSuccess('Leave application cancelled.');
        this.loadLeaveData();
      },
      error: (err) => {
        this.snackbar.showError(err?.error?.message || 'Unable to cancel leave.');
      },
    });
  }
}
