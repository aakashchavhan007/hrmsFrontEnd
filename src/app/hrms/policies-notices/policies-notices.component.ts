import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { CommonService } from 'app/_services/common.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-policies-notices',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './policies-notices.component.html',
  styleUrls: ['./policies-notices.component.scss'],
})
export class PoliciesNoticesComponent implements OnInit {
  loading = true;
  saving = false;
  loadingCompliance = false;

  searchTerm = '';
  typeFilter = 'ALL';
  notices: any[] = [];

  showFormModal = false;
  showComplianceModal = false;

  draft: any = {};
  selectedFile: File | null = null;
  complianceData: any = null;

  readonly noticeTypes = ['ANNOUNCEMENT', 'POLICY'];
  readonly categories = [
    'HR Policy',
    'Leave & Attendance',
    'POSH / Ethics',
    'IT Security',
    'General Update',
    'Event / Townhall',
    'Other',
  ];
  readonly priorities = ['NORMAL', 'IMPORTANT', 'URGENT'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadNotices();
  }

  loadNotices(): void {
    this.loading = true;
    this.portalService
      .getAdminNotices()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          this.notices = Array.isArray(list) ? list : [];
        },
        error: () => {
          this.notices = [];
          this.snackbar.showError('Unable to load notices and policies.');
        },
      });
  }

  get filteredNotices(): any[] {
    const q = (this.searchTerm || '').trim().toLowerCase();
    return this.notices
      .filter((n) => this.typeFilter === 'ALL' || n.noticeType === this.typeFilter)
      .filter((n) => !q || [n.title, n.category, n.summary, n.publishedByName].some((v) => String(v || '').toLowerCase().includes(q)));
  }

  get totalPolicies(): number {
    return this.notices.filter((n) => n.noticeType === 'POLICY').length;
  }

  get ackMandatoryCount(): number {
    return this.notices.filter((n) => n.requiresAcknowledgement).length;
  }

  openCreateModal(): void {
    this.draft = {
      id: null,
      title: '',
      noticeType: 'POLICY',
      category: 'HR Policy',
      priority: 'IMPORTANT',
      summary: '',
      requiresAcknowledgement: true,
      pinned: false,
      effectiveDate: '',
      expiryDate: '',
      notifyEmployees: true,
    };
    this.selectedFile = null;
    this.showFormModal = true;
  }

  openEditModal(item: any): void {
    this.draft = { ...item, notifyEmployees: false };
    this.selectedFile = null;
    this.showFormModal = true;
  }

  onFileSelected(event: any): void {
    const file = event?.target?.files?.[0];
    this.selectedFile = file || null;
  }

  saveNotice(): void {
    if (!this.draft.title?.trim() || !this.draft.summary?.trim()) {
      this.snackbar.showError('Title and description summary are required.');
      return;
    }
    this.saving = true;
    this.portalService.saveNotice(this.draft).subscribe({
      next: (res) => {
        const savedId = res?.data?.id || this.draft.id;
        if (this.selectedFile && savedId) {
          this.portalService
            .uploadNoticeAttachment(savedId, this.selectedFile)
            .pipe(finalize(() => (this.saving = false)))
            .subscribe({
              next: () => {
                this.snackbar.showSuccess('Notice and document published!');
                this.showFormModal = false;
                this.loadNotices();
              },
              error: () => {
                this.snackbar.showSuccess('Notice saved (attachment upload failed).');
                this.showFormModal = false;
                this.loadNotices();
              },
            });
        } else {
          this.saving = false;
          this.snackbar.showSuccess(res?.message || 'Notice published.');
          this.showFormModal = false;
          this.loadNotices();
        }
      },
      error: (err) => {
        this.saving = false;
        this.snackbar.showError(err?.error?.message || 'Unable to save notice.');
      },
    });
  }

  viewCompliance(item: any): void {
    this.complianceData = null;
    this.showComplianceModal = true;
    this.loadingCompliance = true;
    this.portalService
      .getNoticeCompliance(item.id)
      .pipe(finalize(() => (this.loadingCompliance = false)))
      .subscribe({
        next: (res) => {
          this.complianceData = res;
        },
        error: () => {
          this.showComplianceModal = false;
          this.snackbar.showError('Unable to load acknowledgement tracking.');
        },
      });
  }

  archiveNotice(item: any): void {
    this.commonService
      .passParameter({
        title: 'Archive Notice?',
        text: `Remove "${item.title}" from active employee feed?`,
        confirmButtonText: 'Archive',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((ok) => {
        if (!ok) return;
        this.portalService.deleteNotice(item.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Notice archived.');
            this.loadNotices();
          },
          error: (err) => {
            this.snackbar.showError(err?.error?.message || 'Failed to archive notice.');
          },
        });
      });
  }
}
