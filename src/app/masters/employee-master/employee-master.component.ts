import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MatPaginator, PageEvent } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { debounceTime, Subject } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from '../_service/master-service.service';

@Component({
  selector: 'app-employee-master',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './employee-master.component.html',
  styleUrl: './employee-master.component.scss'
})
export class EmployeeMasterComponent implements OnInit {
  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('searchBox') searchBox!: ElementRef;
  
  isMobileView = false;
  addEditUrlPath = "/masters/employee-form";
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions = [10, 25, 50, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm = '';
  
  columns = [
    { key: 'index', label: 'Sr.No.', sortable: true, css: "fw-semibold", align: "center", width: "70px" },
    { key: 'employeeCode', label: 'Employee Id', sortable: true, width: "120px" },
    { key: 'fullName', label: 'Name', sortable: true },
    { key: 'organizationName', label: 'Organization', sortable: true },
    { key: 'branchName', label: 'Branch', sortable: true },
    { key: 'departmentName', label: 'Department', sortable: true },
    { key: 'designationName', label: 'Designation', sortable: true },
    { key: 'actions', label: 'Actions', sortable: false, css: "text-center", width: "120px" }
  ];

  organizationList: any[] = [];
  selectedOrgFilter: any = null;
  isSuperAdmin = false;
  isOrgAdmin = false;
  userOrgId: number | null = null;
  userBranchId: number | null = null;

  private searchSubject = new Subject<string>();

  constructor(
    private router: Router, 
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((val) => {
      this.searchTerm = val;
      this.currentPage = 0;
      this.loadData();
    });
  }

  ngOnInit() {
    this.initRoleScope();
    this.checkScreenSize();
    if (this.isSuperAdmin) {
      this.loadOrganizations();
    }
    this.loadData();
  }

  private initRoleScope() {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
      const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
      this.isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
      this.isOrgAdmin = !this.isSuperAdmin && roles.includes('ADMIN');
      this.userOrgId = currentUser?.organizationId ?? null;
      this.userBranchId = currentUser?.branchId ?? null;
    } catch {
      this.isSuperAdmin = false;
      this.isOrgAdmin = false;
      this.userOrgId = null;
      this.userBranchId = null;
    }
  }

  loadOrganizations() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Error fetching organization list:', err)
    });
  }

  onOrgFilterChange() {
    this.currentPage = 0;
    this.loadData();
  }

  private applyScopeParams(params: any) {
    if (this.isSuperAdmin) {
      if (this.selectedOrgFilter) {
        params.organizationId = this.selectedOrgFilter;
      }
    } else {
      if (this.userOrgId) {
        params.organizationId = this.userOrgId;
      }
      if (!this.isOrgAdmin && this.userBranchId) {
        params.branchId = this.userBranchId;
      }
    }
  }

  loadData() {
    const params: any = {
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    };
    this.applyScopeParams(params);
    this.getTableData(params);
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
    const params: any = {
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: column,
      sortDir: this.currentSort[column]
    };
    this.applyScopeParams(params);
    this.getTableData(params);
  }

  getTableData(paramData: any) {
    this.commonService.startLoader();
    this.masterService.getAllEmployee(paramData).subscribe({
      next: (res: any) => {
        if (res && res.content) {
          if (this.paginator) {
            this.paginator.pageIndex = this.currentPage;
            this.paginator.length = res.totalElements || 0;
          }
          this.moduleData.data = res.content || [];
          this.totalRows = res.totalElements || 0;
        } else {
          this.moduleData.data = Array.isArray(res) ? res : [];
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
    const params: any = {
      searchParam: this.searchTerm || null,
      dropdown: false,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    };
    this.applyScopeParams(params);
    this.getTableData(params);
  }

  addNew() {
    this.router.navigateByUrl(this.addEditUrlPath, { state: { action: 'add', title: 'Add', row: {} } });
  }

  editEmployee(row: any) {
    this.router.navigateByUrl(this.addEditUrlPath, { state: { action: 'edit', title: 'Edit', row: row } });
  }

  onToggleActive(row: any, event: any) {
    const checked = Boolean(event?.checked);
    const empName = (row.fullName || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'this employee').trim();
    const codeLabel = row.employeeCode ? ` (${row.employeeCode})` : '';
    const isRelieved = String(row.employeeStatus || '').toLowerCase() === 'relieved';

    let confirmConfig: any;
    if (checked && isRelieved) {
      confirmConfig = {
        title: 'Re-activate Relieved Employee?',
        text: `${empName}${codeLabel} has completed resignation & relieving formalities. Re-activating will restore portal login access and mark them as Current employee. Do you want to proceed?`,
        confirmButtonText: 'Yes, Re-activate Employee',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      };
    } else if (checked) {
      confirmConfig = {
        title: 'Activate Employee?',
        text: `Are you sure you want to activate ${empName}${codeLabel}?`,
        confirmButtonText: 'Yes, Activate',
        cancelButtonText: 'Cancel',
        icon: 'question',
        showCancelButton: true,
        reverseButtons: true,
      };
    } else {
      confirmConfig = {
        title: 'Deactivate Employee?',
        text: `Deactivating ${empName}${codeLabel} will revoke their HRMS portal login access. Continue?`,
        confirmButtonText: 'Yes, Deactivate',
        cancelButtonText: 'Cancel',
        icon: 'warning',
        showCancelButton: true,
        reverseButtons: true,
      };
    }

    this.commonService.passParameter(confirmConfig).then((confirmed) => {
      if (confirmed) {
        const nextFlag = checked ? 'Y' : 'N';
        row.activeFlag = nextFlag;
        this.masterService.activeInactiveEmployee(row.id, nextFlag).subscribe({
          next: () => {
            this.masterService.showSuccess('Status updated successfully.');
            this.loadData();
          },
          error: (err) => {
            console.error(err);
            const msg = typeof err === 'string' ? err : (err?.error?.message || 'Failed to update status.');
            this.masterService.showError(msg);
            row.activeFlag = checked ? 'N' : 'Y';
            if (event?.source) {
              event.source.checked = row.activeFlag === 'Y';
            }
          }
        });
      } else {
        row.activeFlag = checked ? 'N' : 'Y';
        if (event?.source) {
          event.source.checked = row.activeFlag === 'Y';
        }
      }
    });
  }
}
