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
import { MasterServiceService } from '../_service/master-service.service';
import { S } from '@angular/cdk/keycodes';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';


@Component({
  selector: 'app-mst-branch-service-mapping',
  imports: [SharedModule],
  templateUrl: './mst-branch-service-mapping.component.html',
  styleUrl: './mst-branch-service-mapping.component.scss'
})
export class MstBranchServiceMappingComponent {

  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = []; // Store checkbox states for multiple rows
form!: FormGroup;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  @ViewChild('searchBox') searchBox!: ElementRef;
  menuButtonList: any = [{ icon: 'create', iconColor: '#012969', name: 'Edit', nameColor: '' }]
  isMobileView = false;
  addEditUrlPath: any = "/masters/branch-service-mapping-form";
  goInDetailsUrl: any = "/masters/branch-service-mapping-form";
  moduleData = new MatTableDataSource<any>();
  displayedColumns: any[] = [];
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  assignStage = [];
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
      key: 'branchName',
      label: 'Branch Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'serviceName',
      label: 'Service Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'startDateTime',
      label: 'Start Date Time',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'endDateTime',
      label: 'End Date Time',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'activeFlag',
      label: 'Active Flag',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "80px",
      iconType: "sortingDirectionFlag"
    },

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

  constructor(
    private router: Router,
    private commonService: CommonService,
    private fb: FormBuilder,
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
    this.commonService.startLoader();
    this.getOrganizationList();
    this.getBranchList();
this.getServiceList();
  this.form = this.fb.group({
      organizationId: [1, [Validators.required]],
      branchId: [1, [Validators.required]],
      serviceId: [1, [Validators.required]],
      
    })
    this.checkScreenSize();
    this.assignStage = [];
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });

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
    const payload = { ...this.form.value };
delete payload.organizationId;
    this.masterService.getAllBranchServiceMapping(payload).subscribe(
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
      // Log response

    if (res) {
      // this.paginator.pageIndex = this.currentPage;
      //  this.moduleData.data.length=0;
      // this.pageSize=res.pageable.pageSize;
      // this.pageSize=res.size;
      this.moduleData.data = res || [];
      this.moduleData.data = this.moduleData.data.sort((a, b) => a.id - b.id);
      this.paginator.length = res.length || 0;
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
    if (action.name == 'Details') {
      const data = { action: 'details', title: "Details", row: row }
      this.router.navigateByUrl(this.goInDetailsUrl, { state: data });
    } else if (action.name == 'Edit') {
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
    
    this.masterService.saveState(row).subscribe((resp: any) => {
      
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


  
  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  orgSearch: string = '';
  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.organizationList = res['content'] || [];
          this.filteredOrganizationList = [...this.organizationList];
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const search = this.orgSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
        .toLowerCase()
        .includes(search)
    );
  }
  
  
  filteredServiceList: any[] = [];
  serviceList: any[] = [];
  serviceSearch: string = '';
  getServiceList() {
    this.masterService.getAllService({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.serviceList = res['content'] || [];
          this.filteredServiceList = [...this.serviceList];
        }
      },
      error: (err) => {
        console.error('Error fetching service  list:', err);
      }
    });
  }

  filterServiceList() {
    const search = this.serviceSearch.toLowerCase();
    this.filteredServiceList = this.serviceList.filter(user =>
      (`${user.serviceName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';
  getBranchList() {
    const organizationId = this.form?.get('organizationId')?.value;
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

}

