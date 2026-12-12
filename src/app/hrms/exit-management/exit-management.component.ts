import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-exit-management',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './exit-management.component.html',
  styleUrls: ['./exit-management.component.scss'],
})
export class ExitManagementComponent implements OnInit {
  loading = true;
  savingAction = false;
  downloadingId: number | null = null;

  statusFilter = 'ALL';
  searchTerm = '';
  requests: any[] = [];

  selectedItem: any = null;
  showManageModal = false;

  reviewRemark = '';
  approvedLwd = '';

  clearanceDraft: any = {
    itClearanceStatus: 'PENDING',
    itClearanceRemark: '',
    financeClearanceStatus: 'PENDING',
    financeClearanceRemark: '',
    knowledgeTransferStatus: 'PENDING',
    knowledgeTransferRemark: '',
    hrClearanceStatus: 'PENDING',
    hrClearanceRemark: '',
    fnfStatus: 'PENDING',
    fnfAmount: null,
  };

  readonly clearanceStates = ['PENDING', 'CLEARED', 'NA'];
  readonly fnfStates = ['PENDING', 'IN_PROGRESS', 'SETTLED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.portalService
      .getExitList(this.statusFilter)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          this.requests = Array.isArray(list) ? list : [];
        },
        error: () => {
          this.requests = [];
          this.snackbar.showError('Unable to load exit requests.');
        },
      });
  }

  get filteredRequests(): any[] {
    const q = (this.searchTerm || '').trim().toLowerCase();
    if (!q) return this.requests;
    return this.requests.filter((r) =>
      [r.employeeName, r.employeeCode, r.departmentName, r.designationName, r.reasonCategory, r.status]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }

  get pendingCount(): number {
    return this.requests.filter((r) => ['SUBMITTED', 'MANAGER_APPROVED'].includes(r.status)).length;
  }

  get noticeCount(): number {
    return this.requests.filter((r) => ['HR_APPROVED', 'CLEARANCE_IN_PROGRESS'].includes(r.status)).length;
  }

  get completedCount(): number {
    return this.requests.filter((r) => r.status === 'COMPLETED').length;
  }

  openManageModal(item: any): void {
    this.selectedItem = item;
    this.reviewRemark = item.hrRemark || item.managerRemark || '';
    this.approvedLwd = item.approvedLastWorkingDate || item.requestedLastWorkingDate || '';
    this.clearanceDraft = {
      itClearanceStatus: item.itClearanceStatus || 'PENDING',
      itClearanceRemark: item.itClearanceRemark || '',
      financeClearanceStatus: item.financeClearanceStatus || 'PENDING',
      financeClearanceRemark: item.financeClearanceRemark || '',
      knowledgeTransferStatus: item.knowledgeTransferStatus || 'PENDING',
      knowledgeTransferRemark: item.knowledgeTransferRemark || '',
      hrClearanceStatus: item.hrClearanceStatus || 'PENDING',
      hrClearanceRemark: item.hrClearanceRemark || '',
      fnfStatus: item.fnfStatus || 'PENDING',
      fnfAmount: item.fnfAmount ?? null,
    };
    this.showManageModal = true;
  }

  closeModal(): void {
    this.showManageModal = false;
    this.selectedItem = null;
  }

  review(action: 'APPROVE' | 'REJECT'): void {
    if (!this.selectedItem) return;
    this.savingAction = true;
    this.portalService
      .reviewExitRequest(this.selectedItem.id, {
        action,
        remark: this.reviewRemark,
        approvedLastWorkingDate: this.approvedLwd,
      })
      .pipe(finalize(() => (this.savingAction = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Exit request updated.');
          if (res?.data) {
            this.selectedItem = res.data;
          }
          this.loadRequests();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to review exit request.');
        },
      });
  }

  saveClearance(): void {
    if (!this.selectedItem) return;
    this.savingAction = true;
    this.portalService
      .updateExitClearance(this.selectedItem.id, this.clearanceDraft)
      .pipe(finalize(() => (this.savingAction = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Clearance checklist saved.');
          if (res?.data) {
            this.selectedItem = res.data;
          }
          this.loadRequests();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to save clearance checklist.');
        },
      });
  }

  completeExit(): void {
    if (!this.selectedItem) return;
    this.savingAction = true;
    this.portalService
      .completeExitRequest(this.selectedItem.id)
      .pipe(finalize(() => (this.savingAction = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Separation finalized.');
          if (res?.data) {
            this.selectedItem = res.data;
          }
          this.loadRequests();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Ensure all 4 clearances are CLEARED or NA first.');
        },
      });
  }

  downloadLetter(item: any): void {
    this.downloadingId = item.id;
    this.portalService
      .downloadExitLetterPdf(item.id)
      .pipe(finalize(() => (this.downloadingId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Separation letter is unavailable.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = res?.fileName || `Separation_Letter_${item.employeeCode || item.id}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to generate PDF letter.');
        },
      });
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'COMPLETED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'HR_APPROVED':
      case 'CLEARANCE_IN_PROGRESS':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'MANAGER_APPROVED':
      case 'SUBMITTED':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      default:
        return 'bg-secondary-subtle text-secondary border';
    }
  }
}
