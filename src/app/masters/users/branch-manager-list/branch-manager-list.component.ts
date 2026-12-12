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

@Component({
  selector: 'app-branch-manager-list',
  imports: [SharedModule],
  templateUrl: './branch-manager-list.component.html',
  styleUrl: './branch-manager-list.component.scss'
})
export class BranchManagerListComponent {


  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = []; // Store checkbox states for multiple rows

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  @ViewChild('searchBox') searchBox!: ElementRef;
  menuButtonList: any = [{ icon: 'create', iconColor: '#012969', name: 'Edit', nameColor: '' }]
  isMobileView = false;
  addEditUrlPath: any = "/masters/branch-manager-form";
  goInDetailsUrl: any = "/masters/branch-manager-form";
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
      key: 'name',
      label: 'Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'organizationName',
      label: 'Organization Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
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
      key: 'userName',
      label: 'User Name',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'mobileNo',
      label: 'Mobile Number',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },

    {
      key: 'email',
      label: 'Email Address',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "80px",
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

    this.checkScreenSize();
    this.assignStage = [];
    this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });

  }


  @HostListener('window:resize', ['$event'])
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
    this.masterService.getAllBranchManager(paramData).subscribe(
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
    const dto = {
      userId: row.userId,
      activeFlag: row.activeFlag
    };
    
    this.masterService.activeInactiveBranchManager(dto).subscribe({
      next: (resp: any) => {
        if (resp.status === "SUCCESS") {
          this.masterService.showSuccess(resp.message || "Branch Manager status updated successfully.");
          this.getTableData({
            searchParam: '',
            dropdown: false,
            page: 0,
            size: 10,
            sortBy: 'id',
            sortDir: 'asc'
          });
        } else {
          this.masterService.showError(resp.message || "Failed to update status.");
          this.getTableData({
            searchParam: '',
            dropdown: false,
            page: this.currentPage,
            size: this.pageSize,
            sortBy: 'id',
            sortDir: 'asc'
          });
        }
      },
      error: (err: any) => {
        console.error(err);
        this.masterService.showError("Something went wrong. Please try again.");
        this.getTableData({
          searchParam: '',
          dropdown: false,
          page: this.currentPage,
          size: this.pageSize,
          sortBy: 'id',
          sortDir: 'asc'
        });
      }
    });
  }

}

