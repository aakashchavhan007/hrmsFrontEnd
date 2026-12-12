import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { HolidayDialogComponent } from './holiday-dialog/holiday-dialog.component';
import moment from 'moment';

export interface HolidayItem {
  id: number;
  holidayName: string;
  holidayNameMr?: string;
  holiday: string; // YYYY-MM-DD
  activeFlag: string;
  formattedDate?: string; // DD-MM-YYYY
}

@Component({
  selector: 'app-holiday-master',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './holiday-master.component.html',
  styleUrls: ['./holiday-master.component.scss']
})
export class HolidayMasterComponent implements OnInit {
  allHolidays: HolidayItem[] = [];
  filteredHolidays: HolidayItem[] = [];
  paginatedHolidays: HolidayItem[] = [];

  searchTerm: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  totalRows: number = 0;
  pageSize: number = 10;
  currentPage: number = 0;
  pageSizeOptions: number[] = [10, 25, 50, 100];
  isLoading: boolean = false;

  constructor(
    private masterService: MasterServiceService,
    private commonService: CommonService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadHolidays();
  }

  loadHolidays(): void {
    this.isLoading = true;
    this.commonService.startLoader();

    this.masterService.getAllHoliday().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();

        const data: any[] = Array.isArray(res) ? res : (res?.content || []);
        this.allHolidays = data.map((item: any) => ({
          ...item,
          formattedDate: item.holiday ? moment(item.holiday, 'YYYY-MM-DD').format('DD-MM-YYYY') : ''
        }));

        this.applyFilterAndSort();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.commonService.stopLoader();
        console.error('Error fetching holidays:', err);
        this.masterService.showError('Failed to load holidays');
      }
    });
  }

  applyFilterAndSort(): void {
    let list = [...this.allHolidays];

    // Filter by search term
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      list = list.filter((item: HolidayItem) =>
        (item.holidayName && item.holidayName.toLowerCase().includes(term)) ||
        (item.formattedDate && item.formattedDate.includes(term)) ||
        (item.holiday && item.holiday.includes(term))
      );
    }

    // Sort by Date
    list.sort((a: HolidayItem, b: HolidayItem) => {
      const dateA = a.holiday ? moment(a.holiday, 'YYYY-MM-DD').valueOf() : 0;
      const dateB = b.holiday ? moment(b.holiday, 'YYYY-MM-DD').valueOf() : 0;
      return this.sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
    });

    this.filteredHolidays = list;
    this.totalRows = list.length;
    this.updatePagination();
  }

  toggleSort(): void {
    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    this.applyFilterAndSort();
  }

  onSearchChange(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 0;
    this.applyFilterAndSort();
  }

  updatePagination(): void {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedHolidays = this.filteredHolidays.slice(startIndex, endIndex);
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePagination();
  }

  openAddHolidayDialog(): void {
    const dialogRef = this.dialog.open(HolidayDialogComponent, {
      width: '460px',
      disableClose: false,
      data: { holiday: null, title: 'Add Holiday' }
    });

    dialogRef.afterClosed().subscribe((saved: boolean) => {
      if (saved) {
        this.loadHolidays();
      }
    });
  }

  openEditHolidayDialog(holiday: HolidayItem): void {
    const dialogRef = this.dialog.open(HolidayDialogComponent, {
      width: '460px',
      disableClose: false,
      data: { holiday: holiday, title: 'Edit Holiday' }
    });

    dialogRef.afterClosed().subscribe((saved: boolean) => {
      if (saved) {
        this.loadHolidays();
      }
    });
  }

  onToggleActive(holiday: HolidayItem): void {
    const targetFlag = holiday.activeFlag === 'Y' ? 'N' : 'Y';
    const message = targetFlag === 'Y' ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;

    this.commonService.passParameter(message).then((confirmed: boolean) => {
      if (confirmed) {
        this.masterService.activeInactiveHoliday(holiday.id, targetFlag).subscribe({
          next: (res: any) => {
            let parsed = res;
            if (typeof res === 'string') {
              try { parsed = JSON.parse(res); } catch { parsed = { message: res }; }
            }
            if (parsed?.status?.toLowerCase() === 'failed' || parsed?.status?.toLowerCase() === 'failure') {
              this.masterService.showError(parsed.message || 'Failed to update status');
              return;
            }
            holiday.activeFlag = targetFlag;
            this.masterService.showSuccess(parsed?.message || 'Status updated successfully');
          },
          error: (err: any) => {
            console.error('Error updating status:', err);
            this.masterService.showError(err?.error?.message || 'Failed to update status');
          }
        });
      }
    });
  }
}
