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

@Component({
  selector: 'app-category-master',
  imports: [SharedModule],
  templateUrl: './category-master.component.html',
  styleUrl: './category-master.component.scss'
})
export class CategoryMasterComponent {

  currentSort: { [key: string]: 'asc' | 'desc' } = {};
  selection: boolean[] = [];

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('menuTriggerButton', { static: false }) menuTriggerButton!: ElementRef;
  @ViewChild('searchBox') searchBox!: ElementRef;
  menuButtonList: any = [{ icon: 'create', iconColor: '#012969', name: 'Edit', nameColor: '' }]
  isMobileView = false;
  addEditUrlPath: any = "/masters/category-master-form";
  goInDetailsUrl: any = "/masters/category-master-form";
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm: any = ''
  columns = [
    { key: 'index', label: 'Sr No.', sortable: true, css: "fw-semibold", align: "center" },
    { key: 'categoryName', label: 'Category Name', sortable: true, css: "sortable-header" },
    { key: 'activeFlag', label: 'Active Flag', sortable: true, css: "sortable-header", width: "80px" },
    { key: 'actions', label: 'Actions', sortable: false, css: "text-center", width: "80px" }
  ];

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService,
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      this.getTableData({ searchParam: filterValue, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
    });
  }

  sortingDirectionFlaf: boolean = false;
  sortBy(column: string) {
    const isAsc = !this.currentSort[column] || this.currentSort[column] === 'desc';
    this.currentSort[column] = isAsc ? 'asc' : 'desc';
    this.sortingDirectionFlaf = !isAsc;

    this.getTableData({
      searchParam: this.searchTerm,
      page: 0,
      size: 10,
      sortBy: column,
      sortDir: this.currentSort[column]
    });
  }

  private searchSubject = new Subject<string>();
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.searchSubject.next(filterValue);
  }

  ngOnInit() {
    this.commonService.startLoader();
    this.checkScreenSize();
    this.getTableData({ searchParam: null, page: 0, size: 10, sortBy: 'id', sortDir: 'asc' });
  }

  @HostListener('window:resize', [])
  onResize(): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    this.isMobileView = window.innerWidth < 768;
  }

  getTableData(paramData: any): void {
    this.masterService.getAllCategoryMaster(paramData).subscribe(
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
    this.getTableData({ searchParam: this.searchTerm, page: this.currentPage, size: this.pageSize, sortBy: 'id', sortDir: 'asc' });
  }

  actionTaken(row: any, action: any) {
    if (action.name == 'Edit') {
      const data = { action: 'edit', title: "Edit Category Master", row: row }
      this.router.navigateByUrl(this.addEditUrlPath, { state: data });
    }
  }

  addNew() {
    const data = { action: 'add', title: "Add Category Master", row: {} }
    this.router.navigateByUrl(this.addEditUrlPath, { state: data });
  }

  onToggleActive(row: any, checked: boolean) {
    const message = checked ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;
    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        row.activeFlag = checked ? 'Y' : 'N';
        this.updateActiveFlag(row);
      }
    });
  }

  updateActiveFlag(row: any) {
    this.masterService.saveCategoryMaster(row).subscribe((resp: any) => {
      if (resp.status == "success") {
        this.getTableData({ searchParam: this.searchTerm, page: this.currentPage, size: this.pageSize, sortBy: 'id', sortDir: 'asc' });
      }
    });
  }
}
