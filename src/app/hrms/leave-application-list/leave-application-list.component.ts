import { Component, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-leave-application-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-application-list.component.html',
  styleUrl: './leave-application-list.component.scss'
})
export class LeaveApplicationListComponent implements OnInit {
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm = '';
  activeTab: 'pending' | 'completed' = 'pending';
  isApprover = false;
  reviewTarget: any = null;
  reviewAction: 'APPLICATION_APPROVED' | 'REJECTED' = 'APPLICATION_APPROVED';
  reviewRemarkText = '';
  isSubmittingReview = false;

  columns = [
    { key: 'srNo', label: 'Sr.No.', width: '60px' },
    { key: 'employeeId', label: 'User Id' },
    { key: 'employeeName', label: 'User Name' },
    { key: 'department', label: 'Department' },
    { key: 'fromDate', label: 'From Date' },
    { key: 'toDate', label: 'To Date' },
    { key: 'appliedLeave', label: 'Applied Leave' },
    { key: 'leaveType', label: 'Leave Type' },
    { key: 'leaveReason', label: 'Leave Reason' },
    { key: 'reviewRemark', label: 'Approval Remark' },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions', width: '160px' }
  ];

  private searchSubject = new Subject<string>();

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      this.currentPage = 0;
      this.getTableData({
        searchParam: filterValue,
        page: this.currentPage,
        size: this.pageSize,
        sortBy: 'createDtTm',
        sortDir: 'desc'
      });
    });
  }

  ngOnInit() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const upperRoles = (currentUser?.roles || []).map((r: string) => String(r).toUpperCase());
    this.isApprover = upperRoles.some((r: string) =>
      ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN', 'ADMIN', 'BRANCH-HEAD', 'BRANCH HEAD', 'BRANCH-MANAGER'].includes(r)
    );
    this.getTableData({ searchParam: '', page: 0, size: 10, sortBy: 'createDtTm', sortDir: 'desc' });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.searchSubject.next(filterValue.trim());
  }

  getTableData(paramData: any): void {
    this.commonService.startLoader();
    const apiParams = {
      pageNo: paramData.page !== undefined ? paramData.page : 0,
      pageSize: paramData.size !== undefined ? paramData.size : 10,
      sortBy: paramData.sortBy || 'createDtTm',
      sortDir: paramData.sortDir || 'desc',
      searchParam: paramData.searchParam || ''
    };

    this.masterService.getAllEmployeeLeaveLedger(apiParams).subscribe({
      next: (res: any) => {
        if (res && res.employeeLeaveLedgerDtoList) {
          this.moduleData.data = res.employeeLeaveLedgerDtoList || [];
          this.totalRows = res?.totalElements || 0;
        } else if (res && res.content) {
          this.moduleData.data = res.content || [];
          this.totalRows = res?.totalElements || 0;
        } else {
          this.moduleData.data = [];
          this.totalRows = 0;
        }
        this.contentLoaded = true;
      },
      error: (err) => {
        console.error(err);
        this.contentLoaded = true;
      },
      complete: () => {
        this.commonService.stopLoader();
      }
    });
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getTableData({
      searchParam: this.searchTerm,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'createDtTm',
      sortDir: 'desc'
    });
  }

  setTab(tab: 'pending' | 'completed') {
    this.activeTab = tab;
  }

  get filteredRows() {
    return this.moduleData.data.filter(row => {
      const s = (row.status || '').toUpperCase();
      const isPending = s === 'APPLICATION_CREATED' || s === 'PENDING';
      if (s === 'DELETED') {
        return false;
      }
      if (this.activeTab === 'pending') {
        return isPending;
      } else {
        return !isPending;
      }
    });
  }

  isPendingRow(row: any): boolean {
    const s = String(row?.status || '').toUpperCase();
    return s === 'APPLICATION_CREATED' || s === 'PENDING';
  }

  getStatusBadgeClass(status: string): string {
    const s = String(status || '').toUpperCase();
    if (s.includes('APPROV')) return 'bg-success text-white';
    if (s.includes('REJECT') || s.includes('CANCEL')) return 'bg-danger text-white';
    return 'bg-warning text-dark';
  }

  getStatusLabel(status: string): string {
    const s = String(status || '').toUpperCase();
    if (s === 'APPLICATION_CREATED' || s === 'PENDING') return 'Pending';
    if (s === 'APPLICATION_APPROVED' || s === 'APPROVED') return 'Approved';
    if (s === 'REJECTED') return 'Rejected';
    if (s === 'CANCELLED') return 'Cancelled';
    return status || '-';
  }

  openReviewModal(row: any, action: 'APPLICATION_APPROVED' | 'REJECTED') {
    this.reviewTarget = row;
    this.reviewAction = action;
    this.reviewRemarkText = '';
  }

  closeReviewModal() {
    this.reviewTarget = null;
    this.reviewRemarkText = '';
  }

  submitReview() {
    if (!this.reviewTarget?.id || this.isSubmittingReview) return;
    if (this.reviewAction === 'REJECTED' && !this.reviewRemarkText.trim()) {
      this.masterService.showError('Please enter a reason when rejecting a leave application.');
      return;
    }
    this.isSubmittingReview = true;
    this.masterService.reviewEmployeeLeaveLedger({
      id: this.reviewTarget.id,
      status: this.reviewAction,
      reviewRemark: this.reviewRemarkText.trim(),
    }).subscribe({
      next: (res: any) => {
        this.isSubmittingReview = false;
        this.masterService.showSuccess(
          res?.message || (this.reviewAction === 'APPLICATION_APPROVED' ? 'Leave approved.' : 'Leave rejected.')
        );
        this.closeReviewModal();
        this.getTableData({
          searchParam: this.searchTerm,
          page: this.currentPage,
          size: this.pageSize,
          sortBy: 'createDtTm',
          sortDir: 'desc'
        });
      },
      error: (err) => {
        this.isSubmittingReview = false;
        this.masterService.showError(err?.error?.message || 'Unable to process leave review.');
      }
    });
  }

  navigateToAddEdit(row?: any) {
    if (row) {
      this.router.navigate(['/hrms/leave-application-form'], { state: { row } });
    } else {
      this.router.navigate(['/hrms/leave-application-form']);
    }
  }

  onDelete(row: any) {
    this.commonService.passParameter(ALERT_MESSAGES.CONFIRM_DELETE).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        const payload = {
          ...row,
          status: 'DELETED'
        };
        this.masterService.saveEmployeeLeaveLedger(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Leave Application deleted successfully.");
            this.getTableData({
              searchParam: this.searchTerm,
              page: this.currentPage,
              size: this.pageSize,
              sortBy: 'createDtTm',
              sortDir: 'desc'
            });
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to delete leave application.");
          }
        });
      }
    });
  }
}
