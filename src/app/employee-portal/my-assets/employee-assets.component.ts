import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { EmployeePortalService } from '../employee-portal.service';

@Component({
  selector: 'app-employee-assets',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-assets.component.html',
  styleUrls: ['./employee-assets.component.scss'],
})
export class EmployeeAssetsComponent implements OnInit {
  loading = true;
  acknowledgingId: number | null = null;

  assignedAssets: any[] = [];
  history: any[] = [];
  summary: any = {};

  constructor(
    private portalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.loadMyAssets();
  }

  loadMyAssets(): void {
    this.loading = true;
    this.portalService
      .getMyAssets()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.assignedAssets = res?.assignedAssets || [];
          this.history = res?.history || [];
          this.summary = res?.summary || {};
        },
        error: () => {
          this.assignedAssets = [];
          this.history = [];
        },
      });
  }

  acknowledge(asset: any): void {
    this.acknowledgingId = asset.id;
    this.portalService
      .acknowledgeAsset(asset.id)
      .pipe(finalize(() => (this.acknowledgingId = null)))
      .subscribe({
        next: (res) => {
          this.snackbar.showSuccess(res?.message || 'Asset receipt acknowledged.');
          this.loadMyAssets();
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to acknowledge asset.');
        },
      });
  }

  getCategoryIcon(cat: string): string {
    const c = String(cat || '').toLowerCase();
    if (c.includes('laptop')) return 'laptop_mac';
    if (c.includes('monitor') || c.includes('desktop')) return 'desktop_windows';
    if (c.includes('mobile') || c.includes('phone') || c.includes('tablet')) return 'smartphone';
    if (c.includes('card') || c.includes('key')) return 'badge';
    if (c.includes('vehicle')) return 'directions_car';
    return 'devices_other';
  }

  getConditionBadge(cond: string): string {
    switch (String(cond || '').toUpperCase()) {
      case 'NEW':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'GOOD':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'FAIR':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      default:
        return 'bg-danger-subtle text-danger border border-danger-subtle';
    }
  }
}
