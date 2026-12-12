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
  selector: 'app-asset-management',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './asset-management.component.html',
  styleUrls: ['./asset-management.component.scss'],
})
export class AssetManagementComponent implements OnInit {
  loading = true;
  loadingHistory = false;
  saving = false;
  activeTab: 'inventory' | 'history' = 'inventory';

  statusFilter = 'ALL';
  categoryFilter = 'ALL';
  searchTerm = '';

  summary: any = {};
  assets: any[] = [];
  history: any[] = [];
  employees: any[] = [];

  showAssetModal = false;
  showAssignModal = false;
  showReturnModal = false;

  assetDraft: any = {};
  assignDraft: any = { userId: null, assignedDate: '', expectedReturnDate: '', assignmentRemark: '' };
  returnDraft: any = { conditionOnReturn: 'GOOD', nextStatus: 'AVAILABLE', remark: '' };
  selectedAsset: any = null;

  readonly categories = [
    'Laptop',
    'Desktop / Monitor',
    'Mobile / Tablet',
    'Access Card / Key',
    'Peripherals',
    'Vehicle',
    'Other',
  ];
  readonly conditions = ['NEW', 'GOOD', 'FAIR', 'DAMAGED'];
  readonly statuses = ['AVAILABLE', 'UNDER_REPAIR', 'RETIRED'];

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService,
    private commonService: CommonService
  ) {}

  ngOnInit(): void {
    this.loadAssets();
    this.loadEmployees();
  }

  switchTab(tab: 'inventory' | 'history'): void {
    this.activeTab = tab;
    if (tab === 'history') {
      this.loadHistory();
    }
  }

  loadAssets(): void {
    this.loading = true;
    this.portalService
      .getAllAssets({
        status: this.statusFilter,
        category: this.categoryFilter,
        search: this.searchTerm,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.summary = res?.summary || {};
          this.assets = res?.assets || [];
        },
        error: () => {
          this.assets = [];
          this.snackbar.showError('Unable to load company asset inventory.');
        },
      });
  }

  loadHistory(): void {
    this.loadingHistory = true;
    this.portalService
      .getAssetHistory()
      .pipe(finalize(() => (this.loadingHistory = false)))
      .subscribe({
        next: (list) => {
          this.history = Array.isArray(list) ? list : [];
        },
        error: () => {
          this.history = [];
        },
      });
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

  openAddModal(): void {
    this.assetDraft = {
      id: null,
      assetTag: '',
      assetName: '',
      category: 'Laptop',
      brandModel: '',
      serialNumber: '',
      purchaseDate: '',
      warrantyExpiryDate: '',
      purchaseValue: null,
      conditionStatus: 'NEW',
      status: 'AVAILABLE',
      notes: '',
    };
    this.showAssetModal = true;
  }

  openEditModal(asset: any): void {
    this.assetDraft = { ...asset };
    this.showAssetModal = true;
  }

  saveAsset(): void {
    if (!this.assetDraft.assetName?.trim() || !this.assetDraft.category) {
      this.snackbar.showError('Asset name and category are required.');
      return;
    }
    this.saving = true;
    this.portalService
      .saveAsset(this.assetDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Asset saved.');
          this.showAssetModal = false;
          this.loadAssets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to save asset.');
        },
      });
  }

  openAssignModal(asset: any): void {
    this.selectedAsset = asset;
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    this.assignDraft = {
      userId: null,
      assignedDate: iso,
      expectedReturnDate: '',
      assignmentRemark: '',
    };
    this.showAssignModal = true;
  }

  confirmAssign(): void {
    if (!this.selectedAsset || !this.assignDraft.userId) {
      this.snackbar.showError('Please select an employee to assign this asset.');
      return;
    }
    this.saving = true;
    this.portalService
      .assignAsset(this.selectedAsset.id, this.assignDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Asset assigned.');
          this.showAssignModal = false;
          this.loadAssets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to assign asset.');
        },
      });
  }

  openReturnModal(asset: any): void {
    this.selectedAsset = asset;
    this.returnDraft = {
      conditionOnReturn: asset.conditionStatus || 'GOOD',
      nextStatus: 'AVAILABLE',
      remark: '',
    };
    this.showReturnModal = true;
  }

  confirmReturn(): void {
    if (!this.selectedAsset) return;
    this.saving = true;
    this.portalService
      .returnAsset(this.selectedAsset.id, this.returnDraft)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Asset return recorded.');
          this.showReturnModal = false;
          this.loadAssets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Failed to record return.');
        },
      });
  }

  archiveAsset(asset: any): void {
    this.commonService
      .passParameter({
        title: 'Archive Asset?',
        text: `Remove ${asset.assetName} (${asset.assetTag}) from active inventory?`,
        confirmButtonText: 'Archive',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      })
      .then((ok) => {
        if (!ok) return;
        this.portalService.deleteAsset(asset.id).subscribe({
          next: (res) => {
            this.snackbar.showSuccess(res?.message || 'Asset archived.');
            this.loadAssets();
          },
          error: (err) => {
            this.snackbar.showError(err?.error?.message || 'Unable to archive asset.');
          },
        });
      });
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'ASSIGNED':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'UNDER_REPAIR':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-secondary-subtle text-secondary border';
    }
  }
}
