import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, Observable, Subject, catchError, of } from 'rxjs';
import moment from 'moment';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';

@Component({
  selector: 'app-leave-application-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-application-form.component.html',
  styleUrl: './leave-application-form.component.scss'
})
export class LeaveApplicationFormComponent implements OnInit {
  form!: FormGroup;
  isEditMode = false;
  stateData: any;

  employeesList: any[] = [];
  filteredEmployees: any[] = [];
  allocationsTable: any[] = [];
  showAllLeaves = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private masterService: MasterServiceService,
    private commonService: CommonService
  ) {
    const navigation = this.router.getCurrentNavigation();
    this.stateData = navigation?.extras?.state?.['row'];
    this.isEditMode = !!this.stateData;
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      id: [null],
      userId: [null, [Validators.required]],
      employeeId: [{ value: '', disabled: true }],
      firstName: [{ value: '', disabled: true }],
      middleName: [{ value: '', disabled: true }],
      lastName: [{ value: '', disabled: true }],
      department: [{ value: '', disabled: true }],
      designation: [{ value: '', disabled: true }],
      workLocation: [{ value: '', disabled: true }],
      
      // Leave Details
      leaveTypeId: [null, [Validators.required]],
      applFromDate: [null, [Validators.required]],
      applToDate: [null, [Validators.required]],
      totalLeaveDays: [null, [Validators.required, Validators.min(1)]],
      totalAppliedFullPayLeaves: [null],
      holidaysBefore: [0],
      holidaysAfter: [0],
      leaveSubject: ['Leave Application'],
      reason: ['', [Validators.required]],
      leaveAddress: ['', [Validators.required]],
      status: ['APPLICATION_CREATED']
    });

    const currentUserStr = localStorage.getItem('currentUser');
    let currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    if (currentUser) {
      let changed = false;
      if (!currentUser.organizationId) {
        const orgId = this.currentOrgId;
        if (orgId) {
          currentUser.organizationId = orgId;
          changed = true;
        }
      }
      if (!currentUser.branchId) {
        const branchId = this.currentBranchId;
        if (branchId) {
          currentUser.branchId = branchId;
          changed = true;
        }
      }
      if (changed) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
      }
    }

    this.fetchUserProfileAndInitialize();

    // Listen to employee changes to fetch allocations
    this.form.get('userId')?.valueChanges.subscribe(userId => {
      if (userId) {
        this.onEmployeeSelect(userId);
      } else {
        this.allocationsTable = [];
      }
    });

    // Listen to date changes to automatically calculate leaves
    this.form.get('applFromDate')?.valueChanges.subscribe(() => this.calculateTotalDays());
    this.form.get('applToDate')?.valueChanges.subscribe(() => this.calculateTotalDays());
  }

  get currentOrgId(): number | undefined {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    let orgId = currentUser?.organizationId || currentUser?.orgId;
    if (!orgId && currentUser?.organizations && currentUser.organizations.length > 0) {
      orgId = currentUser.organizations[0].id || currentUser.organizations[0].organizationId;
    }
    return orgId ? Number(orgId) : undefined;
  }

  get currentBranchId(): number | undefined {
    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    let branchId = currentUser?.branchId;
    if (!branchId && currentUser?.branches && currentUser.branches.length > 0) {
      branchId = currentUser.branches[0].id || currentUser.branches[0].branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  getEmployeeOrgId(emp: any): number | undefined {
    let orgId = emp.organizationId || emp.orgId;
    if (!orgId && emp.organizations && emp.organizations.length > 0) {
      orgId = emp.organizations[0].id || emp.organizations[0].organizationId;
    }
    if (!orgId && emp.organization) {
      orgId = emp.organization.id || emp.organization.organizationId;
    }
    return orgId ? Number(orgId) : undefined;
  }

  getEmployeeBranchId(emp: any): number | undefined {
    let branchId = emp.branchId;
    if (!branchId && emp.branches && emp.branches.length > 0) {
      branchId = emp.branches[0].id || emp.branches[0].branchId;
    }
    if (!branchId && emp.branch) {
      branchId = emp.branch.id || emp.branch.branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  fetchUserProfileAndInitialize() {
    const currentUserStr = localStorage.getItem('currentUser');
    let currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    const orgId = this.currentOrgId;
    if (orgId) {
      this.loadEmployeesAndInitialize();
      return;
    }

    const userId = currentUser?.id;
    const roles = currentUser?.roles || [];
    const role = roles[0];

    if (!userId || !role) {
      this.loadEmployeesAndInitialize();
      return;
    }

    let obs$;
    if (role === 'STAFF') obs$ = this.masterService.getStaffById(userId);
    else if (role === 'ADMIN') obs$ = this.masterService.getAdminById(userId);
    else if (role === 'SUP-ADMIN') obs$ = this.masterService.getSuperAdminById(userId);
    else if (role === 'Doctor' || role === 'DOCTOR') obs$ = this.masterService.getByDoctorId(userId);
    else if (role === 'BRANCH-MANAGER' || role === 'BRANCH-HEAD') obs$ = this.masterService.getBranchHeadById(userId);

    if (obs$) {
      obs$.pipe(catchError(err => {
        console.error('Failed to fetch user profile', err);
        return of(null);
      })).subscribe((res: any) => {
        if (res) {
          const merged = { ...currentUser };
          Object.keys(res).forEach(key => {
            if (res[key] !== null && res[key] !== undefined) {
              merged[key] = res[key];
            }
          });
          currentUser = merged;
          localStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        this.loadEmployeesAndInitialize();
      });
    } else {
      this.loadEmployeesAndInitialize();
    }
  }

  loadEmployeesAndInitialize() {
    this.commonService.startLoader();

    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const upperRoles = (currentUser?.roles || []).map((r: string) => String(r).toUpperCase());
    const isSupAdmin = upperRoles.some((r: string) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
    const isAdmin = upperRoles.includes('ADMIN');
    const isAdminOrSupAdmin = isSupAdmin || isAdmin;
    const isBranchHead = !isAdminOrSupAdmin && upperRoles.some((r: string) => ['BRANCH-HEAD', 'BRANCH-MANAGER'].includes(r));

    const orgId = !isSupAdmin ? this.currentOrgId : undefined;
    const branchId = isBranchHead ? this.currentBranchId : undefined;

    const listParams: any = {
      pageNo: 0,
      pageSize: 10000,
      page: 0,
      size: 10000,
      ...(orgId ? { organizationId: orgId } : {}),
      ...(branchId ? { branchId } : {})
    };

    const empMaster$ = this.masterService.getAllEmployee({ ...listParams, dropdown: true, activeFlag: 'Y' }).pipe(catchError(() => of([])));
    const staff$ = this.masterService.getStaffList(listParams).pipe(catchError(() => of([])));
    const doctors$ = this.masterService.getDoctorList(listParams).pipe(catchError(() => of([])));
    const admins$ = this.masterService.getAllAdmin(listParams).pipe(catchError(() => of([])));
    const managers$ = this.masterService.getAllBranchManager(listParams).pipe(catchError(() => of([])));

    forkJoin([empMaster$, staff$, doctors$, admins$, managers$]).subscribe({
      next: ([empRes, staffRes, doctorsRes, adminsRes, managersRes]: any[]) => {
        const empMaster = (empRes?.content || (Array.isArray(empRes) ? empRes : [])).map((x: any) => ({
          ...x,
          roleName: x.designationName || 'Employee',
          designationId: x.designationId || 202
        }));
        const staff = (staffRes?.content || (Array.isArray(staffRes) ? staffRes : [])).map((x: any) => ({ ...x, roleName: 'Staff', designationId: 202 }));
        const doctors = (doctorsRes?.content || (Array.isArray(doctorsRes) ? doctorsRes : [])).map((x: any) => ({ ...x, roleName: 'Doctor', designationId: 201 }));
        const admins = (adminsRes?.content || (Array.isArray(adminsRes) ? adminsRes : [])).map((x: any) => ({ ...x, roleName: 'Admin', designationId: 203 }));
        const managers = (managersRes?.content || (Array.isArray(managersRes) ? managersRes : [])).map((x: any) => ({ ...x, roleName: 'Branch Head', designationId: 204 }));

        const mergedRaw = [...empMaster, ...staff, ...managers, ...admins, ...doctors];
        const seenIds = new Set<string>();
        let combined: any[] = [];
        for (const item of mergedRaw) {
          const idVal = item.userId || item.id;
          if (!idVal) continue;
          const key = String(idVal);
          if (!seenIds.has(key)) {
            seenIds.add(key);
            combined.push(item);
          }
        }

        // Scope list: SUP-ADMIN -> all; ADMIN -> org scope; BRANCH-HEAD -> branch scope; EMPLOYEE -> self only
        if (isSupAdmin) {
          // No org/branch filter: Super Admin sees all employees
        } else if (isAdmin) {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return !empOrgId || String(empOrgId) === String(orgId);
            });
          }
        } else if (isBranchHead) {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return !empOrgId || String(empOrgId) === String(orgId);
            });
          }
          if (branchId) {
            combined = combined.filter((emp: any) => {
              const empBranchId = this.getEmployeeBranchId(emp);
              return empBranchId === null || empBranchId === undefined || String(empBranchId) === String(branchId);
            });
          }
        } else if (currentUser) {
          const selfId = String(currentUser.id);
          combined = combined.filter((emp: any) => String(emp.userId || emp.id) === selfId);

          if (combined.length === 0) {
            combined = [{
              id: currentUser.id,
              userId: currentUser.id,
              firstName: currentUser.firstName || '',
              middleName: currentUser.middleName || '',
              lastName: currentUser.lastName || '',
              fullName: currentUser.fullName || '',
              departmentName: currentUser.departmentName || '',
              branchName: currentUser.branchName || 'Admin',
              roleName: currentUser.designationName || upperRoles[0] || 'Employee',
              designationId: currentUser.designationId || 202,
              email: currentUser.email || currentUser.username
            }];
          }
        }

        this.employeesList = combined.map(emp => {
          const idVal = Number(emp.userId || emp.id);
          const nameVal = emp.fullName || emp.name || `${emp.firstName || ''} ${emp.middleName || ''} ${emp.lastName || ''}`.replace(/\s+/g, ' ').trim();
          return {
            id: idVal,
            name: `${idVal} - ${nameVal}`,
            firstName: emp.firstName,
            middleName: emp.middleName,
            lastName: emp.lastName,
            branchName: emp.departmentName || emp.branchName || 'Admin',
            designation: emp.designationName || emp.roleName || 'Staff',
            designationId: emp.designationId || 202,
            workLocation: emp.branchName || emp.organizationName || 'Head Office',
            email: emp.email
          };
        });

        this.filteredEmployees = [...this.employeesList];

        // When employee logs in (not SUP-ADMIN, ADMIN, or BRANCH-HEAD), default-select their own name and lock selector
        if (!isAdminOrSupAdmin && !isBranchHead && currentUser) {
          const selfEmpId = this.employeesList[0]?.id ?? Number(currentUser.id);
          if (!this.isEditMode) {
            this.form.get('userId')?.setValue(selfEmpId);
          }
          this.form.get('userId')?.disable();
        }

        if (this.isEditMode && this.stateData) {
          this.loadEditData(this.stateData.id);
        }
      },
      error: (err) => {
        console.error(err);
      },
      complete: () => {
        this.commonService.stopLoader();
      }
    });
  }

  onEmployeeSelect(userId: number) {
    const emp = this.employeesList.find(e => Number(e.id) === Number(userId));
    if (emp) {
      this.form.patchValue({
        employeeId: emp.id,
        firstName: emp.firstName,
        middleName: emp.middleName || '-',
        lastName: emp.lastName,
        department: emp.branchName,
        designation: emp.designation,
        workLocation: emp.workLocation
      }, { emitEvent: false });
    }

    // Call details by user ID endpoint to get allocations
    this.masterService.getLeaveDetailsByUserId(userId).subscribe({
      next: (res: any) => {
        this.allocationsTable = res?.leaveAllocations || [];
      },
      error: (err) => console.error(err)
    });
  }

  loadEditData(id: number) {
    this.commonService.startLoader();
    this.masterService.getEmployeeLeaveLedgerById(id).subscribe({
      next: (res: any) => {
        this.form.patchValue({
          id: res.id,
          userId: res.userId,
          leaveTypeId: res.leaveTypeId,
          applFromDate: res.applFromDate ? new Date(res.applFromDate) : null,
          applToDate: res.applToDate ? new Date(res.applToDate) : null,
          totalLeaveDays: res.totalLeaveDays,
          totalAppliedFullPayLeaves: res.totalLeaveDays,
          leaveSubject: res.leaveSubject || 'Leave Application',
          reason: res.reason,
          leaveAddress: res.leaveAddress || '',
          status: res.status
        });
        
        // Find other info from backend view/dto or details
        if (res.userId) {
          this.onEmployeeSelect(res.userId);
        }
      },
      error: (err) => console.error(err),
      complete: () => this.commonService.stopLoader()
    });
  }

  calculateTotalDays() {
    const fromDate = this.form.get('applFromDate')?.value;
    const toDate = this.form.get('applToDate')?.value;

    if (fromDate && toDate) {
      const from = moment(fromDate);
      const to = moment(toDate);
      if (to.isSameOrAfter(from)) {
        const days = to.diff(from, 'days') + 1;
        this.form.get('totalLeaveDays')?.setValue(days, { emitEvent: false });
        this.form.get('totalAppliedFullPayLeaves')?.setValue(days, { emitEvent: false });
      } else {
        this.form.get('totalLeaveDays')?.setValue(null, { emitEvent: false });
        this.form.get('totalAppliedFullPayLeaves')?.setValue(null, { emitEvent: false });
      }
    }
  }

  toggleLeavesTable() {
    this.showAllLeaves = !this.showAllLeaves;
  }

  get displayedAllocations() {
    if (this.showAllLeaves || this.allocationsTable.length <= 1) {
      return this.allocationsTable;
    }
    // Collapse: only show the row matching selected leave type or the first row
    const selectedTypeId = this.form.get('leaveTypeId')?.value;
    if (selectedTypeId) {
      const matchingRow = this.allocationsTable.find(row => row.leaveTypeId === selectedTypeId);
      if (matchingRow) {
        return [matchingRow];
      }
    }
    return [this.allocationsTable[0]];
  }

  get totalCarryForward() {
    return this.allocationsTable.reduce((sum, item) => sum + (Number(item.pendingLeaves) || 0), 0);
  }

  get totalCredit() {
    return this.allocationsTable.reduce((sum, item) => sum + (Number(item.creditLeaves) || 0), 0);
  }

  get totalAllocated() {
    return this.allocationsTable.reduce((sum, item) => sum + (Number(item.totalAllocated) || 0), 0);
  }

  get totalUsed() {
    return this.allocationsTable.reduce((sum, item) => sum + (Number(item.usedLeaves) || 0), 0);
  }

  get totalBalance() {
    return this.allocationsTable.reduce((sum, item) => sum + (Number(item.unUsedLeaves) || 0), 0);
  }

  onSave() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const rawValue = this.form.getRawValue();
    const selectedEmp = this.employeesList.find(e => e.id === rawValue.userId);

    // Format dates to YYYY-MM-DDT00:00:00
    const fromDateFormatted = rawValue.applFromDate ? moment(rawValue.applFromDate).format('YYYY-MM-DDTHH:mm:ss') : null;
    const toDateFormatted = rawValue.applToDate ? moment(rawValue.applToDate).format('YYYY-MM-DDTHH:mm:ss') : null;

    // Check if employee has sufficient leave balance
    const selectedAllocation = this.allocationsTable.find(row => row.leaveTypeId === rawValue.leaveTypeId);
    if (selectedAllocation) {
      const balance = Number(selectedAllocation.unUsedLeaves) || 0;
      if (rawValue.totalLeaveDays > balance) {
        this.masterService.showError("Applied leave days exceed available leave balance.");
        return;
      }
    }

    const payload = {
      id: rawValue.id,
      userId: rawValue.userId,
      leaveSubject: rawValue.leaveSubject || 'Leave Application',
      reason: rawValue.reason,
      totalLeaveDays: rawValue.totalLeaveDays,
      status: rawValue.status || 'APPLICATION_CREATED',
      designationId: selectedEmp?.designationId || 202,
      leaveTypeId: rawValue.leaveTypeId,
      applFromDate: fromDateFormatted,
      applToDate: toDateFormatted,
      leaveAddress: rawValue.leaveAddress
    };

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.saveEmployeeLeaveLedger(payload).subscribe({
          next: (respStr: string) => {
            this.commonService.stopLoader();
            try {
              const resp = JSON.parse(respStr);
              if (resp.status && resp.status.toLowerCase() === 'failed') {
                this.masterService.showError(resp.message || "Failed to save Leave Application");
              } else {
                this.masterService.showSuccess("Leave Application saved successfully");
                this.router.navigate(['/hrms/leave-application-list']);
              }
            } catch (e) {
              // Fallback if not string JSON
              this.masterService.showSuccess("Leave Application saved successfully");
              this.router.navigate(['/hrms/leave-application-list']);
            }
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save Leave Application");
          }
        });
      }
    });
  }

  onBack() {
    this.router.navigate(['/hrms/leave-application-list']);
  }
}
