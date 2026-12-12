import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-onboarding',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-onboarding.component.html',
  styleUrls: ['./employee-onboarding.component.scss'],
})
export class EmployeeOnboardingComponent implements OnInit {
  loading = true;
  completing = false;

  initialized = false;
  onboarding: any = null;
  summary: any = {};
  tasks: any[] = [];

  ownerFilter = 'ALL';
  statusFilter = 'ALL';

  selectedTask: any = null;
  completionNote = '';

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadOnboarding();
  }

  loadOnboarding(): void {
    this.loading = true;
    this.portalService
      .getMyOnboarding()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.initialized = Boolean(res?.initialized);
          this.onboarding = res?.onboarding || null;
          this.summary = res?.summary || {};
          this.tasks = Array.isArray(res?.tasks) ? res.tasks : [];
        },
        error: () => {
          this.initialized = false;
          this.tasks = [];
          this.snackbar.showError('Unable to load your onboarding checklist.');
        },
      });
  }

  get filteredTasks(): any[] {
    return this.tasks
      .filter((t) => this.ownerFilter === 'ALL' || t.ownerType === this.ownerFilter)
      .filter((t) => this.statusFilter === 'ALL' || t.status === this.statusFilter);
  }

  openCompleteModal(task: any): void {
    this.selectedTask = task;
    this.completionNote = task.completionNote || '';
  }

  confirmCompleteTask(): void {
    if (!this.selectedTask) return;
    this.completing = true;
    this.portalService
      .completeMyOnboardingTask(this.selectedTask.id, this.completionNote)
      .pipe(finalize(() => (this.completing = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Task completed.');
          this.onboarding = res?.onboarding || this.onboarding;
          this.summary = res?.summary || this.summary;
          this.tasks = Array.isArray(res?.tasks) ? res.tasks : this.tasks;
          this.selectedTask = null;
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update task.');
        },
      });
  }

  formatLabel(val: string): string {
    return (val || '').replace(/_/g, ' ');
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'VERIFIED':
        return 'bg-success-subtle text-success';
      case 'COMPLETED':
        return 'bg-info-subtle text-info';
      case 'IN_PROGRESS':
        return 'bg-primary-subtle text-primary';
      default:
        return 'bg-warning-subtle text-warning';
    }
  }

  probationBadgeClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CONFIRMED':
        return 'bg-success text-white';
      case 'EXTENDED':
        return 'bg-warning text-dark';
      default:
        return 'bg-light text-primary';
    }
  }
}
