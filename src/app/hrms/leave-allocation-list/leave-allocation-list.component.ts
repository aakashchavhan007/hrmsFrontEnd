import { Component, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { Subject, debounceTime } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-leave-allocation-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-allocation-list.component.html',
  styleUrl: './leave-allocation-list.component.scss',
})
export class LeaveAllocationListComponent implements OnInit {
  moduleData = new MatTableDataSource<any>();
  pageSizeOptions: number[] = [10, 25, 100];
  totalRows = 0;
  pageSize = 10;
  currentPage = 0;
  contentLoaded = false;
  searchTerm = '';

  columns = [
    { key: 'srNo', label: 'Sr.No.', width: '60px' },
    { key: 'employeeId', label: 'Employee Id' },
    { key: 'employeeName', label: 'Employee' },
    { key: 'branchName', label: 'Branch' },
    { key: 'roleName', label: 'Designation' },
    { key: 'year', label: 'Year' },
    { key: 'actions', label: 'Actions', width: '120px' },
  ];

  private searchSubject = new Subject<string>();

  constructor(
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService,
  ) {
    this.searchSubject.pipe(debounceTime(500)).subscribe((filterValue) => {
      this.searchTerm = filterValue;
      this.currentPage = 0;
      this.getTableData({
        searchParam: filterValue,
        page: this.currentPage,
        size: this.pageSize,
        sortBy: 'id',
        sortDir: 'asc',
      });
    });
  }

  ngOnInit() {
    this.getTableData({
      searchParam: '',
      page: 0,
      size: 10,
      sortBy: 'id',
      sortDir: 'asc',
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.searchSubject.next(filterValue.trim());
  }

  getTableData(paramData: any): void {
    this.commonService.startLoader();
    const apiParams = {
      pageNo: paramData.page !== undefined ? paramData.page : 0,
      pageSize: paramData.size !== undefined ? paramData.size : 10,
      sortBy: paramData.sortBy || 'id',
      sortDir: paramData.sortDir || 'asc',
      searchParam: paramData.searchParam || '',
    };

    this.masterService.getAllLeaveAllocations(apiParams).subscribe({
      next: (res) => {
        if (res && res.mstLeaveAllocationDtoList) {
          this.moduleData.data = res.mstLeaveAllocationDtoList || [];
          this.totalRows = res?.totalElements || 0;
        } else if (res && res.content) {
          this.moduleData.data = res.content || [];
          this.totalRows = res?.totalElements || 0;
        } else {
          this.moduleData.data = [];
          this.totalRows = 0;
        }
        this.contentLoaded = true;
      },
      error: (err) => {
        console.error(err);
        this.contentLoaded = true;
      },
      complete: () => {
        this.commonService.stopLoader();
      },
    });
  }

  pageChanged(event: PageEvent) {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.getTableData({
      searchParam: this.searchTerm,
      page: this.currentPage,
      size: this.pageSize,
      sortBy: 'id',
      sortDir: 'asc',
    });
  }

  onToggleActive(row: any, checked: boolean) {
    const targetFlag = checked ? 'Y' : 'N';
    const message = checked
      ? ALERT_MESSAGES.CONFIRM_ACTIVE
      : ALERT_MESSAGES.CONFIRM_INACTIVE;

    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService
          .activeInactiveLeaveAllocation(row.id, targetFlag)
          .subscribe({
            next: (resp: any) => {
              this.commonService.stopLoader();
              this.masterService.showSuccess('Status updated successfully.');
              this.getTableData({
                searchParam: this.searchTerm,
                page: this.currentPage,
                size: this.pageSize,
                sortBy: 'id',
                sortDir: 'asc',
              });
            },
            error: (err: any) => {
              this.commonService.stopLoader();
              console.error(err);
              this.masterService.showError('Failed to update status.');
              this.getTableData({
                searchParam: this.searchTerm,
                page: this.currentPage,
                size: this.pageSize,
                sortBy: 'id',
                sortDir: 'asc',
              });
            },
          });
      } else {
        this.getTableData({
          searchParam: this.searchTerm,
          page: this.currentPage,
          size: this.pageSize,
          sortBy: 'id',
          sortDir: 'asc',
        });
      }
    });
  }

  navigateToAddEdit(row?: any) {
    if (row) {
      this.router.navigate(['/hrms/leave-allocation-form'], { state: { row } });
    } else {
      this.router.navigate(['/hrms/leave-allocation-form']);
    }
  }
}
