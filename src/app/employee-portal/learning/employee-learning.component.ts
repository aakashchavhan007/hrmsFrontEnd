import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-learning',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-learning.component.html',
  styleUrls: ['./employee-learning.component.scss'],
})
export class EmployeeLearningComponent implements OnInit {
  loading = true;
  updating = false;
  submittingCert = false;
  openingProofId: number | null = null;
  activeTab: 'my' | 'catalog' | 'certs' = 'my';

  summary: any = {};
  enrollments: any[] = [];
  catalog: any[] = [];
  certifications: any[] = [];

  selectedEnrollment: any = null;
  progressDraft = {
    progressPercent: 100,
    scorePercent: null as number | null,
    completionNote: '',
  };

  showCertModal = false;
  certDraft = {
    certificationName: '',
    issuingAuthority: '',
    credentialId: '',
    issuedDate: '',
    expiryDate: '',
  };
  certFile: File | null = null;

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadLearning();
  }

  loadLearning(): void {
    this.loading = true;
    this.portalService
      .getMyLearning()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.enrollments = Array.isArray(res?.enrollments) ? res.enrollments : [];
          this.catalog = Array.isArray(res?.catalog) ? res.catalog : [];
          this.certifications = Array.isArray(res?.certifications) ? res.certifications : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load learning & certifications.');
        },
      });
  }

  enroll(course: any): void {
    this.portalService.enrollInCourse(course.id).subscribe({
      next: (res) => {
        this.snackbar.showSuccess(res?.message || 'Enrolled in course.');
        this.activeTab = 'my';
        this.loadLearning();
      },
      error: (err) => {
        this.snackbar.showError(err?.error?.message || 'Unable to enroll.');
      },
    });
  }

  openProgressModal(e: any): void {
    this.selectedEnrollment = e;
    this.progressDraft = {
      progressPercent: e.progressPercent ?? 100,
      scorePercent: e.scorePercent ?? null,
      completionNote: e.completionNote || '',
    };
  }

  saveProgress(markComplete: boolean): void {
    if (!this.selectedEnrollment) return;
    this.updating = true;
    const pct = markComplete ? 100 : Number(this.progressDraft.progressPercent || 0);
    this.portalService
      .updateCourseProgress(this.selectedEnrollment.id, {
        progressPercent: pct,
        status: markComplete || pct >= 100 ? 'COMPLETED' : 'IN_PROGRESS',
        scorePercent: this.progressDraft.scorePercent != null ? Number(this.progressDraft.scorePercent) : undefined,
        completionNote: this.progressDraft.completionNote,
      })
      .pipe(finalize(() => (this.updating = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Progress saved.');
          this.selectedEnrollment = null;
          this.loadLearning();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update progress.');
        },
      });
  }

  openCertModal(): void {
    this.certDraft = {
      certificationName: '',
      issuingAuthority: '',
      credentialId: '',
      issuedDate: '',
      expiryDate: '',
    };
    this.certFile = null;
    this.showCertModal = true;
  }

  onCertFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.certFile = input?.files && input.files.length > 0 ? input.files[0] : null;
  }

  submitCertification(): void {
    if (!(this.certDraft.certificationName || '').trim() || !(this.certDraft.issuingAuthority || '').trim()) {
      this.snackbar.showWarning('Please provide certification name and issuing authority.');
      return;
    }

    this.submittingCert = true;
    this.portalService.submitCertification(this.certDraft).subscribe({
      next: (res) => {
        const certId = res?.certification?.id;
        if (this.certFile && certId) {
          this.portalService
            .uploadCertificationProof(certId, this.certFile)
            .pipe(finalize(() => (this.submittingCert = false)))
            .subscribe({
              next: () => {
                this.snackbar.showSuccess(res?.message || 'Certification & proof submitted.');
                this.showCertModal = false;
                this.loadLearning();
              },
              error: () => {
                this.snackbar.showWarning('Certification saved, but certificate file upload failed.');
                this.showCertModal = false;
                this.loadLearning();
              },
            });
        } else {
          this.submittingCert = false;
          this.snackbar.showSuccess(res?.message || 'Certification submitted.');
          this.showCertModal = false;
          this.loadLearning();
        }
      },
      error: (err) => {
        this.submittingCert = false;
        this.snackbar.showError(err?.error?.message || 'Unable to submit certification.');
      },
    });
  }

  viewCertProof(c: any): void {
    this.openingProofId = c.id;
    this.portalService
      .getCertificationProof(c.id)
      .pipe(finalize(() => (this.openingProofId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Certificate file not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (ch) => ch.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.snackbar.showError('Unable to open certificate file.');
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
