import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MatPaginator, PageEvent } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { debounceTime, Subject } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';

@Component({
  selector: 'app-user-list',
  imports: [SharedModule],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss'
})
export class UserListComponent implements OnInit {
  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = [];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  @ViewChild('searchBox') searchBox!: ElementRef;

  menuButtonList: any = [{ icon: 'create', iconColor: '#012969', name: 'Edit', nameColor: '' }];
  isMobileView = false;
  addEditUrlPath: any = "/masters/user-form";
  goInDetailsUrl: any = "/masters/user-form";
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm: any = '';

  columns = [
    { key: 'index', label: 'Sr No.', sortable: true, css: "fw-semibold", align: "center", width: "" },
    { key: 'id', label: 'User ID', sortable: true, css: "sortable-header", align: "", width: "" },
    { key: 'name', label: 'Name', sortable: true, css: "sortable-header", align: "", width: "" },
    { key: 'organizationName', label: 'Organization Name', sortable: true, css: "sortable-header", align: "", width: "" },
    { key: 'branchName', label: 'Branch Name', sortable: true, css: "sortable-header", align: "", width: "" },
    { key: 'designation', label: 'Designation', sortable: true, css: "sortable-header", align: "", width: "" },
    { key: 'activeFlag', label: 'Active Flag', sortable: true, css: "sortable-header", align: "", width: "80px" },
    { key: 'actions', label: 'Actions', sortable: false, css: "text-center", align: "", width: "80px" }
  ];

  private searchSubject = new Subject<string>();
  private typingTimer: any;

  designationsMap: { [key: number]: string } = {
    201: 'Doctor',
    202: 'Staff',
    203: 'Admin',
    204: 'Branch Head'
  };

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private _snackbar: SnackbarMessageService
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      this.getTableData({
        searchParam: filterValue,
        dropdown: false,
        page: 0,
        size: 10,
        sortBy: 'id',
        sortDir: 'asc'
      });
    });
  }

  sortingDirectionFlag: boolean = false;
  sortBy(column: string) {
    const isAsc = !this.currentSort[column] || this.currentSort[column] === 'desc';
    this.currentSort[column] = isAsc ? 'asc' : 'desc';
    this.sortingDirectionFlag = !isAsc;

    this.getTableData({
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: 0,
      size: 10,
      sortBy: column,
      sortDir: this.currentSort[column]
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => {
      this.searchTerm = filterValue;
      this.getTableData({ searchParam: filterValue, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    }, 500);
  }

  ngOnInit() {
    this.commonService.startLoader();
    this.checkScreenSize();
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
  }

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    this.isMobileView = window.innerWidth < 768;
  }

  getTableData(paramData: any): void {
    this.commonService.startLoader();

    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const isAdmin = currentUser?.roles?.includes('ADMIN') || currentUser?.roles?.includes('SUP-ADMIN');

    if (!isAdmin && currentUser?.branchId) {
      paramData = {
        ...paramData,
        branchId: currentUser.branchId
      };
    }

    this.masterService.getAllUser(paramData).subscribe({
      next: (res) => {
        this.processModuleData(res);
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      },
      complete: () => {
        this.commonService.stopLoader();
      }
    });
  }

  private processModuleData(res: any): void {
    if (res && res["content"]) {
      this.paginator.pageIndex = this.currentPage;
      this.moduleData.data = res["content"] || [];
      this.totalRows = res?.totalElements || 0;
      this.paginator.length = this.totalRows;
    } else {
      console.error("Data not found in response:", res);
    }
    this.contentLoaded = true;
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

  getDesignationLabel(id: number | null): string {
    if (!id) return '-';
    return this.designationsMap[id] || 'User';
  }

  actionTaken(row: any, action: any) {
    if (action.name == 'Details') {
      const data = { action: 'details', title: "Details", row: row };
      this.router.navigateByUrl(this.goInDetailsUrl, { state: data });
    } else if (action.name == 'Edit') {
      const data = { action: 'edit', title: "Edit", row: row };
      this.router.navigateByUrl(this.addEditUrlPath, { state: data });
    }
  }

  addNew() {
    const data = { action: 'add', title: "Add", row: {} };
    this.router.navigateByUrl(this.addEditUrlPath, { state: data });
  }

  onToggleActive(row: any, checked: boolean) {
    const message = checked ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;
    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        row.activeFlag = checked ? 'Y' : 'N';
        row.isActive = checked ? 'Y' : 'N';
        this.updateActiveFlag(row);
      } else {
        // revert toggle
        row.activeFlag = checked ? 'N' : 'Y';
        row.isActive = checked ? 'N' : 'Y';
      }
    });
  }

  updateActiveFlag(row: any) {
    const targetId = row.id !== undefined && row.id !== null ? row.id : row.userId;
    const targetFlag = row.activeFlag || (row.isActive === true || row.isActive === 'Y' ? 'Y' : 'N');
    this.masterService.activeInactiveUser(targetId, targetFlag).subscribe({
      next: (resp: any) => {
        if (resp && resp.toLowerCase().includes('success')) {
          this._snackbar.showSuccess('User status updated successfully.');
          this.getTableData({
            searchParam: this.searchTerm || '',
            dropdown: false,
            page: this.currentPage,
            size: this.pageSize,
            sortBy: 'id',
            sortDir: 'asc'
          });
        } else {
          this._snackbar.showError(resp || 'Failed to update user status.');
        }
      },
      error: (err) => {
        this._snackbar.showError('Failed to update user status.');
        console.error(err);
      }
    });
  }
}
