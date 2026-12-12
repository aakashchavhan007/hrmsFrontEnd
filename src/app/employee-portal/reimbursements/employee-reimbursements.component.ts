import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { CommonService } from 'app/_services/common.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-reimbursements',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-reimbursements.component.html',
  styleUrls: ['./employee-reimbursements.component.scss'],
})
export class EmployeeReimbursementsComponent implements OnInit {
  loading = true;
  submitting = false;
  openingReceiptId: number | null = null;

  statusFilter = 'ALL';
  categoryFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  claims: any[] = [];

  showSubmitModal = false;
  selectedClaim: any = null;
  selectedFile: File | null = null;

  draft: any = {
    title: '',
    category: 'Travel & Conveyance',
    expenseDate: new Date().toISOString().slice(0, 10),
    amount: null,
    currency: 'INR',
    merchantName: '',
    description: '',
  };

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
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadClaims();
  }

  loadClaims(): void {
    this.loading = true;
    this.portalService
      .getMyReimbursements({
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

  openSubmitModal(): void {
    this.draft = {
      title: '',
      category: 'Travel & Conveyance',
      expenseDate: new Date().toISOString().slice(0, 10),
      amount: null,
      currency: 'INR',
      merchantName: '',
      description: '',
    };
    this.selectedFile = null;
    this.showSubmitModal = true;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input?.files && input.files.length > 0 ? input.files[0] : null;
  }

  submitClaim(): void {
    if (!(this.draft.title || '').trim() || !this.draft.expenseDate || !(Number(this.draft.amount) > 0)) {
      this.snackbar.showWarning('Please enter claim title, expense date, and a positive amount.');
      return;
    }

    this.submitting = true;
    this.portalService
      .submitReimbursement({
        title: String(this.draft.title).trim(),
        category: this.draft.category,
        expenseDate: this.draft.expenseDate,
        amount: Number(this.draft.amount),
        currency: this.draft.currency || 'INR',
        merchantName: this.draft.merchantName,
        description: this.draft.description,
      })
      .subscribe({
        next: (res) => {
          const claimId = res?.claim?.id;
          if (this.selectedFile && claimId) {
            this.portalService
              .uploadReimbursementReceipt(claimId, this.selectedFile)
              .pipe(finalize(() => (this.submitting = false)))
              .subscribe({
                next: () => {
                  this.snackbar.showSuccess(res?.message || 'Claim & receipt submitted.');
                  this.showSubmitModal = false;
                  this.loadClaims();
                },
                error: () => {
                  this.snackbar.showWarning('Claim submitted, but receipt upload failed.');
                  this.showSubmitModal = false;
                  this.loadClaims();
                },
              });
          } else {
            this.submitting = false;
            this.snackbar.showSuccess(res?.message || 'Expense claim submitted.');
            this.showSubmitModal = false;
            this.loadClaims();
          }
        },
        error: (err) => {
          this.submitting = false;
          this.snackbar.showError(err?.error?.message || 'Unable to submit expense claim.');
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

  cancelClaim(claim: any): void {
    this.commonService
      .passParameter({
        title: 'Cancel Expense Claim?',
        text: `Cancel ${claim.claimNumber} (${claim.title})?`,
        confirmButtonText: 'Yes, Cancel Claim',
        cancelButtonText: 'Keep',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((confirmed: boolean) => {
        if (!confirmed) return;
        this.portalService.cancelReimbursement(claim.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Claim cancelled.');
            this.loadClaims();
          },
          error: (err) => {
            this.snackbar.showError(err?.error?.message || 'Unable to cancel claim.');
          },
        });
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
