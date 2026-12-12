import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';

@Component({
  selector: 'app-performance-appraisals',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './performance-appraisals.component.html',
  styleUrls: ['./performance-appraisals.component.scss'],
})
export class PerformanceAppraisalsComponent implements OnInit {
  loading = true;
  saving = false;
  activeTab: 'reviews' | 'goals' = 'reviews';

  cycleFilter = 'FY 2026-27';
  statusFilter = 'ALL';
  searchTerm = '';

  readonly cycles = ['FY 2026-27', 'H2 2026', 'Q4 2026', 'ALL'];
  readonly categories = [
    'Delivery / Execution',
    'Quality & Tech',
    'Leadership & Collaboration',
    'Learning & Growth',
    'Customer Success',
  ];
  readonly recommendedActions = ['MERIT_INCREMENT', 'PROMOTION', 'BONUS', 'NO_CHANGE', 'PIP'];
  readonly ratingBands = [
    '5 - Outstanding',
    '4 - Exceeds Expectations',
    '3 - Meets Expectations',
    '2 - Needs Improvement',
    '1 - Unsatisfactory',
  ];

  summary: any = {};
  reviews: any[] = [];
  goals: any[] = [];
  employees: any[] = [];

  showInitiateModal = false;
  showAssignGoalModal = false;
  showEvaluateModal = false;

  selectedReview: any = null;
  selectedEmployeeGoals: any[] = [];

  initiateDraft: any = { userId: null, cycleName: 'FY 2026-27', reviewPeriod: 'Annual Review (FY 2026-27)' };
  goalDraft: any = { userId: null, cycleName: 'FY 2026-27', goalTitle: '', category: 'Delivery / Execution', weightage: 25, targetDate: '', description: '' };

  managerDraft: any = {
    managerOverallRating: 4,
    managerStrengths: '',
    managerFeedback: '',
    recommendedAction: 'MERIT_INCREMENT',
    recommendedIncrementPercent: 10,
  };

  hrDraft: any = {
    finalRating: 4,
    ratingBand: '4 - Exceeds Expectations',
    approvedIncrementPercent: 10,
    bonusAmount: null,
    hrRemark: '',
  };

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadData();
    this.portalService.getReportingManagers().subscribe({
      next: (list) => {
        this.employees = Array.isArray(list) ? list : [];
      },
      error: () => {
        this.employees = [];
      },
    });
  }

  loadData(): void {
    this.loading = true;
    this.portalService
      .getAppraisalList({ cycleName: this.cycleFilter, status: this.statusFilter })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.reviews = res?.reviews || [];
          this.goals = res?.goals || [];
        },
        error: () => {
          this.reviews = [];
          this.goals = [];
          this.snackbar.showError('Unable to load appraisal list.');
        },
      });
  }

  get filteredReviews(): any[] {
    const q = (this.searchTerm || '').trim().toLowerCase();
    if (!q) return this.reviews;
    return this.reviews.filter((r) =>
      [r.employeeName, r.employeeCode, r.departmentName, r.designationName, r.cycleName, r.status]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }

  get filteredGoals(): any[] {
    const q = (this.searchTerm || '').trim().toLowerCase();
    if (!q) return this.goals;
    return this.goals.filter((g) =>
      [g.employeeName, g.employeeCode, g.goalTitle, g.category, g.cycleName]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }

  openInitiateModal(): void {
    this.initiateDraft = {
      userId: null,
      cycleName: this.cycleFilter === 'ALL' ? 'FY 2026-27' : this.cycleFilter,
      reviewPeriod: `Annual Review (${this.cycleFilter === 'ALL' ? 'FY 2026-27' : this.cycleFilter})`,
    };
    this.showInitiateModal = true;
  }

  confirmInitiate(): void {
    if (!this.initiateDraft.userId) {
      this.snackbar.showError('Select an employee.');
      return;
    }
    this.saving = true;
    this.portalService
      .initiateAppraisalCycle(this.initiateDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Appraisal cycle opened.');
          this.showInitiateModal = false;
          this.loadData();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to initiate cycle.');
        },
      });
  }

  openAssignGoalModal(): void {
    this.goalDraft = {
      userId: null,
      cycleName: this.cycleFilter === 'ALL' ? 'FY 2026-27' : this.cycleFilter,
      goalTitle: '',
      category: 'Delivery / Execution',
      weightage: 25,
      targetDate: '',
      progressPercent: 0,
      status: 'IN_PROGRESS',
      description: '',
    };
    this.showAssignGoalModal = true;
  }

  confirmAssignGoal(): void {
    if (!this.goalDraft.userId || !this.goalDraft.goalTitle?.trim()) {
      this.snackbar.showError('Employee and goal title are required.');
      return;
    }
    this.saving = true;
    this.portalService
      .savePerformanceGoal(this.goalDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Goal assigned.');
          this.showAssignGoalModal = false;
          this.loadData();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to assign goal.');
        },
      });
  }

  openEvaluateModal(rev: any): void {
    this.selectedReview = rev;
    this.selectedEmployeeGoals = this.goals.filter(
      (g) => g.userId === rev.userId && g.cycleName === rev.cycleName
    );
    this.managerDraft = {
      managerOverallRating: rev.managerOverallRating ?? rev.selfOverallRating ?? 4,
      managerStrengths: rev.managerStrengths || '',
      managerFeedback: rev.managerFeedback || '',
      recommendedAction: rev.recommendedAction || 'MERIT_INCREMENT',
      recommendedIncrementPercent: rev.recommendedIncrementPercent ?? 10,
    };
    this.hrDraft = {
      finalRating: rev.finalRating ?? rev.managerOverallRating ?? rev.selfOverallRating ?? 4,
      ratingBand: rev.ratingBand || '4 - Exceeds Expectations',
      approvedIncrementPercent: rev.approvedIncrementPercent ?? rev.recommendedIncrementPercent ?? 10,
      bonusAmount: rev.bonusAmount ?? null,
      hrRemark: rev.hrRemark || '',
    };
    this.showEvaluateModal = true;
  }

  saveManagerEvaluation(): void {
    if (!this.selectedReview) return;
    if (!this.managerDraft.managerFeedback?.trim()) {
      this.snackbar.showError('Please enter manager evaluation feedback.');
      return;
    }
    this.saving = true;
    this.portalService
      .submitManagerReview(this.selectedReview.id, this.managerDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Manager review saved.');
          if (res?.data) this.selectedReview = res.data;
          this.loadData();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to save manager review.');
        },
      });
  }

  saveHrCalibration(): void {
    if (!this.selectedReview) return;
    this.saving = true;
    this.portalService
      .finalizeAppraisal(this.selectedReview.id, this.hrDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Appraisal finalized!');
          if (res?.data) this.selectedReview = res.data;
          this.loadData();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to finalize appraisal.');
        },
      });
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'HR_FINALIZED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'MANAGER_REVIEWED':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'SELF_SUBMITTED':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-secondary-subtle text-secondary border';
    }
  }
}
