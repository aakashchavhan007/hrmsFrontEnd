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
  selector: 'app-ledger-report',
  imports: [SharedModule],
  templateUrl: './ledger-report.component.html',
  styleUrl: './ledger-report.component.scss'
})
export class LedgerReportComponent {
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
      key: 'createDtTm',
      label: 'Date & Time',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'creditAmount',
      label: 'Credit Amount',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'debitAmount',
      label: 'Debit Amount',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },
    {
      key: 'balance',
      label: 'Balance Amount',
      sortable: true,
      css: "sortable-header",
      align: "",
      width: "",
      iconType: "sortingDirectionFlag"
    },

    // {
    //   key: 'email',
    //   label: 'Status',
    //   sortable: true,
    //   css: "sortable-header",
    //   align: "",
    //   width: "80px",
    //   iconType: "sortingDirectionFlag"
    // },
    // {
    //   key: 'activeFlag',
    //   label: 'Active Flag',
    //   sortable: true,
    //   css: "sortable-header",
    //   align: "",
    //   width: "80px",
    //   iconType: "sortingDirectionFlag"
    // },

    // {
    //   key: 'actions',
    //   label: 'Actions',
    //   sortable: false,
    //   css: "text-center",
    //   align: "",
    //   width: "80px"
    // }
  ];


  breadcrumbs: any[] = []
dateLabels = this.commonService.getLabels();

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
    this.role=data.roles[0];
   console.log("this.role",this.role);
    if (this.role=='ADMIN') {

this.getBranchList(data.organizationId);
}


    this.checkScreenSize();
    this.assignStage = [];
const today = this.commonService.getMyDateFormate(new Date());
   this.form = this.fb.group({
     
      branchId: [null],
      fromDate: [today],
      toDate: [today],
      dateRange: ['TODAY'],
      
     
    });



    if (this.role=='BRANCH-MANAGER' || this.role=='STAFF') {
  const branchId = data.branchId;
  this.form.patchValue({ branchId: branchId });
  // this.getStaffList(branchId);
}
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
    this.commonService.startLoader();
    this.masterService.getAllLedgerReport({},{...paramData,...this.form.value}).subscribe(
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

  private processModuleDataOld(res: any): void {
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
  private processModuleData(res: any): void {

  if (res && Array.isArray(res.content)) {

    // ✅ Assign data FIRST
    this.moduleData.data = [...res.content];
    this.totalRows = res.totalElements ?? 0;

    // ✅ Only touch paginator AFTER it exists
    setTimeout(() => {
      if (this.paginator) {
        this.paginator.pageIndex = this.currentPage;
        this.paginator.length = this.totalRows;
      }

      if (this.sort) {
        this.moduleData.sort = this.sort;
      }
    });
  } else {
    this.moduleData.data = [];
    this.totalRows = 0;
  }

  this.contentLoaded = true;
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
    (`${u.fullName}`)
      .toLowerCase()
      .includes(search)
  );
}



onFormChange(source?: string) {

  if (source === 'fromDate') {
    const from = this.form.value.fromDate;
    const to = this.form.value.toDate;

    if (!this.commonService.isValid(from, to)) {
      this.form.patchValue({ toDate: null });
    }
  }

  if (
    this.commonService.canFetch(
      this.form.value.dateRange,
      this.form.value.fromDate,
      this.form.value.toDate
    )
  ) {
    this.form.patchValue({
      fromDate: this.commonService.format(this.form.value.fromDate),
      toDate: this.commonService.format(this.form.value.toDate)
    });
  this.getTableData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    // this.getChartData();
  }
}

onDateRangeChange(value: string) {
  if (value === 'CUSTOM') {
    this.form.patchValue({ fromDate: null, toDate: null });
    return;
  }

  const { fromDate, toDate } = this.commonService.getRange(value);
  this.form.patchValue({ fromDate, toDate });

  this.onFormChange('dateRange');
}

getDateRangeLabel(value: string | null) {
  return this.commonService.getRangeLabel(value);
}



 filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';

   getBranchList(organizationId:any) {
    // const organizationId = JSON.parse(localStorage.getItem('currentUser') || '{}').organizationId;
    // if (!organizationId) {
    
      this.BranchList = [];
      this.masterService.getAllBranchByOrgnizationn(organizationId).subscribe({
        next: (res) => {
          if (res) {
            this.BranchList = res || [];
            this.filteredBranchList = [...this.BranchList];
            
          }
        },
        error: (err:any) => {
          console.error('Error fetching organization list:', err);
        }
      });
   
  }
  filterBranchList() {
    const search = this.branchSearch.toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName}`)
        .toLowerCase()
        .includes(search)
    );
  }

branchSelectEvent(event:any){
  console.log('Selected branch ID:', event.value);
  // You can add additional logic here to handle the selected branch ID
}

get hasTableData(): boolean {
  return Array.isArray(this.moduleData?.data) && this.moduleData.data.length > 0;
}



}



