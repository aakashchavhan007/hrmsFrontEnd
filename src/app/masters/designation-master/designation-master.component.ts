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
  selector: 'app-designation-master',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './designation-master.component.html',
  styleUrl: './designation-master.component.scss'
})
export class DesignationMasterComponent implements OnInit {
  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('searchBox') searchBox!: ElementRef;
  
  menuButtonList = [{ icon: 'create', iconColor: '#012969', name: 'Edit' }];
  isMobileView = false;
  addEditUrlPath = "/masters/designation-form";
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm = '';
  
  organizationList: any[] = [];
  departmentList: any[] = [];
  selectedOrgFilter: any = null;
  selectedDeptFilter: any = null;
  isSuperAdmin = false;
  userOrgId: any = null;

  columns = [
    { key: 'index', label: 'Sr No.', sortable: true, css: "fw-semibold", align: "center", width: "80px" },
    { key: 'organizationName', label: 'Organization', sortable: true },
    { key: 'departmentName', label: 'Department', sortable: true },
    { key: 'designation', label: 'Designation Name', sortable: true },
    { key: 'designationMr', label: 'Designation (Marathi)', sortable: true },
    { key: 'hierarchyNo', label: 'Hierarchy No.', sortable: true, width: "120px" },
    { key: 'description', label: 'Description', sortable: false },
    { key: 'activeFlag', label: 'Status', sortable: true, width: "100px" },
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
        organizationId: this.effectiveOrgId,
        departmentId: this.selectedDeptFilter || null,
        dropdown: false,
        page: 0,
        size: this.pageSize,
        sortBy: 'id',
        sortDir: 'asc'
      });
    });
  }

  private get effectiveOrgId(): any {
    return this.isSuperAdmin ? (this.selectedOrgFilter || null) : this.userOrgId;
  }

  private initUserScope() {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
      const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
      this.isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
      this.userOrgId = currentUser?.organizationId ?? null;
      this.selectedOrgFilter = this.isSuperAdmin ? null : this.userOrgId;
    } catch {
      this.isSuperAdmin = false;
      this.userOrgId = null;
    }
  }

  ngOnInit() {
    this.checkScreenSize();
    this.initUserScope();
    if (this.isSuperAdmin) {
      this.getOrganizationList();
    }
    this.getAllDepartmentsForFilter(this.effectiveOrgId);
    this.getTableData({
      searchParam: null,
      organizationId: this.effectiveOrgId,
      departmentId: this.selectedDeptFilter || null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    });
  }

  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Error fetching organizations:', err)
    });
  }

  getAllDepartmentsForFilter(orgId: any) {
    const params: any = { dropdown: true, activeFlag: 'Y' };
    if (orgId) params.organizationId = orgId;
    this.masterService.getAllDepartment(params).subscribe({
      next: (res: any) => {
        this.departmentList = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Error fetching departments:', err)
    });
  }

  onOrgFilterChange() {
    this.selectedDeptFilter = null;
    this.departmentList = [];
    this.getAllDepartmentsForFilter(this.effectiveOrgId);
    this.currentPage = 0;
    this.getTableData({
      searchParam: this.searchTerm || null,
      organizationId: this.effectiveOrgId,
      departmentId: null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    });
  }

  onDeptFilterChange() {
    this.currentPage = 0;
    this.getTableData({
      searchParam: this.searchTerm || null,
      organizationId: this.effectiveOrgId,
      departmentId: this.selectedDeptFilter || null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc'
    });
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
      organizationId: this.effectiveOrgId,
      departmentId: this.selectedDeptFilter || null,
      dropdown: false,
      page: 0,
      size: this.pageSize,
      sortBy: column,
      sortDir: this.currentSort[column]
    });
  }

  getTableData(paramData: any) {
    this.commonService.startLoader();
    this.masterService.getAllDesignation(paramData).subscribe({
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

        // Fallback names if not populated by backend
        if (this.moduleData.data) {
          this.moduleData.data.forEach(row => {
            if (!row.organizationName && row.organizationId && this.organizationList.length > 0) {
              const matchedOrg = this.organizationList.find(o => o.id === row.organizationId);
              if (matchedOrg) row.organizationName = matchedOrg.organizationName;
            }
            if (!row.departmentName && row.departmentId && this.departmentList.length > 0) {
              const matchedDept = this.departmentList.find(d => d.id === row.departmentId);
              if (matchedDept) row.departmentName = matchedDept.department;
            }
          });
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
      organizationId: this.effectiveOrgId,
      departmentId: this.selectedDeptFilter || null,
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
        this.masterService.activeInactiveDesignation(row.id, row.activeFlag).subscribe({
          next: (res: any) => {
            if (typeof res === 'string' && res.toLowerCase().includes('access denied')) {
              this.masterService.showError(res);
              row.activeFlag = checked ? 'N' : 'Y';
              return;
            }
            this.masterService.showSuccess('Status updated successfully.');
            this.getTableData({
              searchParam: this.searchTerm || '',
              organizationId: this.effectiveOrgId,
              departmentId: this.selectedDeptFilter || null,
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
            row.activeFlag = checked ? 'N' : 'Y';
          }
        });
      } else {
        row.activeFlag = checked ? 'N' : 'Y';
      }
    });
  }
}
