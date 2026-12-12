import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MatPaginator, PageEvent } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { debounceTime, Subject } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from '../_service/master-service.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-loan-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './loan-list.component.html',
  styleUrl: './loan-list.component.scss'
})
export class LoanListComponent implements OnInit {

  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = [];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('searchBox') searchBox!: ElementRef;

  isMobileView = false;
  addEditUrlPath: any = "/masters/loans-form";
  goInDetailsUrl: any = "/masters/loans-emi-schedule";
  moduleData = new MatTableDataSource<any>();
  displayedColumns: any[] = [];
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm: any = '';

  // Summary figures
  totalLoanAmount = 0;
  activeLoanCount = 0;
  closedLoanCount = 0;

  columns = [
    { key: 'index', label: 'Sr No.', sortable: true, css: "fw-semibold text-center", align: "center", iconType: "currentSort" },
    { key: 'loanName', label: 'Loan Name', sortable: true, css: "sortable-header" },
    { key: 'loanAccountNumber', label: 'Account Number', sortable: true, css: "sortable-header" },
    { key: 'lenderName', label: 'Lender (Bank)', sortable: true, css: "sortable-header" },
    { key: 'loanType', label: 'Type', sortable: true, css: "sortable-header" },
    { key: 'loanAmount', label: 'Loan Amount', sortable: true, css: "sortable-header text-end", align: "right" },
    { key: 'interestRate', label: 'Interest Rate (%)', sortable: true, css: "sortable-header text-center", align: "center" },
    { key: 'emiAmount', label: 'EMI Amount', sortable: true, css: "sortable-header text-end", align: "right" },
    { key: 'status', label: 'Status', sortable: true, css: "sortable-header text-center", align: "center" },
    { key: 'actions', label: 'Actions', sortable: false, css: "text-center", align: "center" }
  ];

  menuButtonList: any = [
    { icon: 'create', iconColor: '#012969', name: 'Edit' },
    { icon: 'event_note', iconColor: '#2e7d32', name: 'EMI Schedule' },
    { icon: 'close', iconColor: '#c62828', name: 'Force Close' }
  ];

  private searchSubject = new Subject<string>();

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      this.getTableData({
        searchParam: filterValue,
        page: 0,
        size: this.pageSize,
        sortBy: 'id',
        sortDir: 'desc'
      });
    });
  }

  sortingDirectionFlag: boolean = false;
  sortBy(column: string) {
    const isAsc = !this.currentSort[column] || this.currentSort[column] === 'desc';
    this.currentSort[column] = isAsc ? 'asc' : 'desc';
    this.sortingDirectionFlag = !isAsc;

    this.getTableData({
      searchParam: this.searchTerm,
      page: 0,
      size: this.pageSize,
      sortBy: column,
      sortDir: this.currentSort[column]
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.searchSubject.next(filterValue);
  }

  ngOnInit() {
    this.commonService.startLoader();
    this.checkScreenSize();
    this.getTableData({ searchParam: null, page: 0, size: 10, sortBy: 'id', sortDir: 'desc' });
  }

  @HostListener('window:resize', [])
  onResize(): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    this.isMobileView = window.innerWidth < 768;
  }

  getTableData(paramData: any): void {
    this.masterService.getAllLoan(paramData).subscribe(
      (res) => {
        this.processModuleData(res);
      },
      (err) => {
        console.error(err);
      },
      () => {
        this.commonService.stopLoader();
      }
    );
  }

  private processModuleData(res: any): void {
    if (res && res["content"]) {
      this.moduleData.data = res["content"] || [];
      this.totalRows = res?.totalElements;
      
      // Calculate summaries based on current content (or all if API provided summaries)
      this.totalLoanAmount = this.moduleData.data.reduce((sum, item) => sum + (item.loanAmount || 0), 0);
      this.activeLoanCount = this.moduleData.data.filter(item => item.status === 'ACTIVE').length;
      this.closedLoanCount = this.moduleData.data.filter(item => item.status === 'FULLY_PAID' || item.status === 'FORCE_CLOSED').length;

    } else {
      console.error("Data not found in response:", res);
    }
    setTimeout(() => {
      this.moduleData.sort = this.sort;
      this.contentLoaded = true;
    }, 500);
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getTableData({
      searchParam: this.searchTerm,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'desc'
    });
  }

  actionTaken(row: any, action: any) {
    if (action.name === 'Edit') {
      if (row.status !== 'ACTIVE') {
        this.masterService.showError('Only ACTIVE loans can be edited');
        return;
      }
      const data = { action: 'edit', title: "Edit Loan", row: row };
      this.router.navigateByUrl(this.addEditUrlPath, { state: data });
    } else if (action.name === 'EMI Schedule') {
      const data = { loanId: row.id, loanName: row.loanName, emiAmount: row.emiAmount };
      this.router.navigateByUrl(this.goInDetailsUrl, { state: data });
    } else if (action.name === 'Force Close') {
      if (row.status !== 'ACTIVE') {
        this.masterService.showError('This loan is already closed or inactive');
        return;
      }
      this.forceCloseLoan(row);
    }
  }

  addNew() {
    const data = { action: 'add', title: "Add Loan", row: {} };
    this.router.navigateByUrl(this.addEditUrlPath, { state: data });
  }

  forceCloseLoan(row: any) {
    Swal.fire({
      title: 'Force Close Loan',
      html:
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Force Close Date</label></div>' +
        '<input id="fc-date" class="swal2-input" type="date" value="' + new Date().toISOString().substring(0, 10) + '" style="margin-top: 0; margin-bottom: 15px; width: 80%;">' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Settlement Amount</label></div>' +
        '<input id="fc-amount" class="swal2-input" type="number" placeholder="Enter settlement amount" style="margin-top: 0; margin-bottom: 15px; width: 80%;">' +
        '<div style="text-align: left; margin-bottom: 8px;"><label style="font-weight: 600;">Remarks / Reason</label></div>' +
        '<input id="fc-remarks" class="swal2-input" type="text" placeholder="Reason for closure" style="margin-top: 0; margin-bottom: 15px; width: 80%;">',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Confirm Close',
      preConfirm: () => {
        const fcDate = (document.getElementById('fc-date') as HTMLInputElement).value;
        const fcAmount = (document.getElementById('fc-amount') as HTMLInputElement).value;
        const fcRemarks = (document.getElementById('fc-remarks') as HTMLInputElement).value;
        if (!fcAmount) {
          Swal.showValidationMessage('Please enter settlement amount');
        }
        return { fcDate: fcDate, fcAmount: fcAmount, fcRemarks: fcRemarks };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const data = result.value;
        this.masterService.forceCloseLoan(row.id, data.fcDate, data.fcAmount, data.fcRemarks).subscribe((resp: any) => {
          let responseParsed = resp;
          if (typeof resp === 'string') {
            responseParsed = JSON.parse(resp);
          }
          if (responseParsed.status === 'success' || responseParsed.status === 'SUCCESS') {
            this.masterService.showSuccess('Loan Force Closed Successfully');
            this.getTableData({ searchParam: this.searchTerm, page: this.currentPage, size: this.pageSize, sortBy: 'id', sortDir: 'desc' });
          } else {
            this.masterService.showError(responseParsed.message || 'Failed to force close loan');
          }
        });
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'badge bg-success';
      case 'FULLY_PAID': return 'badge bg-primary';
      case 'FORCE_CLOSED': return 'badge bg-danger';
      default: return 'badge bg-secondary';
    }
  }
}
