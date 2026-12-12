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
  selector: 'app-learning-compliance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './learning-compliance.component.html',
  styleUrls: ['./learning-compliance.component.scss'],
})
export class LearningComplianceComponent implements OnInit {
  loading = true;
  savingCourse = false;
  assigning = false;
  verifyingCert = false;
  openingProofId: number | null = null;

  activeTab: 'courses' | 'enrollments' | 'certifications' = 'courses';
  categoryFilter = 'ALL';
  typeFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  courses: any[] = [];
  enrollments: any[] = [];
  certifications: any[] = [];
  employees: any[] = [];

  showCourseModal = false;
  courseDraft: any = {};

  showAssignModal = false;
  assignTargetCourse: any = null;
  assignAllOrg = false;
  selectedUserId: number | null = null;

  showVerifyCertModal = false;
  activeCert: any = null;
  certRemark = '';

  readonly categories = [
    'Compliance & Ethics',
    'Information Security',
    'Technical Upskilling',
    'Leadership & Soft Skills',
    'Workplace Safety',
    'Other',
  ];
  readonly courseTypes = ['MANDATORY', 'OPTIONAL'];
  readonly deliveryModes = ['ONLINE', 'WORKSHOP', 'WEBINAR', 'SELF_PACED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadOverview();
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

  loadOverview(): void {
    this.loading = true;
    this.portalService
      .getAdminLearningOverview({
        category: this.categoryFilter,
        courseType: this.typeFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.courses = Array.isArray(res?.courses) ? res.courses : [];
          this.enrollments = Array.isArray(res?.enrollments) ? res.enrollments : [];
          this.certifications = Array.isArray(res?.certifications) ? res.certifications : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load learning & compliance data.');
        },
      });
  }

  openCreateCourse(): void {
    this.courseDraft = {
      id: null,
      title: '',
      category: 'Compliance & Ethics',
      courseType: 'MANDATORY',
      deliveryMode: 'ONLINE',
      durationHours: 1.5,
      dueDate: '',
      instructorOrProvider: 'Internal HR / Compliance',
      description: '',
      resourceUrl: '',
      assignToAll: false,
    };
    this.showCourseModal = true;
  }

  openEditCourse(c: any): void {
    this.courseDraft = { ...c, assignToAll: false };
    this.showCourseModal = true;
  }

  saveCourse(): void {
    if (!(this.courseDraft.title || '').trim()) {
      this.snackbar.showWarning('Course title is required.');
      return;
    }

    this.savingCourse = true;
    this.portalService
      .saveAdminCourse(this.courseDraft)
      .pipe(finalize(() => (this.savingCourse = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Course saved.');
          this.showCourseModal = false;
          this.loadOverview();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to save course.');
        },
      });
  }

  openAssignModal(c: any): void {
    this.assignTargetCourse = c;
    this.assignAllOrg = false;
    this.selectedUserId = null;
    this.showAssignModal = true;
  }

  confirmAssign(): void {
    if (!this.assignTargetCourse) return;
    if (!this.assignAllOrg && !this.selectedUserId) {
      this.snackbar.showWarning('Select an employee or check "Assign to All Organization Staff".');
      return;
    }

    this.assigning = true;
    this.portalService
      .assignAdminCourse(this.assignTargetCourse.id, {
        assignAll: this.assignAllOrg,
        userIds: this.selectedUserId ? [this.selectedUserId] : [],
      })
      .pipe(finalize(() => (this.assigning = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Course assigned.');
          this.showAssignModal = false;
          this.loadOverview();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to assign course.');
        },
      });
  }

  deleteCourse(c: any): void {
    this.commonService
      .passParameter({
        title: 'Remove Course?',
        text: `Remove "${c.title}" from the catalog?`,
        confirmButtonText: 'Yes, Remove',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((confirmed: boolean) => {
        if (!confirmed) return;
        this.portalService.deleteAdminCourse(c.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Course removed.');
            this.loadOverview();
          },
          error: () => {
            this.snackbar.showError('Unable to remove course.');
          },
        });
      });
  }

  openVerifyCertModal(cert: any): void {
    this.activeCert = cert;
    this.certRemark = cert.hrRemark || '';
    this.showVerifyCertModal = true;
  }

  submitCertVerification(action: 'VERIFY' | 'REJECT'): void {
    if (!this.activeCert) return;
    this.verifyingCert = true;
    this.portalService
      .verifyAdminCertification(this.activeCert.id, {
        action,
        hrRemark: this.certRemark.trim(),
      })
      .pipe(finalize(() => (this.verifyingCert = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Certification updated.');
          this.showVerifyCertModal = false;
          this.loadOverview();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update certification.');
        },
      });
  }

  viewCertProof(cert: any): void {
    this.openingProofId = cert.id;
    this.portalService
      .getCertificationProof(cert.id)
      .pipe(finalize(() => (this.openingProofId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Proof file not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (ch) => ch.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.snackbar.showError('Unable to open certificate proof.');
        },
      });
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'COMPLETED':
      case 'VERIFIED':
        return 'bg-success-subtle text-success';
      case 'IN_PROGRESS':
        return 'bg-primary-subtle text-primary';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      default:
        return 'bg-warning-subtle text-warning';
    }
  }
}
