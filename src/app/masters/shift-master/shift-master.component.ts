import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { CommonService } from 'app/_services/common.service';
import { SharedModule } from 'app/_shared/shared.module';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { ShiftDialogComponent } from './shift-dialog/shift-dialog.component';

export interface ShiftItem {
  id: number;
  orgId: number;
  branchId: number;
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  breakDurationMinutes: number;
  gracePeriodMinutes: number;
  nightShift: boolean;
  activeFlag: string;
  formattedTiming?: string;
  netWorkHours?: string;
}

@Component({
  selector: 'app-shift-master',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './shift-master.component.html',
  styleUrls: ['./shift-master.component.scss']
})
export class ShiftMasterComponent implements OnInit {
  allShifts: ShiftItem[] = [];
  filteredShifts: ShiftItem[] = [];
  paginatedShifts: ShiftItem[] = [];

  searchTerm: string = '';
  totalRows: number = 0;
  pageSize: number = 10;
  currentPage: number = 0;
  pageSizeOptions: number[] = [10, 25, 50, 100];
  isLoading: boolean = false;

  currentOrgId: number = 1;
  currentBranchId: number = 1;

  constructor(
    private masterService: MasterServiceService,
    private commonService: CommonService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        this.currentOrgId = Number(u.organizationId || u.orgId || 1);
        this.currentBranchId = Number(u.branchId || 1);
      } catch (e) {
        this.currentOrgId = 1;
        this.currentBranchId = 1;
      }
    }
    this.loadShifts();
  }

  loadShifts(): void {
    this.isLoading = true;
    this.commonService.startLoader();

    this.masterService.getAllShifts(this.currentOrgId, this.currentBranchId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();

        const data: any[] = Array.isArray(res) ? res : (res?.content || []);
        this.allShifts = data.map((item: any) => ({
          ...item,
          formattedTiming: this.formatTimingRange(item.startTime, item.endTime),
          netWorkHours: this.calculateNetHours(item.startTime, item.endTime, item.breakDurationMinutes, item.nightShift)
        }));

        this.applyFilter();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();
        console.error('Error fetching shifts:', err);
        this.masterService.showError('Failed to load shifts');
      }
    });
  }

  formatTimingRange(start: string, end: string): string {
    if (!start || !end) return '';
    return `${this.formatTime(start)} - ${this.formatTime(end)}`;
  }

  formatTime(val: string): string {
    if (!val) return '';
    const match = val.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return val;
    let h = parseInt(match[1], 10);
    const m = match[2];
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
  }

  calculateNetHours(start: string, end: string, breakMins: number = 0, isNight: boolean = false): string {
    if (!start || !end) return '';
    const startM = this.toMinutes(start);
    const endM = this.toMinutes(end);
    let diff = endM - startM;
    if (diff < 0 || isNight) {
      diff += 24 * 60;
    }
    const netMinutes = Math.max(0, diff - (breakMins || 0));
    const h = Math.floor(netMinutes / 60);
    const m = netMinutes % 60;
    return `${h}h ${m > 0 ? m + 'm' : ''} net`;
  }

  private toMinutes(timeStr: string): number {
    const match = timeStr.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return 0;
    return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  }

  applyFilter(): void {
    let list = [...this.allShifts];

    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      list = list.filter((item: ShiftItem) =>
        (item.shiftCode && item.shiftCode.toLowerCase().includes(term)) ||
        (item.shiftName && item.shiftName.toLowerCase().includes(term)) ||
        (item.formattedTiming && item.formattedTiming.toLowerCase().includes(term))
      );
    }

    this.filteredShifts = list;
    this.totalRows = list.length;
    this.updatePagination();
  }

  updatePagination(): void {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedShifts = this.filteredShifts.slice(start, end);
  }

  onSearchChange(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 0;
    this.applyFilter();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePagination();
  }

  openAddShiftDialog(): void {
    const ref = this.dialog.open(ShiftDialogComponent, {
      width: '540px',
      data: {
        isEdit: false,
        orgId: this.currentOrgId,
        branchId: this.currentBranchId
      }
    });

    ref.afterClosed().subscribe(payload => {
      if (payload) {
        this.commonService.startLoader();
        this.masterService.saveShift(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess('Shift created successfully!');
            this.loadShifts();
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            this.masterService.showError(err?.error?.message || err?.error || 'Failed to save shift');
          }
        });
      }
    });
  }

  openEditShiftDialog(shift: ShiftItem): void {
    const ref = this.dialog.open(ShiftDialogComponent, {
      width: '540px',
      data: {
        isEdit: true,
        shift: shift,
        orgId: this.currentOrgId,
        branchId: this.currentBranchId
      }
    });

    ref.afterClosed().subscribe(payload => {
      if (payload) {
        this.commonService.startLoader();
        this.masterService.updateShift(shift.id, payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess('Shift updated successfully!');
            this.loadShifts();
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            this.masterService.showError(err?.error?.message || err?.error || 'Failed to update shift');
          }
        });
      }
    });
  }

  onToggleActive(shift: ShiftItem): void {
    const newFlag = shift.activeFlag === 'Y' ? 'N' : 'Y';
    const message = newFlag === 'Y' ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;

    this.commonService.passParameter(message).then((confirmed: boolean) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.activeInactiveShift(shift.id, this.currentOrgId, this.currentBranchId, newFlag).subscribe({
          next: () => {
            this.commonService.stopLoader();
            shift.activeFlag = newFlag;
            this.masterService.showSuccess(`Shift ${newFlag === 'Y' ? 'activated' : 'deactivated'} successfully!`);
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            this.masterService.showError(err?.error?.message || 'Failed to update shift status');
          }
        });
      }
    });
  }
}
