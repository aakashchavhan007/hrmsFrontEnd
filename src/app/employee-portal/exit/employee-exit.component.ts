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
  selector: 'app-employee-exit',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-exit.component.html',
  styleUrls: ['./employee-exit.component.scss'],
})
export class EmployeeExitComponent implements OnInit {
  loading = true;
  submitting = false;
  savingFeedback = false;
  downloadingId: number | null = null;

  exitRequests: any[] = [];
  feedbackDraft = '';

  resignationDate = this.toIsoDate(new Date());
  noticePeriodDays = 30;
  requestedLastWorkingDate = this.addDaysIso(this.resignationDate, 30);
  reasonCategory = 'Better Opportunity';
  reasonDetails = '';

  readonly noticeOptions = [15, 30, 60, 90];
  readonly reasonCategories = [
    'Better Opportunity',
    'Higher Studies',
    'Relocation',
    'Personal / Family',
    'Health',
    'Career Change',
    'Other',
  ];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.loading = true;
    this.portalService
      .getMyExitRequests()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          this.exitRequests = Array.isArray(list) ? list : [];
          if (this.activeRequest?.exitInterviewFeedback) {
            this.feedbackDraft = this.activeRequest.exitInterviewFeedback;
          }
        },
        error: () => {
          this.exitRequests = [];
        },
      });
  }

  get activeRequest(): any | null {
    return (
      this.exitRequests.find((r) =>
        ['SUBMITTED', 'MANAGER_APPROVED', 'HR_APPROVED', 'CLEARANCE_IN_PROGRESS', 'COMPLETED'].includes(r.status)
      ) || null
    );
  }

  get canSubmitNew(): boolean {
    return !this.activeRequest || this.activeRequest.status === 'COMPLETED';
  }

  recalcExpectedLwd(): void {
    if (this.resignationDate) {
      this.requestedLastWorkingDate = this.addDaysIso(this.resignationDate, Number(this.noticePeriodDays || 0));
    }
  }

  submitResignation(): void {
    if (!this.reasonCategory || !this.reasonDetails.trim()) {
      this.snackbar.showError('Please select a reason category and enter resignation details.');
      return;
    }
    this.commonService
      .passParameter({
        title: 'Submit Resignation?',
        text: `Last working day requested: ${this.requestedLastWorkingDate} (${this.noticePeriodDays} days notice).`,
        confirmButtonText: 'Yes, Submit',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((ok) => {
        if (!ok) return;
        this.submitting = true;
        this.portalService
          .submitExitRequest({
            resignationDate: this.resignationDate,
            noticePeriodDays: this.noticePeriodDays,
            requestedLastWorkingDate: this.requestedLastWorkingDate,
            reasonCategory: this.reasonCategory,
            reasonDetails: this.reasonDetails.trim(),
          })
          .pipe(finalize(() => (this.submitting = false)))
          .subscribe({
            next: (res) => {
              this.snackbar.showSuccess(res?.message || 'Resignation submitted successfully.');
              this.reasonDetails = '';
              this.loadRequests();
            },
            error: (err) => {
              this.snackbar.showError(err?.error?.message || 'Failed to submit resignation.');
            },
          });
      });
  }

  withdrawRequest(req: any): void {
    this.commonService
      .passParameter({
        title: 'Withdraw Resignation?',
        text: 'This will cancel your separation request and restore your active status.',
        confirmButtonText: 'Withdraw',
        cancelButtonText: 'Keep Open',
        icon: 'question',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((ok) => {
        if (!ok) return;
        this.portalService.withdrawExitRequest(req.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Resignation withdrawn.');
            this.loadRequests();
          },
          error: (err) => {
            this.snackbar.showError(err?.error?.message || 'Unable to withdraw request.');
          },
        });
      });
  }

  saveFeedback(req: any): void {
    if (!this.feedbackDraft.trim()) {
      this.snackbar.showError('Please enter your exit interview feedback.');
      return;
    }
    this.savingFeedback = true;
    this.portalService
      .submitExitFeedback(req.id, this.feedbackDraft.trim())
      .pipe(finalize(() => (this.savingFeedback = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Feedback saved.');
          this.loadRequests();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to save feedback.');
        },
      });
  }

  downloadLetter(req: any): void {
    this.downloadingId = req.id;
    this.portalService
      .downloadExitLetterPdf(req.id)
      .pipe(finalize(() => (this.downloadingId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Separation letter is not available yet.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = res?.fileName || `Separation_Letter_${req.id}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to download letter.');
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

  getClearanceBadgeClass(val: string): string {
    if (val === 'CLEARED') return 'bg-success-subtle text-success';
    if (val === 'NA') return 'bg-secondary-subtle text-secondary';
    return 'bg-warning-subtle text-warning-emphasis';
  }

  canDownloadLetter(status: string): boolean {
    return ['HR_APPROVED', 'CLEARANCE_IN_PROGRESS', 'COMPLETED'].includes(status);
  }

  private toIsoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private addDaysIso(baseIso: string, days: number): string {
    const dt = new Date(baseIso + 'T00:00:00');
    dt.setDate(dt.getDate() + days);
    return this.toIsoDate(dt);
  }
}
