import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { CommonService } from 'app/_services/common.service';
import { SharedModule } from 'app/_shared/shared.module';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { ShiftAssignmentDialogComponent } from './shift-assignment-dialog/shift-assignment-dialog.component';
import moment from 'moment';

export interface ShiftAssignmentItem {
  id: number;
  employeeId: number;
  shiftId: number;
  orgId: number;
  branchId: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  activeFlag: string;
  employeeName?: string;
  employeeCode?: string;
  shiftCode?: string;
  shiftName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  nightShift?: boolean;
  formattedRange?: string;
}

@Component({
  selector: 'app-shift-assignment',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './shift-assignment.component.html',
  styleUrls: ['./shift-assignment.component.scss']
})
export class ShiftAssignmentComponent implements OnInit {
  allAssignments: ShiftAssignmentItem[] = [];
  filteredAssignments: ShiftAssignmentItem[] = [];
  paginatedAssignments: ShiftAssignmentItem[] = [];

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
    this.loadAssignments();
  }

  loadAssignments(): void {
    this.isLoading = true;
    this.commonService.startLoader();

    this.masterService.getAllEmployeeShiftAssignments(this.currentOrgId, this.currentBranchId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();

        const data: any[] = Array.isArray(res) ? res : (res?.content || []);
        this.allAssignments = data.map((item: any) => ({
          ...item,
          formattedRange: this.formatDateRange(item.effectiveFrom, item.effectiveTo)
        }));

        this.applyFilter();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();
        console.error('Error fetching shift assignments:', err);
        this.masterService.showError('Failed to load shift assignments');
      }
    });
  }

  formatDateRange(from: string, to?: string | null): string {
    const fromStr = from ? moment(from, 'YYYY-MM-DD').format('DD-MM-YYYY') : '';
    if (!to) {
      return `${fromStr} onwards (Ongoing)`;
    }
    const toStr = moment(to, 'YYYY-MM-DD').format('DD-MM-YYYY');
    return `${fromStr} to ${toStr}`;
  }

  applyFilter(): void {
    let list = [...this.allAssignments];

    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      list = list.filter((item: ShiftAssignmentItem) =>
        (item.employeeName && item.employeeName.toLowerCase().includes(term)) ||
        (item.employeeCode && item.employeeCode.toLowerCase().includes(term)) ||
        (item.shiftName && item.shiftName.toLowerCase().includes(term)) ||
        (item.shiftCode && item.shiftCode.toLowerCase().includes(term)) ||
        (item.formattedRange && item.formattedRange.toLowerCase().includes(term))
      );
    }

    this.filteredAssignments = list;
    this.totalRows = list.length;
    this.updatePagination();
  }

  updatePagination(): void {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedAssignments = this.filteredAssignments.slice(start, end);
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

  openAddAssignmentDialog(): void {
    const ref = this.dialog.open(ShiftAssignmentDialogComponent, {
      width: '580px',
      data: {
        isEdit: false,
        orgId: this.currentOrgId,
        branchId: this.currentBranchId
      }
    });

    ref.afterClosed().subscribe(payload => {
      if (payload) {
        this.commonService.startLoader();
        this.masterService.saveEmployeeShiftAssignment(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess('Employee shift assigned successfully!');
            this.loadAssignments();
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            const msg = err?.error?.message || err?.error || err?.message || 'Failed to save shift assignment';
            this.masterService.showError(msg);
          }
        });
      }
    });
  }

  openEditAssignmentDialog(assignment: ShiftAssignmentItem): void {
    const ref = this.dialog.open(ShiftAssignmentDialogComponent, {
      width: '580px',
      data: {
        isEdit: true,
        assignment: assignment,
        orgId: this.currentOrgId,
        branchId: this.currentBranchId
      }
    });

    ref.afterClosed().subscribe(payload => {
      if (payload) {
        this.commonService.startLoader();
        this.masterService.updateEmployeeShiftAssignment(assignment.id, payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess('Shift assignment updated successfully!');
            this.loadAssignments();
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            const msg = err?.error?.message || err?.error || err?.message || 'Failed to update shift assignment';
            this.masterService.showError(msg);
          }
        });
      }
    });
  }

  onToggleActive(assignment: ShiftAssignmentItem): void {
    const newFlag = assignment.activeFlag === 'Y' ? 'N' : 'Y';
    const message = newFlag === 'Y' ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;

    this.commonService.passParameter(message).then((confirmed: boolean) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.activeInactiveEmployeeShiftAssignment(
          assignment.id, this.currentOrgId, this.currentBranchId, newFlag
        ).subscribe({
          next: () => {
            this.commonService.stopLoader();
            assignment.activeFlag = newFlag;
            this.masterService.showSuccess(`Shift assignment ${newFlag === 'Y' ? 'activated' : 'deactivated'} successfully!`);
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            this.masterService.showError(err?.error?.message || 'Failed to update assignment status');
          }
        });
      }
    });
  }
}
