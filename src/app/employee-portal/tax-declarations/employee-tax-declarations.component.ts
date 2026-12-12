import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-tax-declarations',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-tax-declarations.component.html',
  styleUrls: ['./employee-tax-declarations.component.scss'],
})
export class EmployeeTaxDeclarationsComponent implements OnInit {
  loading = true;
  saving = false;
  uploadingItemId: number | null = null;
  openingProofId: number | null = null;

  financialYear = '2026-27';
  readonly financialYears = ['2026-27', '2025-26'];

  declaration: any = {
    id: null,
    financialYear: '2026-27',
    taxRegime: 'NEW',
    panNumber: '',
    totalDeclaredAmount: 0,
    totalApprovedAmount: 0,
    status: 'DRAFT',
  };
  items: any[] = [];

  readonly sectionOptions = [
    '80C (PPF / ELSS / LIC)',
    '80CCD(1B) (NPS)',
    '80D (Medical Insurance)',
    'HRA (House Rent Exemption)',
    '24(b) (Home Loan Interest)',
    '80E (Education Loan)',
    'LTA / 80G / Other',
  ];

  readonly presets = [
    { sectionCode: '80C (PPF / ELSS / LIC)', itemLabel: 'PPF / ELSS / Life Insurance', declaredAmount: 150000 },
    { sectionCode: '80D (Medical Insurance)', itemLabel: 'Health Insurance (Self & Parents)', declaredAmount: 25000 },
    { sectionCode: 'HRA (House Rent Exemption)', itemLabel: 'Annual House Rent (Apr - Mar)', declaredAmount: 180000 },
    { sectionCode: '80CCD(1B) (NPS)', itemLabel: 'National Pension System Tier I', declaredAmount: 50000 },
  ];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadDeclaration();
  }

  loadDeclaration(): void {
    this.loading = true;
    this.portalService
      .getMyTaxDeclaration(this.financialYear)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.declaration = res?.declaration || {
            id: null,
            financialYear: this.financialYear,
            taxRegime: 'NEW',
            panNumber: '',
            totalDeclaredAmount: 0,
            totalApprovedAmount: 0,
            status: 'DRAFT',
          };
          this.items = Array.isArray(res?.items) ? res.items : [];
        },
        error: () => {
          this.snackbar.showError('Unable to load tax declaration.');
        },
      });
  }

  get isLocked(): boolean {
    const s = (this.declaration?.status || '').toUpperCase();
    return s === 'VERIFIED' || s === 'LOCKED';
  }

  get liveDeclaredTotal(): number {
    return this.items.reduce((acc, item) => acc + (Number(item.declaredAmount) || 0), 0);
  }

  selectRegime(regime: 'NEW' | 'OLD'): void {
    if (this.isLocked) return;
    this.declaration.taxRegime = regime;
  }

  addBlankItem(): void {
    if (this.isLocked) return;
    this.items.push({
      id: null,
      sectionCode: this.sectionOptions[0],
      itemLabel: '',
      declaredAmount: 0,
      employeeNote: '',
      itemStatus: 'PENDING',
      hasProof: false,
      proofName: '',
    });
  }

  addPreset(preset: { sectionCode: string; itemLabel: string; declaredAmount: number }): void {
    if (this.isLocked) return;
    this.items.push({
      id: null,
      sectionCode: preset.sectionCode,
      itemLabel: preset.itemLabel,
      declaredAmount: preset.declaredAmount,
      employeeNote: '',
      itemStatus: 'PENDING',
      hasProof: false,
      proofName: '',
    });
  }

  removeItem(index: number): void {
    if (this.isLocked) return;
    this.items.splice(index, 1);
  }

  save(submitNow: boolean): void {
    if (this.isLocked) return;
    const validItems = this.items.filter((i) => (i.itemLabel || '').trim() && Number(i.declaredAmount) >= 0);

    this.saving = true;
    this.portalService
      .saveTaxDeclaration({
        financialYear: this.financialYear,
        taxRegime: this.declaration.taxRegime || 'NEW',
        panNumber: this.declaration.panNumber || '',
        submitNow,
        items: validItems,
      })
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Tax declaration saved.');
          this.declaration = res?.declaration || this.declaration;
          this.items = Array.isArray(res?.items) ? res.items : this.items;
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to save tax declaration.');
        },
      });
  }

  uploadProof(item: any, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files && input.files.length > 0 ? input.files[0] : null;
    if (!file) return;

    if (!item.id) {
      this.snackbar.showWarning('Please click "Save Draft" first so this row gets saved before attaching proof.');
      return;
    }

    this.uploadingItemId = item.id;
    this.portalService
      .uploadTaxItemProof(item.id, file)
      .pipe(finalize(() => (this.uploadingItemId = null)))
      .subscribe({
        next: (res) => {
          item.hasProof = true;
          item.proofName = res?.proofName || file.name;
          this.snackbar.showSuccess('Proof attached.');
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Proof upload failed.');
        },
      });
  }

  viewProof(item: any): void {
    if (!item.id) return;
    this.openingProofId = item.id;
    this.portalService
      .getTaxItemProof(item.id)
      .pipe(finalize(() => (this.openingProofId = null)))
      .subscribe({
        next: (res) => {
          const raw = res?.base64Data;
          if (!raw) {
            this.snackbar.showError('Proof not found.');
            return;
          }
          const clean = raw.includes(',') ? raw.split(',')[1] : raw;
          const bytes = Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
          const url = URL.createObjectURL(new Blob([bytes], { type: res?.mimeType || 'application/pdf' }));
          window.open(url, '_blank');
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        },
        error: () => {
          this.snackbar.showError('Unable to open proof.');
        },
      });
  }

  statusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'VERIFIED':
      case 'LOCKED':
        return 'bg-success-subtle text-success';
      case 'SUBMITTED':
        return 'bg-primary-subtle text-primary';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger';
      default:
        return 'bg-warning-subtle text-warning';
    }
  }
}
