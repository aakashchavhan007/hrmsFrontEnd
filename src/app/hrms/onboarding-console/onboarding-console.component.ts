import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-onboarding-console',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './onboarding-console.component.html',
  styleUrls: ['./onboarding-console.component.scss'],
})
export class OnboardingConsoleComponent implements OnInit {
  loading = true;
  initiating = false;
  loadingDetail = false;
  updatingTaskId: number | null = null;
  addingTask = false;
  savingProbation = false;

  onboardingStatusFilter = 'ALL';
  probationStatusFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  onboardings: any[] = [];
  employees: any[] = [];

  showInitiateModal = false;
  showManageModal = false;

  initiateDraft = {
    userId: null as number | null,
    joiningDate: new Date().toISOString().slice(0, 10),
    probationMonths: 6,
    buddyUserId: null as number | null,
    useDefaultTemplate: true,
  };

  activeOnboarding: any = null;
  activeTasks: any[] = [];

  newTaskDraft = {
    title: '',
    category: 'HR & Documentation',
    ownerType: 'HR',
    dueDate: '',
    description: '',
    mandatory: true,
  };

  probationDraft = {
    probationStatus: 'CONFIRMED',
    extendMonths: 3,
    reviewNote: '',
  };

  readonly taskCategories = [
    'HR & Documentation',
    'IT & System Access',
    'Workplace & Assets',
    'Compliance & Training',
    'Team Induction',
  ];
  readonly ownerTypes = ['EMPLOYEE', 'HR', 'IT', 'MANAGER'];
  readonly onboardingStatuses = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];
  readonly probationStatuses = ['ON_PROBATION', 'DUE_FOR_REVIEW', 'CONFIRMED', 'EXTENDED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadOnboardings();
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.portalService.getReportingManagers().subscribe({
      next: (list) => {
        this.employees = Array.isArray(list) ? list : [];
      },
      error: () => {
        this.employees = [];
      },
    });
  }

  loadOnboardings(): void {
    this.loading = true;
    this.portalService
      .getAdminOnboardings({
        onboardingStatus: this.onboardingStatusFilter,
        probationStatus: this.probationStatusFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.onboardings = Array.isArray(res?.items) ? res.items : [];
        },
        error: () => {
          this.onboardings = [];
          this.snackbar.showError('Unable to load onboarding records.');
        },
      });
  }

  openInitiateModal(): void {
    this.initiateDraft = {
      userId: null,
      joiningDate: new Date().toISOString().slice(0, 10),
      probationMonths: 6,
      buddyUserId: null,
      useDefaultTemplate: true,
    };
    this.showInitiateModal = true;
  }

  submitInitiate(): void {
    if (!this.initiateDraft.userId) {
      this.snackbar.showWarning('Please select an employee.');
      return;
    }
    this.initiating = true;
    this.portalService
      .initiateOnboarding({
        userId: this.initiateDraft.userId,
        joiningDate: this.initiateDraft.joiningDate,
        probationMonths: Number(this.initiateDraft.probationMonths || 6),
        buddyUserId: this.initiateDraft.buddyUserId,
        useDefaultTemplate: this.initiateDraft.useDefaultTemplate,
      })
      .pipe(finalize(() => (this.initiating = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Onboarding checklist initiated.');
          this.showInitiateModal = false;
          this.loadOnboardings();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to initiate onboarding.');
        },
      });
  }

  openManageModal(item: any): void {
    this.activeOnboarding = item;
    this.activeTasks = [];
    this.probationDraft = {
      probationStatus: item.probationStatus === 'CONFIRMED' ? 'CONFIRMED' : 'CONFIRMED',
      extendMonths: 3,
      reviewNote: item.probationReviewNote || '',
    };
    this.newTaskDraft = {
      title: '',
      category: 'HR & Documentation',
      ownerType: 'HR',
      dueDate: '',
      description: '',
      mandatory: true,
    };
    this.showManageModal = true;
    this.loadingDetail = true;

    this.portalService
      .getAdminOnboardingDetail(item.id)
      .pipe(finalize(() => (this.loadingDetail = false)))
      .subscribe({
        next: (res) => {
          this.activeOnboarding = res?.onboarding || item;
          this.activeTasks = Array.isArray(res?.tasks) ? res.tasks : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load onboarding tasks.');
        },
      });
  }

  setTaskStatus(task: any, status: string): void {
    this.updatingTaskId = task.id;
    this.portalService
      .updateOnboardingTaskStatus(task.id, { status })
      .pipe(finalize(() => (this.updatingTaskId = null)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Task updated.');
          this.activeOnboarding = res?.onboarding || this.activeOnboarding;
          this.activeTasks = Array.isArray(res?.tasks) ? res.tasks : this.activeTasks;
          this.loadOnboardings();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update task.');
        },
      });
  }

  addCustomTask(): void {
    const title = (this.newTaskDraft.title || '').trim();
    if (!title || !this.activeOnboarding) {
      this.snackbar.showWarning('Please enter a task title.');
      return;
    }

    this.addingTask = true;
    this.portalService
      .addOnboardingTask(this.activeOnboarding.id, {
        title,
        category: this.newTaskDraft.category,
        ownerType: this.newTaskDraft.ownerType,
        dueDate: this.newTaskDraft.dueDate || undefined,
        description: this.newTaskDraft.description,
        mandatory: this.newTaskDraft.mandatory,
      })
      .pipe(finalize(() => (this.addingTask = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Task added.');
          this.activeOnboarding = res?.onboarding || this.activeOnboarding;
          this.activeTasks = Array.isArray(res?.tasks) ? res.tasks : this.activeTasks;
          this.newTaskDraft.title = '';
          this.newTaskDraft.description = '';
          this.loadOnboardings();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to add task.');
        },
      });
  }

  saveProbationDecision(): void {
    if (!this.activeOnboarding) return;
    this.savingProbation = true;
    this.portalService
      .updateProbationDecision(this.activeOnboarding.id, {
        probationStatus: this.probationDraft.probationStatus,
        extendMonths: Number(this.probationDraft.extendMonths || 3),
        reviewNote: (this.probationDraft.reviewNote || '').trim(),
      })
      .pipe(finalize(() => (this.savingProbation = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Probation status updated.');
          this.activeOnboarding = res?.onboarding || this.activeOnboarding;
          this.loadOnboardings();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update probation.');
        },
      });
  }

  formatLabel(val: string): string {
    return (val || '').replace(/_/g, ' ');
  }

  taskStatusClass(status: string): string {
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

  probationClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'CONFIRMED':
        return 'bg-success-subtle text-success';
      case 'EXTENDED':
        return 'bg-warning-subtle text-warning';
      case 'DUE_FOR_REVIEW':
        return 'bg-danger-subtle text-danger';
      default:
        return 'bg-primary-subtle text-primary';
    }
  }
}
