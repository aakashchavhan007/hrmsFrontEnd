import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { forkJoin, catchError, of } from 'rxjs';
import { DeductSalaryDialogComponent } from './deduct-salary-dialog/deduct-salary-dialog.component';
import moment from 'moment';

@Component({
  selector: 'app-advance-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './advance-list.component.html',
  styleUrl: '../attendance/attendance.component.scss' // Reuses list/filters styling
})
export class AdvanceListComponent implements OnInit {
  departmentsList: any[] = [];
  selectedDepartmentId: number | null = null;
  searchTerm: string = '';

  advancesList: any[] = [];
  filteredAdvances: any[] = [];
  allEmployees: any[] = [];
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;
  contentLoaded: boolean = false;

  expandedAdvanceId: number | null = null;
  deductionHistory: any[] = [];
  loadingHistory: boolean = false;

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = this.currentUser?.roles || [];
    this.isAdminOrSuperAdmin = roles.includes('ADMIN') || roles.includes('SUP-ADMIN');

    if (this.currentUser?.branchId) {
      this.selectedDepartmentId = this.currentUser.branchId;
    } else {
      this.selectedDepartmentId = null;
    }

    this.loadDropdowns();
  }

  loadDropdowns() {
    this.commonService.startLoader();
    this.masterService.getAllBranch({ pageNo: 0, pageSize: 1000 }).subscribe({
      next: (res: any) => {
        const allBranches = res.mstBranchDtoList || res.content || res || [];
        if (this.isAdminOrSuperAdmin) {
          this.departmentsList = allBranches;
        } else {
          this.departmentsList = allBranches.filter((b: any) => b.id === this.currentUser?.branchId);
        }
        this.loadAllEmployees();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  get currentBranchId(): number | undefined {
    let branchId = this.currentUser?.branchId;
    if (!branchId && this.currentUser?.branches && this.currentUser.branches.length > 0) {
      branchId = this.currentUser.branches[0].id || this.currentUser.branches[0].branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  loadAllEmployees() {
    const roles = this.currentUser?.roles || [];
    const isBranchHead = roles.includes('BRANCH-HEAD') || roles.includes('BRANCH-MANAGER');
    const branchId = this.currentBranchId;

    const empMaster$ = this.masterService.getAllEmployee({ pageNo: 0, pageSize: 10000, activeFlag: 'Y' }).pipe(catchError(() => of([])));
    const staff$ = this.masterService.getStaffList({ pageNo: 0, pageSize: 10000 }).pipe(catchError(() => of([])));
    const admins$ = this.masterService.getAllAdmin({ pageNo: 0, pageSize: 10000 }).pipe(catchError(() => of([])));
    const managers$ = this.masterService.getAllBranchManager({ pageNo: 0, pageSize: 10000 }).pipe(catchError(() => of([])));

    forkJoin([empMaster$, staff$, admins$, managers$]).subscribe({
      next: ([empRes, staffRes, adminsRes, managersRes]: any[]) => {
        const empList = empRes?.content || (Array.isArray(empRes) ? empRes : []);
        const staffList = staffRes?.content || (Array.isArray(staffRes) ? staffRes : []);
        const adminList = adminsRes?.content || (Array.isArray(adminsRes) ? adminsRes : []);
        const managerList = managersRes?.content || (Array.isArray(managersRes) ? managersRes : []);

        const seenIds = new Set<string>();
        const mappedEmployees: any[] = [];

        // 1. Employee Master (mst_employee)
        empList.forEach((emp: any) => {
          const idVal = emp.userId || emp.id;
          const key = String(idVal);
          if (!seenIds.has(key)) {
            seenIds.add(key);
            const nameVal = emp.fullName || `${emp.firstName || ''} ${emp.middleName || ''} ${emp.lastName || ''}`.replace(/\s+/g, ' ').trim();
            mappedEmployees.push({
              id: idVal,
              userId: idVal,
              name: nameVal,
              roleName: emp.designationName || 'Employee',
              designationName: emp.designationName || '',
              branchId: emp.branchId,
              organizationId: emp.organizationId
            });
          }
        });

        // 2. Staff, Admins, Branch Managers (NO DOCTORS)
        staffList.forEach((s: any) => {
          const idVal = s.userId || s.id;
          const key = String(idVal);
          if (!seenIds.has(key)) {
            seenIds.add(key);
            const nameVal = s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim();
            mappedEmployees.push({
              id: idVal,
              userId: idVal,
              name: nameVal,
              roleName: 'Staff',
              designationName: 'Staff',
              branchId: s.branchId,
              organizationId: s.organizationId
            });
          }
        });

        managerList.forEach((m: any) => {
          const idVal = m.userId || m.id;
          const key = String(idVal);
          if (!seenIds.has(key)) {
            seenIds.add(key);
            const nameVal = m.name || `${m.firstName || ''} ${m.lastName || ''}`.trim();
            mappedEmployees.push({
              id: idVal,
              userId: idVal,
              name: nameVal,
              roleName: 'Branch Head',
              designationName: 'Branch Head',
              branchId: m.branchId,
              organizationId: m.organizationId
            });
          }
        });

        if (this.isAdminOrSuperAdmin) {
          adminList.forEach((a: any) => {
            const idVal = a.userId || a.id;
            const key = String(idVal);
            if (!seenIds.has(key)) {
              seenIds.add(key);
              const nameVal = a.name || `${a.firstName || ''} ${a.lastName || ''}`.trim();
              mappedEmployees.push({
                id: idVal,
                userId: idVal,
                name: nameVal,
                roleName: 'Admin',
                designationName: 'Admin',
                branchId: a.branchId,
                organizationId: a.organizationId
              });
            }
          });
        }

        if (isBranchHead || (!this.isAdminOrSuperAdmin && branchId)) {
          const targetBranch = branchId || this.currentUser?.branchId;
          if (targetBranch) {
            this.allEmployees = mappedEmployees.filter(emp => !emp.branchId || String(emp.branchId) === String(targetBranch));
          } else {
            this.allEmployees = mappedEmployees;
          }
        } else {
          this.allEmployees = mappedEmployees;
        }

        this.loadAdvances();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }


  loadAdvances() {
    this.commonService.startLoader();
    this.masterService.getAllEmployeeAdvance().subscribe({
      next: (res: any) => {
        const list = res || [];
        this.advancesList = list.map((adv: any) => {
          const emp = this.allEmployees.find(e => e.id === adv.userId);
          return {
            ...adv,
            employeeName: emp ? emp.name : 'Unknown Employee',
            roleName: emp ? emp.roleName : 'User',
            branchId: emp ? emp.branchId : null
          };
        });

        this.applyFilter();
        this.commonService.stopLoader();
        this.contentLoaded = true;

        // If history is open for any row, refresh it too
        if (this.expandedAdvanceId !== null) {
          this.refreshHistory(this.expandedAdvanceId);
        }
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
        this.contentLoaded = true;
      }
    });
  }

  applyFilter() {
    let result = [...this.advancesList];

    // Filter by branch
    if (this.selectedDepartmentId) {
      result = result.filter(row => row.branchId == this.selectedDepartmentId);
    }

    // Filter by search query (name, role, status, ID)
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const search = this.searchTerm.toLowerCase().trim();
      result = result.filter(row => {
        const nameMatch = row.employeeName ? row.employeeName.toLowerCase().includes(search) : false;
        const idMatch = row.userId ? String(row.userId).includes(search) : false;
        const roleMatch = row.roleName ? row.roleName.toLowerCase().includes(search) : false;
        const statusMatch = row.status ? row.status.toLowerCase().includes(search) : false;
        return nameMatch || idMatch || roleMatch || statusMatch;
      });
    }

    this.filteredAdvances = result;
  }

  onToggleActive(row: any, checked: boolean) {
    const message = checked ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;
    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        this.masterService.activeInactiveEmployeeAdvance(row.id).subscribe({
          next: () => {
            this.masterService.showSuccess("Advance status updated successfully.");
            this.loadAdvances();
          },
          error: (err) => {
            console.error(err);
            this.masterService.showError("Failed to update advance status.");
            row.activeFlag = checked ? 'N' : 'Y';
          }
        });
      } else {
        row.activeFlag = checked ? 'N' : 'Y';
      }
    });
  }

  addNew() {
    this.router.navigate(['/hrms/advance-form'], {
      state: { action: 'add', title: 'Add Advance Record', row: {} }
    });
  }

  editRow(row: any) {
    this.router.navigate(['/hrms/advance-form'], {
      state: { action: 'edit', title: 'Edit Advance Record', row }
    });
  }

  openDeductDialog(row: any) {
    const dialogRef = this.dialog.open(DeductSalaryDialogComponent, {
      width: '450px',
      data: row
    });
    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        this.loadAdvances();
      }
    });
  }

  toggleHistory(row: any) {
    if (this.expandedAdvanceId === row.id) {
      this.expandedAdvanceId = null;
      this.deductionHistory = [];
    } else {
      this.expandedAdvanceId = row.id;
      this.refreshHistory(row.id);
    }
  }

  refreshHistory(advanceId: number) {
    this.loadingHistory = true;
    this.masterService.getEmployeeAdvanceDeductionByAdvance(advanceId).subscribe({
      next: (res: any) => {
        this.deductionHistory = res || [];
        this.loadingHistory = false;
      },
      error: (err) => {
        console.error(err);
        this.loadingHistory = false;
      }
    });
  }

  formatYearMonth(ym: number): string {
    if (!ym) return '';
    const str = String(ym);
    if (str.length === 6) {
      const year = str.substring(0, 4);
      const month = str.substring(4, 6);
      return moment(`${year}-${month}-01`, 'YYYY-MM-DD').format('MMMM YYYY');
    }
    return str;
  }
}
