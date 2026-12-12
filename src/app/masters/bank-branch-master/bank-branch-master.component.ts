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

@Component({
  selector: 'app-bank-branch-master',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './bank-branch-master.component.html',
  styleUrl: './bank-branch-master.component.scss'
})
export class BankBranchMasterComponent implements OnInit {
  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = [];
  
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('searchBox') searchBox!: ElementRef;
  
  menuButtonList = [{ icon: 'create', iconColor: '#012969', name: 'Edit' }];
  isMobileView = false;
  addEditUrlPath = "/masters/bank-branch-form";
  goInDetailsUrl = "/masters/bank-branch-form";
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm = '';
  
  columns = [
    { key: 'index', label: 'Sr No.', sortable: true, css: "fw-semibold", align: "center" },
    { key: 'bankName', label: 'Bank Name', sortable: true, css: "sortable-header" },
    { key: 'branchName', label: 'Branch Name', sortable: true, css: "sortable-header" },
    { key: 'ifscCode', label: 'IFSC Code', sortable: true, css: "sortable-header" },
    { key: 'activeFlag', label: 'Active Flag', sortable: true, css: "sortable-header", width: "80px" },
    { key: 'actions', label: 'Actions', sortable: false, css: "text-center", width: "80px" }
  ];

  private searchSubject = new Subject<string>();

  constructor(
    private router: Router, 
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((val) => {
      this.searchTerm = val;
      this.getTableData({
        searchParam: val,
        dropdown: false,
        page: 0,
        size: this.pageSize,
        sortBy: 'id',
        sortDir: 'asc'
      });
    });
  }

  ngOnInit() {
    this.checkScreenSize();
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: this.pageSize, sortBy: 'id', sortDir: 'asc' });
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScreenSize();
  }

  private checkScreenSize() {
    this.isMobileView = window.innerWidth < 768;
  }

  applyFilter(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    this.searchSubject.next(val);
  }

  sortBy(column: string) {
    const isAsc = !this.currentSort[column] || this.currentSort[column] === 'desc';
    this.currentSort[column] = isAsc ? 'asc' : 'desc';
    this.getTableData({
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: column,
      sortDir: this.currentSort[column]
    });
  }

  getTableData(paramData: any) {
    this.commonService.startLoader();
    this.masterService.getAllBankBranch(paramData).subscribe({
      next: (res: any) => {
        if (res && res.content) {
          this.paginator.pageIndex = this.currentPage;
          this.moduleData.data = res.content || [];
          this.totalRows = res.totalElements || 0;
          this.paginator.length = this.totalRows;
        } else {
          this.moduleData.data = res || [];
          this.totalRows = this.moduleData.data.length;
        }
        this.contentLoaded = true;
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getTableData({
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    });
  }

  addNew() {
    this.router.navigateByUrl(this.addEditUrlPath, { state: { action: 'add', title: 'Add', row: {} } });
  }

  actionTaken(row: any, btn: any) {
    if (btn.name === 'Edit') {
      this.router.navigateByUrl(this.addEditUrlPath, { state: { action: 'edit', title: 'Edit', row: row } });
    }
  }

  onToggleActive(row: any, checked: boolean) {
    const message = checked ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;
    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        row.activeFlag = checked ? 'Y' : 'N';
        this.masterService.activeInactiveBankBranch(row.id, row.activeFlag).subscribe({
          next: (resp: any) => {
            this.masterService.showSuccess('Status updated successfully.');
            this.getTableData({
              searchParam: this.searchTerm || '',
              dropdown: false,
              page: this.currentPage,
              size: this.pageSize,
              sortBy: 'id',
              sortDir: 'asc'
            });
          },
          error: (err) => {
            console.error(err);
            this.masterService.showError('Failed to update status.');
            row.activeFlag = checked ? 'N' : 'Y'; // Revert
          }
        });
      } else {
        row.activeFlag = checked ? 'N' : 'Y'; // Revert
      }
    });
  }
}
