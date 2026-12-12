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
  selector: 'app-employee-performance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-performance.component.html',
  styleUrls: ['./employee-performance.component.scss'],
})
export class EmployeePerformanceComponent implements OnInit {
  loading = true;
  savingGoal = false;
  submittingReview = false;
  activeTab: 'goals' | 'appraisal' = 'goals';

  selectedCycle = 'FY 2026-27';
  readonly cycles = ['FY 2026-27', 'H2 2026', 'Q4 2026'];
  readonly categories = [
    'Delivery / Execution',
    'Quality & Tech',
    'Leadership & Collaboration',
    'Learning & Growth',
    'Customer Success',
  ];
  readonly goalStatuses = ['IN_PROGRESS', 'COMPLETED', 'ON_HOLD'];

  summary: any = {};
  goals: any[] = [];
  currentReview: any = null;
  reviewHistory: any[] = [];

  showGoalModal = false;
  goalDraft: any = {};

  selfReviewDraft: any = {
    reviewPeriod: 'Annual Review (FY 2026-27)',
    selfOverallRating: 4,
    keyAchievements: '',
    areasOfImprovement: '',
  };

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadPerformance();
  }

  loadPerformance(): void {
    this.loading = true;
    this.portalService
      .getMyPerformance(this.selectedCycle)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.goals = res?.goals || [];
          this.currentReview = res?.currentReview || null;
          this.reviewHistory = res?.reviewHistory || [];

          if (this.currentReview) {
            this.selfReviewDraft = {
              reviewPeriod: this.currentReview.reviewPeriod || `Annual Review (${this.selectedCycle})`,
              selfOverallRating: this.currentReview.selfOverallRating || 4,
              keyAchievements: this.currentReview.keyAchievements || '',
              areasOfImprovement: this.currentReview.areasOfImprovement || '',
            };
          } else {
            this.selfReviewDraft = {
              reviewPeriod: `Annual Review (${this.selectedCycle})`,
              selfOverallRating: 4,
              keyAchievements: '',
              areasOfImprovement: '',
            };
          }
        },
        error: () => {
          this.goals = [];
          this.currentReview = null;
        },
      });
  }

  openAddGoal(): void {
    this.goalDraft = {
      id: null,
      cycleName: this.selectedCycle,
      goalTitle: '',
      category: 'Delivery / Execution',
      description: '',
      weightage: 25,
      targetDate: '',
      progressPercent: 0,
      status: 'IN_PROGRESS',
      selfRating: null,
      selfComment: '',
    };
    this.showGoalModal = true;
  }

  openEditGoal(goal: any): void {
    this.goalDraft = { ...goal };
    this.showGoalModal = true;
  }

  saveGoal(): void {
    if (!this.goalDraft.goalTitle?.trim()) {
      this.snackbar.showError('Goal title is required.');
      return;
    }
    this.savingGoal = true;
    this.portalService
      .savePerformanceGoal(this.goalDraft)
      .pipe(finalize(() => (this.savingGoal = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Goal saved.');
          this.showGoalModal = false;
          this.loadPerformance();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to save goal.');
        },
      });
  }

  quickUpdateProgress(goal: any, progressPercent: number): void {
    const payload = {
      ...goal,
      progressPercent,
      status: progressPercent >= 100 ? 'COMPLETED' : 'IN_PROGRESS',
    };
    this.portalService.savePerformanceGoal(payload).subscribe({
      next: () => {
        this.loadPerformance();
      },
      error: () => {
        this.snackbar.showError('Failed to update progress.');
      },
    });
  }

  deleteGoal(goal: any): void {
    this.commonService
      .passParameter({
        title: 'Remove Goal?',
        text: `Delete goal "${goal.goalTitle}" from ${goal.cycleName}?`,
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((ok) => {
        if (!ok) return;
        this.portalService.deletePerformanceGoal(goal.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Goal deleted.');
            this.loadPerformance();
          },
          error: (err) => {
            this.snackbar.showError(err?.error?.message || 'Unable to delete goal.');
          },
        });
      });
  }

  submitSelfReview(): void {
    if (!this.selfReviewDraft.keyAchievements?.trim()) {
      this.snackbar.showError('Please summarize your key achievements before submitting.');
      return;
    }
    this.submittingReview = true;
    this.portalService
      .submitSelfAppraisal({
        cycleName: this.selectedCycle,
        ...this.selfReviewDraft,
      })
      .pipe(finalize(() => (this.submittingReview = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Self-appraisal submitted!');
          this.loadPerformance();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to submit self-appraisal.');
        },
      });
  }

  getReviewStatusBadge(status: string): string {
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
