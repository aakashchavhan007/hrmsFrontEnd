import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { EmployeePortalService } from '../employee-portal.service';
import { CommonService } from 'app/_services/common.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { finalize } from 'rxjs';

type MainTab = 'personal' | 'work' | 'documents';
type PersonalSection = 'about' | 'address' | 'contact' | 'biodata' | 'dates' | 'dependents';
type DocumentCategory = 'Identity' | 'Other';

@Component({
  selector: 'app-employee-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-profile.component.html',
  styleUrls: ['./employee-profile.component.scss'],
})
export class EmployeeProfileComponent implements OnInit {
  loading = true;
  saving = false;
  isEditing = false;
  isEditingBank = false;
  savingBank = false;

  profile: any = {};
  editDraft: any = {};
  bankDraft: any = {};
  colleagues: Array<{ id: number; name: string; employeeCode: string }> = [];
  colleagueCount = 0;
  shift: any = null;
  tenure: string | null = null;
  profilePhotoUrl: string | null = null;
  uploadingPhoto = false;

  activeMainTab: MainTab = 'personal';
  activePersonalSection: PersonalSection = 'about';
  activeDocCategory: DocumentCategory = 'Identity';

  // Documents state (Image 2 empty Add view -> Form -> Image 3 list + Add More)
  documents: any[] = [];
  loadingDocs = false;
  uploadingDoc = false;
  showDocForm = false;
  editingDocId: number | null = null;
  selectedDocType = '';
  documentNumber = '';
  documentNotes = '';
  selectedFile: File | null = null;

  readonly identityDocumentTypes = [
    'Driving License',
    'ESIC',
    'Passport',
    'Voter ID Card',
    'PAN Card',
    'Aadhaar Card',
    'Provident Fund',
  ];

  readonly otherDocumentTypes = [
    'Offer / Appointment Letter',
    'Education Certificate',
    'Experience Letter',
    'Relieving Letter',
    'Bank Passbook / Cancelled Cheque',
    'Medical Fitness Certificate',
    'Other',
  ];

  readonly personalMenu: Array<{ key: PersonalSection; label: string; icon: string }> = [
    { key: 'about', label: 'About', icon: 'person_outline' },
    { key: 'address', label: 'Address', icon: 'location_on' },
    { key: 'contact', label: 'Contact', icon: 'call' },
    { key: 'biodata', label: 'Biodata', icon: 'assignment_ind' },
    { key: 'dates', label: 'Important Dates', icon: 'event' },
    { key: 'dependents', label: 'Dependents', icon: 'group' },
  ];

  private readonly avatarColors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'];

  constructor(
    private employeePortalService: EmployeePortalService,
    private commonService: CommonService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadDocuments();
  }

  loadProfile(): void {
    this.loading = true;
    this.employeePortalService
      .getMyProfile()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.profile = res?.profile || {};
          this.colleagues = res?.colleagues || [];
          this.colleagueCount = res?.colleagueCount || this.colleagues.length;
          this.shift = res?.shift || null;
          this.tenure = res?.tenure || null;
          this.editDraft = { ...this.profile };
          this.bankDraft = { ...this.profile };
          if (res?.profilePhotoPath) {
            this.loadPhotoPreview(res.profilePhotoPath);
          }
        },
        error: () => {
          const fallback = JSON.parse(localStorage.getItem('currentUser') || '{}');
          this.profile = {
            fullName: fallback.fullName || fallback.username,
            email: fallback.email,
            mobileNo: fallback.mobileNo,
            employeeCode: fallback.employeeCode || '-',
            organizationName: fallback.organizationName,
            branchName: fallback.branchName,
            employeeStatus: 'Current employee',
          };
          this.editDraft = { ...this.profile };
          this.bankDraft = { ...this.profile };
        },
      });
  }

  private loadPhotoPreview(filePath: string): void {
    this.commonService.getDocPreview(filePath).subscribe({
      next: (resp: any) => {
        if (resp?.uri) {
          const byteChars = atob(resp.uri);
          const byteNums = new Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) {
            byteNums[i] = byteChars.charCodeAt(i);
          }
          const blob = new Blob([new Uint8Array(byteNums)], { type: resp.mimeType || 'image/png' });
          this.profilePhotoUrl = URL.createObjectURL(blob);
        }
      },
      error: () => {},
    });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      this.snackbar.showError('Profile photo must be under 10MB.');
      return;
    }
    this.uploadingPhoto = true;
    this.employeePortalService
      .uploadProfilePhoto(file)
      .pipe(finalize(() => (this.uploadingPhoto = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess('Profile photo updated.');
          if (res?.profilePhotoPath) {
            this.loadPhotoPreview(res.profilePhotoPath);
          }
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to upload photo.');
        },
      });
  }

  toggleEditBank(): void {
    this.isEditingBank = !this.isEditingBank;
    if (this.isEditingBank) {
      this.bankDraft = {
        bankName: this.profile?.bankName || '',
        bankBranch: this.profile?.bankBranch || '',
        accountNo: this.profile?.accountNo || '',
        ifscCode: this.profile?.ifscCode || '',
        accountType: this.profile?.accountType || 'Savings',
      };
    }
  }

  saveBankDetails(): void {
    this.savingBank = true;
    this.employeePortalService
      .updateMyProfile(this.bankDraft)
      .pipe(finalize(() => (this.savingBank = false)))
      .subscribe({
        next: (res) => {
          this.profile = res?.profile || { ...this.profile, ...this.bankDraft };
          this.isEditingBank = false;
          this.snackbar.showSuccess('Bank details updated successfully.');
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to update bank details.');
        },
      });
  }

  loadDocuments(): void {
    this.loadingDocs = true;
    this.employeePortalService
      .getMyDocuments()
      .pipe(finalize(() => (this.loadingDocs = false)))
      .subscribe({
        next: (docs) => {
          this.documents = Array.isArray(docs) ? docs : [];
        },
        error: () => {
          this.documents = [];
        },
      });
  }

  get filteredDocuments(): any[] {
    return this.documents.filter((d) => d.category === this.activeDocCategory);
  }

  get currentDocTypeOptions(): string[] {
    return this.activeDocCategory === 'Identity'
      ? this.identityDocumentTypes
      : this.otherDocumentTypes;
  }

  setDocCategory(cat: DocumentCategory): void {
    this.activeDocCategory = cat;
    this.cancelDocForm();
  }

  openDocForm(): void {
    this.editingDocId = null;
    this.selectedDocType = '';
    this.documentNumber = '';
    this.documentNotes = '';
    this.selectedFile = null;
    this.showDocForm = true;
  }

  editDocument(doc: any): void {
    this.editingDocId = doc.id;
    this.selectedDocType = doc.documentType || '';
    this.documentNumber = doc.documentNumber || '';
    this.documentNotes = doc.notes || '';
    this.selectedFile = null;
    this.showDocForm = true;
  }

  cancelDocForm(): void {
    this.showDocForm = false;
    this.editingDocId = null;
    this.selectedDocType = '';
    this.documentNumber = '';
    this.documentNotes = '';
    this.selectedFile = null;
  }

  onDocFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const allowed = ['.gif', '.jpeg', '.jpg', '.png', '.pdf'];
    const lower = file.name.toLowerCase();
    if (!allowed.some((ext) => lower.endsWith(ext))) {
      this.snackbar.showError('Supported files: .gif, .jpeg, .jpg, .png and .pdf');
      input.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.snackbar.showError('Max file size is 10MB.');
      input.value = '';
      return;
    }
    this.selectedFile = file;
  }

  saveDocument(): void {
    if (!this.selectedDocType) {
      this.snackbar.showError('Please select a document type.');
      return;
    }
    if (!this.editingDocId && !this.selectedFile) {
      this.snackbar.showError('Please attach a document file.');
      return;
    }

    this.uploadingDoc = true;
    const req$ = this.editingDocId
      ? this.employeePortalService.updateMyDocument(this.editingDocId, {
          file: this.selectedFile,
          category: this.activeDocCategory,
          documentType: this.selectedDocType,
          documentNumber: this.documentNumber,
          notes: this.documentNotes,
        })
      : this.employeePortalService.uploadMyDocument({
          file: this.selectedFile!,
          category: this.activeDocCategory,
          documentType: this.selectedDocType,
          documentNumber: this.documentNumber,
          notes: this.documentNotes,
        });

    req$.pipe(finalize(() => (this.uploadingDoc = false))).subscribe({
      next: () => {
        this.snackbar.showSuccess(
          this.editingDocId ? 'Document updated successfully.' : 'Document saved successfully.'
        );
        this.cancelDocForm();
        this.loadDocuments();
      },
      error: (err) => {
        this.snackbar.showError(err?.error?.message || 'Failed to save document.');
      },
    });
  }

  previewDocument(filePath: string): void {
    if (!filePath) return;
    this.commonService.previewDocument(filePath);
  }

  deleteDocument(id: number): void {
    this.employeePortalService.deleteMyDocument(id).subscribe({
      next: () => {
        this.snackbar.showSuccess('Document deleted.');
        this.loadDocuments();
      },
      error: (err) => {
        this.snackbar.showError(err?.error?.message || 'Unable to delete document.');
      },
    });
  }

  get initials(): string {
    const name = String(this.profile?.fullName || '').trim();
    if (!name) return 'EM';
    const parts = name.split(/\s+/);
    return ((parts[0]?.charAt(0) || '') + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
  }

  getInitialsFor(name: string): string {
    const parts = String(name || '').trim().split(/\s+/);
    if (!parts[0]) return 'E';
    return ((parts[0]?.charAt(0) || '') + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
  }

  getAvatarColor(idx: number): string {
    return this.avatarColors[idx % this.avatarColors.length];
  }

  get visibleColleagues() {
    return this.colleagues.slice(0, 3);
  }

  get remainingColleagueCount(): number {
    return Math.max(0, this.colleagues.length - 3);
  }

  setMainTab(tab: MainTab): void {
    this.activeMainTab = tab;
    this.isEditing = false;
    this.cancelDocForm();
  }

  setPersonalSection(sec: PersonalSection): void {
    this.activePersonalSection = sec;
    this.isEditing = false;
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (this.isEditing) {
      this.editDraft = { ...this.profile };
    }
  }

  saveProfileChanges(): void {
    this.saving = true;
    this.commonService.startLoader();
    this.employeePortalService
      .updateMyProfile(this.editDraft)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.commonService.stopLoader();
        })
      )
      .subscribe({
        next: (res) => {
          this.profile = res?.profile || this.editDraft;
          this.isEditing = false;
          this.snackbar.showSuccess('Profile details updated successfully.');
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to update profile.');
        },
      });
  }
}
