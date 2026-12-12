import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-reimbursements-console',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './reimbursements-console.component.html',
  styleUrls: ['./reimbursements-console.component.scss'],
})
export class ReimbursementsConsoleComponent implements OnInit {
  loading = true;
  processing = false;
  openingReceiptId: number | null = null;

  statusFilter = 'ALL';
  categoryFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  claims: any[] = [];

  activeClaim: any = null;
  actionMode: 'REVIEW' | 'PAY' | null = null;
  reviewRemark = '';
  paymentReference = '';

  readonly categories = [
    'Travel & Conveyance',
    'Meals & Client Hosting',
    'Hotel & Lodging',
    'Work From Home Setup',
    'Internet & Mobile',
    'Certification & Training',
    'Medical / Wellness',
    'Other',
  ];
  readonly statuses = ['PENDING', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadClaims();
  }

  loadClaims(): void {
    this.loading = true;
    this.portalService
      .getAdminReimbursements({
        status: this.statusFilter,
        category: this.categoryFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.claims = Array.isArray(res?.items) ? res.items : [];
        },
        error: () => {
          this.claims = [];
          this.snackbar.showError('Unable to load reimbursement claims.');
        },
      });
  }

  openReviewModal(claim: any): void {
    this.activeClaim = claim;
    this.actionMode = 'REVIEW';
    this.reviewRemark = '';
  }

  openPayModal(claim: any): void {
    this.activeClaim = claim;
    this.actionMode = 'PAY';
    this.paymentReference = '';
    this.reviewRemark = '';
  }

  closeModal(): void {
    this.activeClaim = null;
    this.actionMode = null;
  }

  submitReview(action: 'APPROVE' | 'REJECT'): void {
    if (!this.activeClaim) return;
    if (action === 'REJECT' && !this.reviewRemark.trim()) {
      this.snackbar.showWarning('Please provide a reason when rejecting a claim.');
      return;
    }

    this.processing = true;
    this.portalService
      .reviewReimbursement(this.activeClaim.id, {
        action,
        remark: this.reviewRemark.trim(),
      })
      .pipe(finalize(() => (this.processing = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Claim updated.');
          this.closeModal();
          this.loadClaims();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to process review.');
        },
      });
  }

  submitPayout(): void {
    if (!this.activeClaim) return;
    this.processing = true;
    this.portalService
      .markReimbursementPaid(this.activeClaim.id, {
        paymentReference: this.paymentReference.trim(),
        remark: this.reviewRemark.trim(),
      })
      .pipe(finalize(() => (this.processing = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Claim marked as paid.');
          this.closeModal();
          this.loadClaims();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to mark claim paid.');
        },
      });
  }

  viewReceipt(claim: any): void {
    this.openingReceiptId = claim.id;
    this.portalService
      .getReimbursementReceipt(claim.id)
      .pipe(finalize(() => (this.openingReceiptId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Receipt file not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.snackbar.showError('Unable to open receipt.');
        },
      });
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'PENDING':
        return 'bg-warning-subtle text-warning';
      case 'APPROVED':
        return 'bg-info-subtle text-info';
      case 'PAID':
        return 'bg-success-subtle text-success';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      default:
        return 'bg-secondary-subtle text-secondary';
    }
  }
}
