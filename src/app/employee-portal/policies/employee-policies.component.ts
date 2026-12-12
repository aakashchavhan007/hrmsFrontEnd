import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-policies',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-policies.component.html',
  styleUrls: ['./employee-policies.component.scss'],
})
export class EmployeePoliciesComponent implements OnInit {
  loading = true;
  acknowledgingId: number | null = null;
  openingFileId: number | null = null;

  noticeTypeFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  items: any[] = [];
  selectedNotice: any = null;

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadFeed();
  }

  loadFeed(): void {
    this.loading = true;
    this.portalService
      .getMyNoticesFeed({
        noticeType: this.noticeTypeFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.items = res?.items || [];
        },
        error: () => {
          this.items = [];
        },
      });
  }

  acknowledge(item: any): void {
    this.acknowledgingId = item.id;
    this.portalService
      .acknowledgePolicy(item.id)
      .pipe(finalize(() => (this.acknowledgingId = null)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Policy acknowledged.');
          if (this.selectedNotice?.id === item.id) {
            this.selectedNotice = { ...this.selectedNotice, acknowledgedByMe: true };
          }
          this.loadFeed();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to acknowledge policy.');
        },
      });
  }

  openAttachment(item: any): void {
    this.openingFileId = item.id;
    this.portalService
      .getNoticeAttachment(item.id)
      .pipe(finalize(() => (this.openingFileId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Attachment file not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to open document.');
        },
      });
  }

  getPriorityClass(prio: string): string {
    if (prio === 'URGENT') return 'bg-danger-subtle text-danger border border-danger-subtle';
    if (prio === 'IMPORTANT') return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
    return 'bg-light text-secondary border';
  }
}
