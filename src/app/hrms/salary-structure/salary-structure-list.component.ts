import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { forkJoin, catchError, of } from 'rxjs';

@Component({
  selector: 'app-salary-structure-list',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './salary-structure-list.component.html',
  styleUrl: '../attendance/attendance.component.scss' // Reuse attendance styles for table & filters card
})
export class SalaryStructureListComponent implements OnInit {
  departmentsList: any[] = [];
  selectedDepartmentId: number | null = null;
  searchTerm: string = '';

  salaryStructures: any[] = [];
  filteredStructures: any[] = [];
  allEmployees: any[] = [];
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;
  contentLoaded: boolean = false;

  constructor(
    private router: Router,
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

        this.loadSalaryStructures();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }


  loadSalaryStructures() {
    this.commonService.startLoader();
    this.masterService.getAllSalaryStructure().subscribe({
      next: (res: any) => {
        const list = res || [];
        this.salaryStructures = list.map((struct: any) => {
          const emp = this.allEmployees.find(e => e.id === struct.userId);
          const hra = struct.hra || 0;
          const da = struct.da || 0;
          const med = struct.medicalAllowance || 0;
          const trav = struct.travelAllowance || 0;
          const spec = struct.specialAllowance || 0;
          const othAllow = struct.otherAllowance || 0;

          const pf = struct.pf || 0;
          const esi = struct.esi || 0;
          const pt = struct.professionalTax || 0;
          const tds = struct.tds || 0;
          const othDed = struct.otherDeduction || 0;

          const totalAllowances = Number(hra) + Number(da) + Number(med) + Number(trav) + Number(spec) + Number(othAllow);
          const totalDeductions = Number(pf) + Number(esi) + Number(pt) + Number(tds) + Number(othDed);
          const basic = struct.basicPay || 0;
          const netPay = Number(basic) + totalAllowances - totalDeductions;

          return {
            ...struct,
            employeeName: emp ? emp.name : 'Unknown Employee',
            roleName: emp ? emp.roleName : 'User',
            branchId: emp ? emp.branchId : null,
            totalAllowances,
            totalDeductions,
            netPay
          };
        });
        
        this.applyFilter();
        this.commonService.stopLoader();
        this.contentLoaded = true;
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
        this.contentLoaded = true;
      }
    });
  }

  applyFilter() {
    let result = [...this.salaryStructures];

    // Filter by branch
    if (this.selectedDepartmentId) {
      result = result.filter(row => row.branchId == this.selectedDepartmentId);
    }

    // Filter by search query (name, role, or ID)
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const search = this.searchTerm.toLowerCase().trim();
      result = result.filter(row => {
        const nameMatch = row.employeeName ? row.employeeName.toLowerCase().includes(search) : false;
        const idMatch = row.userId ? String(row.userId).includes(search) : false;
        const roleMatch = row.roleName ? row.roleName.toLowerCase().includes(search) : false;
        return nameMatch || idMatch || roleMatch;
      });
    }

    this.filteredStructures = result;
  }

  onToggleActive(row: any, checked: boolean) {
    const message = checked ? ALERT_MESSAGES.CONFIRM_ACTIVE : ALERT_MESSAGES.CONFIRM_INACTIVE;
    this.commonService.passParameter(message).then((confirmed) => {
      if (confirmed) {
        this.masterService.activeInactiveSalaryStructure(row.id).subscribe({
          next: () => {
            this.masterService.showSuccess("Salary structure status updated successfully.");
            this.loadSalaryStructures();
          },
          error: (err) => {
            console.error(err);
            this.masterService.showError("Failed to update status.");
            row.activeFlag = checked ? 'N' : 'Y';
          }
        });
      } else {
        row.activeFlag = checked ? 'N' : 'Y';
      }
    });
  }

  addNew() {
    this.router.navigate(['/hrms/salary-structure-form'], {
      state: { action: 'add', title: 'Add Salary Structure', row: {} }
    });
  }

  editRow(row: any) {
    this.router.navigate(['/hrms/salary-structure-form'], {
      state: { action: 'edit', title: 'Edit Salary Structure', row }
    });
  }
}
