import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-tax-declarations-console',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './tax-declarations-console.component.html',
  styleUrls: ['./tax-declarations-console.component.scss'],
})
export class TaxDeclarationsConsoleComponent implements OnInit {
  loading = true;
  loadingDetail = false;
  savingReview = false;
  openingProofId: number | null = null;

  financialYearFilter = '2026-27';
  statusFilter = 'ALL';
  regimeFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  declarations: any[] = [];

  showReviewModal = false;
  activeDecl: any = null;
  activeItems: any[] = [];
  reviewRemark = '';

  readonly financialYears = ['ALL', '2026-27', '2025-26'];
  readonly statuses = ['DRAFT', 'SUBMITTED', 'VERIFIED', 'REJECTED', 'LOCKED'];
  readonly regimes = ['NEW', 'OLD'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadDeclarations();
  }

  loadDeclarations(): void {
    this.loading = true;
    this.portalService
      .getAdminTaxDeclarations({
        financialYear: this.financialYearFilter,
        status: this.statusFilter,
        taxRegime: this.regimeFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.declarations = Array.isArray(res?.items) ? res.items : [];
        },
        error: () => {
          this.declarations = [];
          this.snackbar.showError('Unable to load tax declarations.');
        },
      });
  }

  openReviewModal(decl: any): void {
    this.activeDecl = decl;
    this.activeItems = [];
    this.reviewRemark = decl.reviewRemark || '';
    this.showReviewModal = true;
    this.loadingDetail = true;

    this.portalService
      .getAdminTaxDeclarationDetail(decl.id)
      .pipe(finalize(() => (this.loadingDetail = false)))
      .subscribe({
        next: (res) => {
          this.activeDecl = res?.declaration || decl;
          this.activeItems = (Array.isArray(res?.items) ? res.items : []).map((i: any) => ({
            ...i,
            approvedAmount: i.approvedAmount && Number(i.approvedAmount) > 0 ? i.approvedAmount : i.declaredAmount,
            itemStatus: i.itemStatus && i.itemStatus !== 'PENDING' ? i.itemStatus : 'VERIFIED',
          }));
        },
        error: () => {
          this.snackbar.showError('Unable to load declaration details.');
        },
      });
  }

  viewProof(item: any): void {
    this.openingProofId = item.id;
    this.portalService
      .getTaxItemProof(item.id)
      .pipe(finalize(() => (this.openingProofId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Proof file not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.snackbar.showError('Unable to open proof.');
        },
      });
  }

  submitDecision(action: 'VERIFY' | 'REJECT' | 'LOCK'): void {
    if (!this.activeDecl) return;
    if (action === 'REJECT' && !this.reviewRemark.trim()) {
      this.snackbar.showWarning('Please provide a reason when returning the declaration.');
      return;
    }

    this.savingReview = true;
    const itemDecisions = this.activeItems.map((i) => ({
      id: i.id,
      itemStatus: action === 'REJECT' ? (i.itemStatus === 'REJECTED' ? 'REJECTED' : 'PENDING') : i.itemStatus,
      approvedAmount: Number(i.approvedAmount || 0),
      hrRemark: i.hrRemark || '',
    }));

    this.portalService
      .verifyTaxDeclaration(this.activeDecl.id, {
        action,
        reviewRemark: this.reviewRemark.trim(),
        itemDecisions,
      })
      .pipe(finalize(() => (this.savingReview = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Tax declaration updated.');
          this.showReviewModal = false;
          this.loadDeclarations();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to verify declaration.');
        },
      });
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'VERIFIED':
      case 'LOCKED':
        return 'bg-success-subtle text-success';
      case 'SUBMITTED':
        return 'bg-primary-subtle text-primary';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      default:
        return 'bg-warning-subtle text-warning';
    }
  }
}
