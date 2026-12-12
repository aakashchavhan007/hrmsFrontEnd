import { Component, ElementRef, HostListener } from '@angular/core';
import { ViewChild } from "@angular/core";
import { MatPaginator, PageEvent } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { debounceTime, Subject } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { A11yModule } from "@angular/cdk/a11y";
import { use } from 'echarts';

@Component({
  selector: 'app-user-expense-table',
  imports: [SharedModule, A11yModule],
  templateUrl: './user-expense-table.component.html',
  styleUrl: './user-expense-table.component.scss'
})
export class UserExpenseTableComponent {
  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = []; // Store checkbox states for multiple rows

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  @ViewChild('searchBox') searchBox!: ElementRef;
  menuButtonList: any = [{ icon: 'create', iconColor: '#012969', name: 'Edit', nameColor: '' }]
  isMobileView = false;
  addEditUrlPath: any = "/expense/user-expense-form";
  goInDetailsUrl: any = "/expense/user-expense-form";
  moduleData = new MatTableDataSource<any>();
  displayedColumns: any[] = [];
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  form!: FormGroup;
  assignStage = [];
  role:any;
  isSuperAdmin = false;
  isAdminOrSuperAdmin = false;
  organizationsList: any[] = [];
  allBranches: any[] = [];
   isExpanded = true;
  contentLoaded = false;
  dataSource!: MatTableDataSource<any>;
  ugpPrevId = localStorage.getItem("ugpPrevId");
  userId = localStorage.getItem("userId");
  searchTerm: any = ''
  columns = [
    {
      key: 'index',
      label: 'Sr No.',
      sortable: true,
      css: "fw-semibold",
      align: "center",
      width: "",
      iconType: "currentSort"   // uses currentSort['index']
    },
    {
      key: 'name',
      label: 'Branch Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'organizationName',
      label: 'Staff Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'userName',
      label: 'Amount',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'mobileNo',
      label: 'Remark',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },

    {
      key: 'email',
      label: 'Status',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "80px",
      iconType: "sortingDirectionFlag"
    },
    // {
    //   key: 'activeFlag',
    //   label: 'Active Flag',
    //   sortable: true,
    //   css: "sortable-header",
    //   align: "",
    //   width: "80px",
    //   iconType: "sortingDirectionFlag"
    // },

    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      css: "text-center",
      align: "",
      width: "80px"
    }
  ];


  breadcrumbs: any[] = []

  constructor(private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    // private propertyService: PropertyTaxService,
    private masterService: MasterServiceService,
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


  sortingDirectionFlaf: boolean = false;
  sortBy(column: string) {
    const isAsc = !this.currentSort[column] || this.currentSort[column] === 'desc';

    this.currentSort[column] = isAsc ? 'asc' : 'desc';
    this.sortingDirectionFlaf = !isAsc; // true = desc, false = asc

    this.getTableData({
      searchParam: null,
      dropdown: false,
      page: 0,
      size: 10,
      sortBy: column,                  // ✅ column name
      sortDir: this.currentSort[column]// ✅ asc or desc
    });
  }


  private searchSubject = new Subject<string>();
  private typingTimer: any;
  private doneTypingInterval: number = 500;
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // this.searchTerm = filterValue
    // if(filterValue.length>0){
    this.typingTimer = setTimeout(() => {
      this.getTableData({ searchParam: filterValue, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    }, 500);
    // }
  }


  ngOnInit() {
    const data = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const roles = data.roles || [];
    this.role = roles[0];
    this.isSuperAdmin = roles.includes('SUP-ADMIN') || roles.includes('SUP ADMIN');
    this.isAdminOrSuperAdmin = this.isSuperAdmin || roles.includes('ADMIN');
    console.log("this.role", this.role);

    this.checkScreenSize();
    this.assignStage = [];

    this.form = this.fb.group({
      organizationId: [null],
      branchId: [null],
      userId: [null],
      status: [null],
    });

    if (this.isSuperAdmin) {
      this.loadOrganizationsAndBranches();
      this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    } else if (this.role === 'ADMIN') {
      this.form.patchValue({ organizationId: data.organizationId });
      this.getBranchList();
      this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    } else {
      this.form.patchValue({
        organizationId: data.organizationId,
        branchId: data.branchId
      });
      if (this.role !== 'STAFF') {
        const branchId = data.branchId;
        if (branchId) {
          this.getStaffList(branchId);
        } else {
          this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
        }
      } else {
        this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
      }
    }
  }


  @HostListener('window:resize', [])
  onResize(): void {
    this.checkScreenSize();
  }

  screenWidth: any = 700;
  private checkScreenSize(): void {
    this.screenWidth = window.innerWidth;
    this.isMobileView = window.innerWidth < 768;
  }

  isExpandedMobileText: boolean[] = []; // Declare as an array


  getTableData(paramData: any): void {
    this.commonService.startLoader();
    this.masterService.getAllExpense(this.form.value,paramData).subscribe(
      (res) => {
        
        this.processModuleData(res);
      },
      (err) => {
        console.error(err);
      },()=>{
        // setTimeout(() => {
        this.commonService.stopLoader();
        // }, 1000);
      }
    );

  }

  private processModuleData(res: any): void {
      // Log response

    if (res && res["content"]) {
      this.paginator.pageIndex = this.currentPage;
      //  this.moduleData.data.length=0;
      // this.pageSize=res.pageable.pageSize;
      // this.pageSize=res.size;
      this.moduleData.data = res["content"] || [];
      // this.moduleData.data = this.moduleData.data.sort((a, b) => a.id - b.id);
      this.paginator.length = res?.totalElements;
      // Initialize `isExpanded`
      if (this.moduleData.data && Array.isArray(this.moduleData.data)) {
        this.isExpandedMobileText = new Array(this.moduleData.data.length).fill(false);
      } else {
        console.error("Property data is not an array.");
      }
    } else {
      console.error("Data not found in response:", res);
    }
    setTimeout(() => {
      this.moduleData.sort = this.sort;
      this.contentLoaded = true;

      
    }, 2000);


  }

  pageChanged(event: PageEvent) {
    
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getTableData({ searchParam: null, dropdown: false, page: this.currentPage, size: this.pageSize, sortBy: 'id', sortDir: 'asc' });
  }



  actionTaken(row: any, action: any) {
    if(action == 'Edit') {
      const data = { action: 'edit', title: "Edit", row: row }
      this.router.navigateByUrl(this.addEditUrlPath, { state: data });
    }

  }
  addNew() {
    const data = { action: 'add', title: "Add", row: {} }
    this.router.navigateByUrl(this.addEditUrlPath, { state: data });
  }

  onSortClick() {

  }

  onToggleActive(row: any, checked: boolean) {
    if (checked) {
      // Show confirmation for activation
      this.commonService.passParameter(ALERT_MESSAGES.CONFIRM_ACTIVE).then((confirmed) => {
        if (confirmed) {
          row.activeFlag = 'Y';
          this.updateActiveFlag(row); // call API / update
        } else {
          // Revert toggle if cancelled
          row.activeFlag = 'N';
        }
      });
    } else {
      // Show confirmation for deactivation
      this.commonService.passParameter(ALERT_MESSAGES.CONFIRM_INACTIVE).then((confirmed) => {
        if (confirmed) {
          row.activeFlag = 'N';
          this.updateActiveFlag(row); // call API / update
        } else {
          // Revert toggle if cancelled
          row.activeFlag = 'Y';
        }
      });
    }
  }


  updateActiveFlag(row: any) {
    
    this.masterService.saveVendor(row).subscribe((resp: any) => {
      
      if (resp.status == "SUCCESS") {
        // this.goBack('YES')
        // history.back();
        this.getTableData({
          searchParam: '',
          dropdown: false,
          page: 0,
          size: 10,
          sortBy: 'id',
          sortDir: 'asc'
        });
      } else {
        
        // Perform your "No" action here
      }
    });
  }

   toggleExpand(): void {
    this.isExpanded = !this.isExpanded;
  }
  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';

   getBranchList() {
    const organizationId = JSON.parse(localStorage.getItem('currentUser') || '{}').organizationId;
    if (!organizationId) {
      this.BranchList = [];
      this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    } else {
      this.masterService.getBranchByOrganizationId({ dropdown: true, activeFlag: 'Y', organizationId: organizationId }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    }
  }
  filterBranchList() {
    const search = this.branchSearch.toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName}`)
        .toLowerCase()
        .includes(search)
    );
  }



  staffList: any[] = [];
filteredStaffList: any[] = [];
staffSearch: string = '';

getStaffList(branchId:any) {
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });

  this.masterService.getMyManagerList(branchId,'yes').subscribe({
    next: (res:any) => {
      if (res) {
        this.staffList =res|| [];
        this.filteredStaffList = [...this.staffList];
      }
    },
    error: (err:any) => {
      console.error('Error fetching staff list:', err);
    }
  });

}

  filterStaffList() {
    const search = this.staffSearch.toLowerCase();
    this.filteredStaffList = this.staffList.filter(u =>
      (u.fullName || '')
        .toLowerCase()
        .includes(search)
    );
  }

  loadOrganizationsAndBranches() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        this.organizationsList = res?.content || res || [];
      },
      error: (err) => {
        console.error('Error fetching organizations:', err);
      }
    });

    this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        this.allBranches = res?.content || res || [];
        this.filteredBranchList = [...this.allBranches];
      },
      error: (err) => {
        console.error('Error fetching branches:', err);
      }
    });
  }

  onOrganizationChange() {
    const orgId = this.form.get('organizationId')?.value;
    // Clear branch and staff selection
    this.form.patchValue({
      branchId: null,
      userId: null
    });
    this.staffList = [];
    this.filteredStaffList = [];

    if (orgId) {
      this.filteredBranchList = this.allBranches.filter(b => b.organizationId === orgId);
    } else {
      this.filteredBranchList = [...this.allBranches];
    }
    
    // Reload table data
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
  }

  onBranchChange(branchId: any) {
    this.form.patchValue({ userId: null });
    this.staffList = [];
    this.filteredStaffList = [];

    if (branchId) {
      this.getStaffList(branchId);
    } else {
      this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    }
  }

}
