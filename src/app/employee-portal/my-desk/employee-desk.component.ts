import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { EmployeePortalService } from '../employee-portal.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { forkJoin, of, catchError } from 'rxjs';
import moment from 'moment';

@Component({
  selector: 'app-employee-desk',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  templateUrl: './employee-desk.component.html',
  styleUrls: ['./employee-desk.component.scss'],
})
export class EmployeeDeskComponent implements OnInit {
  loading = true;
  currentUser: any = {};
  profile: any = {};
  shift: any = null;
  clockStatus: any = null;
  attendanceSummary: any = null;
  leaveAllocations: any[] = [];
  upcomingHolidays: any[] = [];
  noticesFeed: any[] = [];
  pendingAckCount = 0;
  latestSalary: any = null;
  isClockSubmitting = false;
  isPasswordUnchanged = false;

  todayLabel = moment().format('dddd, DD MMM YYYY');

  constructor(
    private employeePortalService: EmployeePortalService,
    private masterService: MasterServiceService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    this.employeePortalService.clockStatus$.subscribe((status) => {
      if (status) this.clockStatus = status;
    });
    this.loadDeskData();
  }

  loadDeskData(): void {
    this.loading = true;
    const yearMonth = Number(moment().format('YYYYMM'));
    const userId = this.currentUser?.id;

    forkJoin({
      profileRes: this.employeePortalService.getMyProfile().pipe(catchError(() => of(null))),
      clockRes: this.employeePortalService.getClockStatus().pipe(catchError(() => of(null))),
      attnRes: this.employeePortalService.getAttendanceDetail(yearMonth).pipe(catchError(() => of(null))),
      leaveRes: userId ? this.masterService.getLeaveDetailsByUserId(userId).pipe(catchError(() => of(null))) : of(null),
      holidayRes: this.masterService.getAllActiveHolidayList().pipe(catchError(() => of([]))),
      payrollRes: this.employeePortalService.getMyPayroll().pipe(catchError(() => of(null))),
      noticesRes: this.employeePortalService.getMyNoticesFeed().pipe(catchError(() => of(null))),
    }).subscribe(({ profileRes, clockRes, attnRes, leaveRes, holidayRes, payrollRes, noticesRes }) => {
      this.profile = profileRes?.profile || this.currentUser;
      this.shift = profileRes?.shift || null;
      this.isPasswordUnchanged = profileRes?.isPasswordChanged === 'N';
      if (clockRes) this.clockStatus = clockRes;
      this.attendanceSummary = attnRes?.summary || null;
      this.leaveAllocations = leaveRes?.leaveAllocations || [];
      const holidays = Array.isArray(holidayRes) ? holidayRes : [];
      const todayStr = moment().format('YYYY-MM-DD');
      this.upcomingHolidays = holidays
        .filter((h: any) => !h.holiday || String(h.holiday) >= todayStr)
        .slice(0, 5);
      const history = payrollRes?.salaryHistory || [];
      this.latestSalary = history.length > 0 ? history[0] : null;
      this.noticesFeed = (noticesRes?.items || []).slice(0, 4);
      this.pendingAckCount = noticesRes?.summary?.pendingAckCount || 0;
      this.loading = false;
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
        this.snackbar.showSuccess(res?.message || (isClockedIn ? 'Clocked out' : 'Clocked in'));
        this.loadDeskData();
      },
      error: (err: any) => {
        this.isClockSubmitting = false;
        this.snackbar.showError(err?.error?.message || 'Clock action failed');
      },
    });
  }
}
