import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { finalize } from 'rxjs';
import { EmployeePortalService } from '../employee-portal.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';

@Component({
  selector: 'app-employee-payroll',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  templateUrl: './employee-payroll.component.html',
  styleUrls: ['./employee-payroll.component.scss'],
})
export class EmployeePayrollComponent implements OnInit {
  loading = true;
  userId: number | null = null;
  employeeInfo: any = null;
  salaryStructure: any = null;
  statutoryBreakdown: any = null;
  ytdSummary: any = null;
  salaryHistory: any[] = [];

  downloadingMonth: number | null = null;
  loadingSlip = false;
  selectedPayslip: any = null;
  showSlipModal = false;

  readonly currentYearMonth =
    new Date().getFullYear() * 100 + (new Date().getMonth() + 1);

  constructor(
    private employeePortalService: EmployeePortalService,
    private snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    this.employeePortalService
      .getMyPayroll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.userId = res?.userId || null;
          this.employeeInfo = res?.employeeInfo || null;
          this.salaryStructure = res?.salaryStructure || null;
          this.statutoryBreakdown = res?.statutoryBreakdown || null;
          this.ytdSummary = res?.ytdSummary || null;
          this.salaryHistory = res?.salaryHistory || [];
        },
        error: () => {
          this.snackbar.showError('Unable to load payroll details.');
        },
      });
  }

  formatYearMonth(ym: number): string {
    if (!ym) return '-';
    const s = String(ym);
    if (s.length !== 6) return s;
    const year = s.substring(0, 4);
    const monthIdx = Number(s.substring(4, 6)) - 1;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[monthIdx] || s.substring(4, 6)} ${year}`;
  }

  openBreakdown(yearMonth: number): void {
    if (!yearMonth) return;
    this.loadingSlip = true;
    this.selectedPayslip = null;
    this.showSlipModal = true;
    this.employeePortalService
      .getMyPayslipDetail(yearMonth)
      .pipe(finalize(() => (this.loadingSlip = false)))
      .subscribe({
        next: (res) => {
          this.selectedPayslip = res;
        },
        error: () => {
          this.showSlipModal = false;
          this.snackbar.showError('Unable to load payslip breakdown.');
        },
      });
  }

  closeBreakdown(): void {
    this.showSlipModal = false;
    this.selectedPayslip = null;
  }

  downloadPayslip(yearMonth: number, openInNewTab = false): void {
    if (!yearMonth) return;
    this.downloadingMonth = yearMonth;
    this.employeePortalService
      .downloadMyPayslipPdf(yearMonth)
      .pipe(finalize(() => (this.downloadingMonth = null)))
      .subscribe({
        next: (res: any) => {
          const raw = res?.base64Data || res?.uri || res?.base64 || res?.data;
          if (!raw) {
            this.snackbar.showError(res?.message || 'Payslip PDF is not available for this month.');
            return;
          }
          const cleanBase64 = raw.includes(',') ? raw.split(',')[1] : raw;
          const byteChars = atob(cleanBase64);
          const byteNums = new Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) {
            byteNums[i] = byteChars.charCodeAt(i);
          }
          const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
          const blobUrl = URL.createObjectURL(blob);

          if (openInNewTab) {
            window.open(blobUrl, '_blank');
          } else {
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = res?.fileName || `Payslip_${yearMonth}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
          }
          this.snackbar.showSuccess(`Payslip for ${this.formatYearMonth(yearMonth)} ready.`);
        },
        error: (err) => {
          this.snackbar.showError(err?.error?.message || 'Unable to generate payslip PDF.');
        },
      });
  }
}
