import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { EmployeePortalService } from '../employee-portal.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import moment from 'moment';

interface DayAttendanceRow {
  day: number;
  isoDate: string;
  dateStr: string;
  dayName: string;
  status: string;
  inTime: string | null;
  outTime: string | null;
  workDuration: string;
}

@Component({
  selector: 'app-employee-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './employee-attendance.component.html',
  styleUrls: ['./employee-attendance.component.scss'],
})
export class EmployeeAttendanceComponent implements OnInit {
  selectedMonth = moment().month() + 1;
  selectedYear = moment().year();
  months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];
  years = [2024, 2025, 2026, 2027, 2028];

  loading = true;
  summary: any = {};
  rows: DayAttendanceRow[] = [];
  clockStatus: any = null;
  isClockSubmitting = false;

  // Regularization & WFH
  showRegForm = false;
  submittingReg = false;
  loadingRegs = false;
  regRequests: any[] = [];
  maxDateIso = moment().format('YYYY-MM-DD');
  regForm = {
    attendanceDate: moment().format('YYYY-MM-DD'),
    requestType: 'MISSED_PUNCH',
    requestedInTime: '09:30',
    requestedOutTime: '18:30',
    reason: '',
  };

  constructor(
    private employeePortalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.employeePortalService.clockStatus$.subscribe((status) => {
      if (status) this.clockStatus = status;
    });
    this.employeePortalService.getClockStatus().subscribe({ error: () => {} });
    this.loadAttendance();
    this.loadMyRegularizations();
  }

  loadAttendance(): void {
    this.loading = true;
    const yearMonth = Number(`${this.selectedYear}${String(this.selectedMonth).padStart(2, '0')}`);
    this.employeePortalService.getAttendanceDetail(yearMonth).subscribe({
      next: (res) => {
        this.summary = res?.summary || {};
        const punches = res?.punches || {};
        const daysCount = moment(`${this.selectedYear}-${String(this.selectedMonth).padStart(2, '0')}-01`).daysInMonth();
        const list: DayAttendanceRow[] = [];

        for (let d = 1; d <= daysCount; d++) {
          const m = moment(`${this.selectedYear}-${String(this.selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
          const status = this.summary[`day${d}`] || '-';
          const punch = punches[d] || punches[String(d)] || {};
          const mins = Number(punch.workMinutes || 0);
          const hrs = mins > 0 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : '-';

          list.push({
            day: d,
            isoDate: m.format('YYYY-MM-DD'),
            dateStr: m.format('DD MMM YYYY'),
            dayName: m.format('ddd'),
            status: punch.inTime && !punch.outTime ? 'CLOCKED IN' : status,
            inTime: punch.inTime || null,
            outTime: punch.outTime || null,
            workDuration: hrs,
          });
        }
        this.rows = list;
        this.loading = false;
      },
      error: () => {
        this.rows = [];
        this.loading = false;
      },
    });
  }

  toggleClock(): void {
    if (this.isClockSubmitting || this.clockStatus?.clockedOut) return;
    this.isClockSubmitting = true;
    const isClockedIn = !!this.clockStatus?.clockedIn;
    const obs$ = isClockedIn ? this.employeePortalService.clockOut() : this.employeePortalService.clockIn();
    obs$.subscribe({
      next: (res: any) => {
        this.isClockSubmitting = false;
        this.snackbar.showSuccess(res?.message || 'Attendance updated');
        this.loadAttendance();
      },
      error: (err: any) => {
        this.isClockSubmitting = false;
        this.snackbar.showError(err?.error?.message || 'Clock action failed');
      },
    });
  }

  getBadgeClass(status: string): string {
    const s = String(status || '').toUpperCase();
    if (s === 'PR' || s === 'CLOCKED IN' || s === 'APPROVED') return 'bg-success-subtle text-success border-success-subtle';
    if (s === 'AB' || s === 'REJECTED') return 'bg-danger-subtle text-danger border-danger-subtle';
    if (s === 'WO') return 'bg-secondary-subtle text-secondary border-secondary-subtle';
    if (s === 'HD' || s === 'PENDING') return 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
    return 'bg-info-subtle text-info-emphasis border-info-subtle';
  }

  openRegularizeForDate(row?: DayAttendanceRow): void {
    this.showRegForm = true;
    if (row?.isoDate) {
      this.regForm.attendanceDate = row.isoDate;
    }
  }

  loadMyRegularizations(): void {
    this.loadingRegs = true;
    this.employeePortalService.getMyRegularizations().subscribe({
      next: (rows) => {
        this.regRequests = Array.isArray(rows) ? rows : [];
        this.loadingRegs = false;
      },
      error: () => {
        this.regRequests = [];
        this.loadingRegs = false;
      },
    });
  }

  submitRegularization(): void {
    if (this.submittingReg) return;
    if (!this.regForm.attendanceDate || !this.regForm.reason.trim()) {
      this.snackbar.showError('Please enter attendance date and reason.');
      return;
    }
    this.submittingReg = true;
    this.employeePortalService.submitRegularization({
      attendanceDate: this.regForm.attendanceDate,
      requestType: this.regForm.requestType,
      requestedInTime: this.regForm.requestedInTime || '09:30',
      requestedOutTime: this.regForm.requestedOutTime || '18:30',
      reason: this.regForm.reason.trim(),
    }).subscribe({
      next: (res) => {
        this.submittingReg = false;
        this.snackbar.showSuccess(res?.message || 'Regularization request submitted.');
        this.showRegForm = false;
        this.regForm.reason = '';
        this.loadMyRegularizations();
      },
      error: (err) => {
        this.submittingReg = false;
        this.snackbar.showError(err?.error?.message || 'Failed to submit regularization request.');
      },
    });
  }

  cancelRegularization(item: any): void {
    if (!item?.id) return;
    this.employeePortalService.cancelRegularization(item.id).subscribe({
      next: () => {
        this.snackbar.showSuccess('Regularization request cancelled.');
        this.loadMyRegularizations();
      },
      error: (err) => {
        this.snackbar.showError(err?.error?.message || 'Unable to cancel request.');
      },
    });
  }
}
