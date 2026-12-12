import { Component, ElementRef, HostListener, Renderer2, NgZone, Inject } from '@angular/core';
import { ViewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator, PageEvent } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { Clipboard } from '@angular/cdk/clipboard';
import { MatTableDataSource } from "@angular/material/table";
import { Router } from "@angular/router";
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { DOCUMENT } from '@angular/common';
import { debounceTime, Subject } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { BottomDialogComponent } from 'app/_shared/bottom-dialog/bottom-dialog.component';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from '../_service/master-service.service';

@Component({
  selector: 'app-branch',
  imports: [
    SharedModule
  ], templateUrl: './branch.component.html',
  styleUrl: './branch.component.scss'
})
export class BranchComponent {
  // import { CommonService } from "src/app/_services/Common-Services/common.service";
  hoveredIndexes: Set<number> = new Set([0, 1, 2, 3]); // Store hovered indexes
  isAnyCheckboxSelected: boolean = false; // Track if at least one checkbox is selected
  selection: boolean[] = []; // Store checkbox states for multiple rows

  currentRow: number | null = null;
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  // Access the input field using ViewChild
  @ViewChild('searchBox') searchBox!: ElementRef;
  hideBottomDate: number | null = null;
  fullscreenIconIndex: number | null = null;
  //  selection:any=false;
  //  @ViewChild('searchBox', { static: false }) searchBox!: ElementRef;
  // page: Page<LotteryResponseModel>;
  menuButtonList: any = [ { icon: 'create', iconColor: '', name: 'Edit', nameColor: '' }]
  dataSortList: any = [{ icon: 'select_all', iconColor: '', name: 'Select all', nameColor: '' },
  { icon: 'sort', iconColor: '', name: 'Sort by', nameColor: '' },
  ]
  isMobileView = false;
  addEditUrlPath: any = "/masters/branch-form";
  goInDetailsUrl: any = "/masters/branch-list";
  branches = new MatTableDataSource<any>();
  displayedColumns: any[] = [];
  pageSizeOptions: number[] = [10, 25, 100];
  isLoading = false;
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  assignStage = [];
  usageData: any[] = [];
  contentLoaded = false;
  dataSource!: MatTableDataSource<any>;
  ugpPrevId = localStorage.getItem("ugpPrevId");
  userId = localStorage.getItem("userId");
  searchTerm: any = ''
  testList: string = "CBC,HBC,RBC COUNT,HIMOGLOBIN,PDW,CBC,HBC,RBC COUNT,HIMOGLOBIN,PDW,CBC,HBC,RBC COUNT,HIMOGLOBIN,PDW,CBC,HBC,RBC COUNT,HIMOGLOBIN,PDW,CBC,HBC,RBC COUNT,HIMOGLOBIN,PDW";
  // testList:string="CBC";
  // workflowData = localStorage.getItem("workflow") ? JSON.parse(localStorage.getItem("workflow")) : null;
  // workflowData = localStorage.getItem("workflow") ? JSON.parse(localStorage.getItem("workflow")) : null;
  // wardId = localStorage.getItem("wardId");

  menuVisible = false;
  copyMessageVisible = false;
  bottomSheetData: any[] = [
    { label: 'Add to Starred', icon: 'star_border' },
    { label: 'Share', icon: 'share' },
    { label: 'Manage Access', icon: 'group' },
    { label: 'Make Available Offline', icon: 'cloud_off' },
    { label: 'Details', icon: 'info' },
    { label: 'Copy Link', icon: 'link' },
    { label: 'Send a Copy', icon: 'forward' },
    { label: 'Make a Copy', icon: 'content_copy' },
    { label: 'Download', icon: 'download' },
    { label: 'Save as Excel (.xlsx)', icon: 'file_download' },
    { label: 'Rename', icon: 'edit' }
  ];
  copyToClipboard(text: string): void {
    this.clipboard.copy(text);
    this.showCopyMessage();
  }

  showCopyMessage(): void {
    this.copyMessageVisible = true;
    setTimeout(() => {
      this.copyMessageVisible = false;
    }, 2000); // Message will disappear after 2 seconds
  }

  toggleMenu() {
    this.menuVisible = !this.menuVisible; // Toggles the visibility of the action buttons
  }

  // A simple getter that returns true if the 'collapsed_menu' key exists
  // get collapsedMenuExists(): boolean {

  //   if(localStorage.getItem('isMobileSidebar')){
  //     return true;
  //   }else{
  //     return false;
  //   }

  // }

  get collapsedMenuExists(): boolean {
    return localStorage.getItem('isMobileSidebar') === 'false';
  }


  columnNames: any[] = [
    {
      columnDef: "sno",
      header: "Sr.No.",
    },
    {
      columnDef: "name",
      header: "Name",
    },
    {
      columnDef: "propertyNo",
      header: "Property No",
    },
    {
      columnDef: "sectorName",
      header: "Sector",
    },
    {
      columnDef: "postalAddress",
      header: "Postal Address",
    },
    {
      columnDef: "status",
      header: "Status",
    },
    {
      columnDef: "actions",
      header: "Actions",
    },
  ];

  breadcrumbs: any[] = []

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private _bottomSheet: MatBottomSheet,
    private router: Router, private dialog: MatDialog,
    private ngZone: NgZone,
    // private propertyService: PropertyTaxService,
    private commonService: CommonService,
    private masterService:MasterServiceService,
    private clipboard: Clipboard,
    private el: ElementRef, private renderer: Renderer2

  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      
      this.getAllBranchData({
        searchParam: filterValue,
        dropdown: false,
        page: 0,
        size: 10,
        sortBy: 'id',
        sortDir: 'asc'
      });
    });
  }


  formatStatus(status: string): string {
    // Replace underscores with spaces
    let formattedStatus = status.replace(/_/g, ' ');

    // Capitalize the first letter of each word
    formattedStatus = formattedStatus
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    return formattedStatus;
  }


  getUsage(): void {
    // this.commonService.getusagetype().subscribe(
    //   (res: any) => {
    //     this.usageData = res.usagetypeList;
    //   },
    //   (err) => {
    //     console.error("Error fetching usage types:", err);
    //   }
    // );
  }
  private searchSubject = new Subject<string>();
  private typingTimer: any;
  private doneTypingInterval: number = 500;
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // this.searchTerm = filterValue
    // if(filterValue.length>0){
    this.typingTimer = setTimeout(() => {
      this.getAllBranchData({ searchParam: filterValue, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    }, 500);
    // }
  }




  capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  ngOnInit() {
    this.commonService.startLoader();
    this.checkScreenSize();
    this.getBreadcrumbData()
    this.assignStage = [];

    this.displayedColumns = this.displayedColumns.concat(
      this.columnNames.map((x) => x.columnDef)
    );

    

    this.getAllBranchData({ searchParam: null, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });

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


  truncateText(value: string, maxLength: number): string {
    if (!value) {
      return '';
    }
    return value.length > maxLength
      ? value.substring(0, maxLength) + '...'
      : value;
  }
  // ====================================
  isExpandedMobileText: boolean[] = []; // Declare as an array

  truncateMobile(value: string, maxLength: number): string {
    if (!value) {
      return '';
    }
    return value.length > maxLength ? value.substring(0, maxLength) : value;
  }

  toggleText(index: number, event: Event): void {
    event.stopPropagation(); // Prevent the event from propagating to parent elements

    this.isExpandedMobileText[index] = !this.isExpandedMobileText[index];
  }








  getBreadcrumbData() {
    // this.commonService.breadcrumbs$.subscribe(breadcrumbs => {
    //   this.breadcrumbs = breadcrumbs;
    // });
  }

  isExpanded = false;
  searchText = '';



  toggleSearch(event: Event) {

    if (this.isExpanded) {
      this.searchText = '';
      this.isExpanded = false;
    } else {
      window.scrollBy({
        top: 100, // Scroll 100px down
        behavior: 'smooth' // Smooth scrolling
      });
      this.isExpanded = true;
    }
    // Optional: focus the input so the user can type right away
    setTimeout(() => {
      this.searchBox?.nativeElement.focus();
    }, 0);
  }

  // isMicVisible:boolean=false;
  onSearchbarKeyPress(event: KeyboardEvent): void {
    // if (event.key === 'Enter') {

    this.onSearch(); // Call the search function on Enter
    // }
  }



  startVoiceInput(): void {
    // this.isExpanded=true;
    // this.clearSearch();
    // Check if SpeechRecognition is supported by the browser
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error('Speech recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    // Configure recognition settings
    recognition.lang = 'en-US'; // Set the language
    recognition.interimResults = false; // Return only final results
    recognition.maxAlternatives = 1; // Return one result

    // Start recognition
    recognition.start();
    recognition.onstart = () => { };

    recognition.onspeechend = () => {
      recognition.stop();
    };

    recognition.onerror = (event: any) => {
      console.error('Error during voice recognition:', event.error);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      this.ngZone.run(() => {
        this.searchText = transcript;
        // Focus the input field after updating the text
        setTimeout(() => {
          this.searchBox.nativeElement.focus();
        }, 0);
      });
    };
  }

  clearSearch() {
    this.searchText = '';
  }

  onSearch() {
    
    // Implement any search logic you need here
    this.typingTimer = setTimeout(() => {
      this.getAllBranchData({ searchParam: this.searchText, dropdown: false, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    }, 500);
  }
  getAllBranchData(paramData: any): void {
    this.commonService.startLoader();
    this.masterService.getAllBranch(paramData).subscribe(
      (res) => {
        
        this.branchData(res);
      },
      (err) => {
        console.error(err);
      },()=>{
        this.commonService.stopLoader();
      }
    );

  }

  private branchData(res: any): void {
      // Log response

    if (res && res["content"]) {
      this.paginator.pageIndex = this.currentPage;
       this.branches.data.length=0;
      this.pageSize=res.pageable.pageSize;
      this.pageSize=res.size;
      this.branches.data = res["content"] || [];
      // this.branches.data = this.branches.data.sort((a, b) => a.id - b.id);
      this.paginator.length = res?.totalElements;
      // Initialize `isExpanded`
      if (this.branches.data && Array.isArray(this.branches.data)) {
        this.isExpandedMobileText = new Array(this.branches.data.length).fill(false);
      } else {
        console.error("Property data is not an array.");
      }
    } else {
      console.error("Data not found in response:", res);
    }
    setTimeout(() => {
      this.branches.sort = this.sort;
      this.contentLoaded = true;

      
    }, 2000);


  }

  private branchData1(res: any): void {
      // Log response
    if (res) {
      this.branches.data = res || [];
      this.branches.data = this.branches.data.sort((a, b) => a.id - b.id);

      setTimeout(() => {
        this.branches.sort = this.sort;
        this.branches.paginator = this.paginator;
        this.contentLoaded = true;
      }, 2000);
    } else {
      console.error("Data not found in response:", res);
    }
  }


  pageChanged(event: PageEvent) {
    
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getAllBranchData({ searchParam: null, dropdown: false, page: this.currentPage, size: this.pageSize, sortBy: 'id', sortDir: 'asc' });
  }


  onSingleClick(row: any, index: number): void {
    
    if (this.selection.includes(true)) {
      this.checkAnySelected('mobile', index);
    } else {
      const data = { action: 'details', title: "Details", row: row }
      this.router.navigateByUrl(this.goInDetailsUrl, { state: data });
      // this.router.navigate([this.goInDetailsUrl], {
      //   queryParams: { id: row.id }, // Pass row data if needed
      // });
    }

  }

  // @HostListener('mousedown', ['$event'])
  timeoutId: any;
  // Start long-press detection
  onLongPressStart(event: Event, row: any, index: number): void {
    this.timeoutId = setTimeout(() => {
      // this.ngZone.runOutsideAngular(() => {
      

      const bottomSheetRef = this._bottomSheet.open(BottomDialogComponent, {
        data: { title: 'Hello from Parent', index: 0 },
        disableClose: true,
      });


      bottomSheetRef.afterDismissed().subscribe((result) => {
        if (!result?.status) {
          
          this.bottomSheetAfterClose(result, row, index);
        } else {
          
        }
      });
      // 
    }, 500);
    // })
  }
  //  onLongPressStart(event: Event, row: any, index: number): void {
  //   this.timeoutId = setTimeout(() => {


  //     const bottomSheetRef = this._bottomSheet.open(BottomDialogComponent, {
  //       data: { title: 'Hello from Parent', index: 0 },
  //       disableClose: true,
  //     });


  //     bottomSheetRef.afterDismissed().subscribe((result) => {
  //       if (!result?.status) {

  //         this.bottomSheetAfterClose(result, row, index);
  //       } else {

  //       }
  //     });

  //   }, 500);
  // }
  //   onLongPressStart(row: any,index:number): void {
  //     this.timeoutId = setTimeout(() => {

  // const bottomSheetRef = this._bottomSheet.open(BottomDialogComponent, {
  //   data: { title: 'Hello from Parent',index:0 },
  //   disableClose: true,
  // });

  // // Get data when bottom sheet is closed
  // bottomSheetRef.afterDismissed().subscribe((result) => {
  //   if (!result.status) {

  // this.bottomSheetAfterClose(result,row,index);
  //   } else {

  //   }
  // });

  //     }, 500);
  //   }


  bottomSheetAfterClose(result: any, row: any, index: number) {
    if (result.data.label == 'Edit') {
      const data = { action: 'edit', title: "Edit", row: row }
      this.router.navigateByUrl(this.addEditUrlPath, { state: data });
    }  else if (result.data.label == 'Select') {
      this.checkAnySelected('mobile', index);
    }
  }

  onLongPressEnd(row: any): void {
    clearTimeout(this.timeoutId);
  }
  menuRefs: any[] = [];

  onRightClick(event: MouseEvent, index: number, row: any): void {
    event.preventDefault(); // Prevent the default context menu
    if (this.isMobileView) {
      const bottomSheetRef = this._bottomSheet.open(BottomDialogComponent, {
        data: { title: 'Hello from Parent', index: 0 },
        disableClose: true,
      });

      // Get data when bottom sheet is closed
      bottomSheetRef.afterDismissed().subscribe((result) => {
        if (result) {
          this.bottomSheetAfterClose(result, row, index);
        } else {
          
        }
      });
    } else {
      // Construct the button's unique ID
      const buttonId = `menu-trigger-${index}`;
      // Find the button element
      const button = document.querySelector(`#${buttonId}`) as HTMLElement;
      // Programmatically click the button
      if (button) {
        button.click();
        
      } else {
        console.error(`Button with ID ${buttonId} not found.`);
      }
    }
  }


  fullscreenIconState: { [key: number]: boolean } = {};

  toggleFullscreenState(index: number): void {
    // If the clicked row is already active, toggle its state
    if (this.fullscreenIconState[index]) {
      this.fullscreenIconState[index] = false;
      this.fullscreenIconIndex = null;
    } else {
      // Reset all states to false
      this.fullscreenIconIndex = index;
      Object.keys(this.fullscreenIconState).forEach((key) => {
        this.fullscreenIconState[+key] = false;
      });

      // Set the clicked row to true
      this.fullscreenIconState[index] = true;

    }


  }

  selectUnselectAllEvent(action: any) {
    if (action == 'SelectAll') {
      this.dataSortList.splice(0, 1);
      this.dataSortList.splice(0, 0, { icon: 'select_all', iconColor: '', name: 'Unselect all', nameColor: '' });
      for (let i = 0; i < this.branches.data.length; i++) {
        // this.checkAnySelected('mobile',i);
        this.selection[i] = true;
      }
    } else if (action == 'UnselectAll') {
      this.dataSortList.splice(0, 1);
      this.dataSortList.splice(0, 0, { icon: 'select_all', iconColor: '', name: 'Select all', nameColor: '' });
      for (let i = 0; i < this.branches.data.length; i++) {
        // this.checkAnySelected('mobile',i);
        this.selection[i] = false;
      }
    } else if (action == 'Unselect') {
      this.dataSortList.splice(0, 1);
      this.dataSortList.splice(0, 0, { icon: 'select_all', iconColor: '', name: 'Select all', nameColor: '' });
    } else if (action == 'Select') {
      this.dataSortList.splice(0, 1);
      this.dataSortList.splice(0, 0, { icon: 'select_all', iconColor: '', name: 'Select all', nameColor: '' });
    }
  }
  takeAction(button: any) {
    if (button.name == 'Select all') {
      this.selectUnselectAllEvent('SelectAll');
    } else if (button.name == 'Unselect all') {
      this.selectUnselectAllEvent('UnselectAll');
    }
    else if (button.name == 'Sort by') {
      const bottomSheetRef = this._bottomSheet.open(BottomDialogComponent, {
        data: { title: 'Hello from Parent', index: 1 },
        disableClose: true,
      });

      // Get data when bottom sheet is closed
      bottomSheetRef.afterDismissed().subscribe((result) => {
        if (result) {
          
          if (!result.status) {

            this.getAllBranchData({ searchParam: null, dropdown: false, page: this.currentPage, size: this.pageSize, sortBy: result.data.sortBy, sortDir: result.data.sortDir });
          }
        } else {
          
        }
      });
    }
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
    
    this.masterService.saveBranch(row).subscribe((resp: any) => {
      
      if (resp.status == "SUCCESS") {
        // this.goBack('YES')
        // history.back();
        this.getAllBranchData({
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

  onHover(index: number, isHovering: boolean) {
    if (!this.isAnyCheckboxSelected) {
      if (isHovering) {
        this.hoveredIndexes.add(index); // Add hovered index
      } else {
        this.hoveredIndexes.delete(index); // Remove when not hovered
      }
    }
  }

  checkAnySelected(action: any, index: number) {
    if (action === 'mobile') {
      this.selection[index] = !this.selection[index]; // Toggle the selection at the given index
    } else {
      this.isAnyCheckboxSelected = this.selection.some((value, i) => i === index ? value : false);
    }

    if (this.branches.data.length == this.selection.filter(value => value === true).length) {
      this.selectUnselectAllEvent('Select');
    } else {
      this.selectUnselectAllEvent('Unselect');
    }
  }

  mobileMenuSidebarOpen(event: Event, className: string) {
    const hasClass = (event.target as HTMLInputElement).classList.contains(
      className
    );
    localStorage.setItem('isMobileSidebar', 'true');
    if (hasClass) {
      this.renderer.removeClass(this.document.body, className);
    } else {

      this.renderer.addClass(this.document.body, className);
    }
  }
}
