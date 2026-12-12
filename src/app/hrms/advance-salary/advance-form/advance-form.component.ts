import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { forkJoin, catchError, of } from 'rxjs';
import moment from 'moment';

@Component({
  selector: 'app-advance-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './advance-form.component.html',
  styleUrl: './advance-form.component.scss'
})
export class AdvanceFormComponent implements OnInit {
  form!: FormGroup;
  state: any;
  allEmployees: any[] = [];
  filteredEmployees: any[] = [];
  employeeSearch: string = '';
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = (this.currentUser?.roles || []).map((r: string) => String(r).toUpperCase());
    this.isAdminOrSuperAdmin = roles.some((r: string) => ['ADMIN', 'SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));

    this.state = history.state || { action: 'add', title: 'Record Advance', row: {} };

    this.form = this.fb.group({
      id: [null],
      userId: [null, Validators.required],
      advanceDate: [moment().format('YYYY-MM-DD'), Validators.required],
      advanceAmount: [null, [Validators.required, Validators.min(1)]],
      reason: ['', Validators.required],
      remarks: [''],
      status: ['Pending'],
      recoveredAmount: [0],
      balanceAmount: [0],
      activeFlag: ['Y']
    });

    this.loadAllEmployees();

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.loadAdvanceDetails(this.state.row.id);
    }
  }

  get currentBranchId(): number | undefined {
    let branchId = this.currentUser?.branchId;
    if (!branchId && this.currentUser?.branches && this.currentUser.branches.length > 0) {
      branchId = this.currentUser.branches[0].id || this.currentUser.branches[0].branchId;
    }
    return branchId ? Number(branchId) : undefined;
  }

  loadAllEmployees() {
    this.commonService.startLoader();

    const roles = this.currentUser?.roles || [];
    const isBranchHead = roles.includes('BRANCH-HEAD') || roles.includes('BRANCH-MANAGER');

    // If user is Branch Head and branchId is not yet in currentUser, fetch it
    if (isBranchHead && !this.currentBranchId && this.currentUser?.id) {
      this.masterService.getBranchHeadById(this.currentUser.id).pipe(catchError(() => of(null))).subscribe((profile: any) => {
        if (profile && profile.branchId) {
          this.currentUser.branchId = profile.branchId;
          localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        }
        this.executeFetchEmployees();
      });
    } else {
      this.executeFetchEmployees();
    }
  }

  executeFetchEmployees() {
    const roles = this.currentUser?.roles || [];
    const isBranchHead = roles.includes('BRANCH-HEAD') || roles.includes('BRANCH-MANAGER');
    const branchId = this.currentBranchId;

    const empMaster$ = this.masterService.getAllEmployee({ pageNo: 0, pageSize: 10000, page: 0, size: 10000, dropdown: true, activeFlag: 'Y' }).pipe(catchError(() => of([])));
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

        const upperRoles = (this.currentUser?.roles || []).map((r: string) => String(r).toUpperCase());
        const isSupAdmin = upperRoles.some((r: string) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));

        // Scope list: SUP-ADMIN -> all; ADMIN -> organization; BRANCH-HEAD -> branch; EMPLOYEE -> self only
        if (isSupAdmin) {
          this.allEmployees = mappedEmployees;
        } else if (this.isAdminOrSuperAdmin) {
          const orgId = this.currentUser?.organizationId;
          this.allEmployees = orgId
            ? mappedEmployees.filter(emp => !emp.organizationId || String(emp.organizationId) === String(orgId))
            : mappedEmployees;
        } else if (isBranchHead && branchId) {
          const targetBranch = branchId || this.currentUser?.branchId;
          this.allEmployees = targetBranch
            ? mappedEmployees.filter(emp => !emp.branchId || String(emp.branchId) === String(targetBranch))
            : mappedEmployees;
        } else if (this.currentUser) {
          const selfId = String(this.currentUser.id);
          let selfList = mappedEmployees.filter(emp => String(emp.userId || emp.id) === selfId);
          if (selfList.length === 0) {
            const nameVal = this.currentUser.fullName || `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.username;
            selfList = [{
              id: Number(this.currentUser.id),
              userId: Number(this.currentUser.id),
              name: nameVal,
              roleName: this.currentUser.designationName || upperRoles[0] || 'Employee',
              designationName: this.currentUser.designationName || '',
              branchId: this.currentUser.branchId,
              organizationId: this.currentUser.organizationId
            }];
          }
          this.allEmployees = selfList;
          if (this.state.action !== 'edit') {
            this.form.get('userId')?.setValue(this.allEmployees[0].id);
          }
          this.form.get('userId')?.disable();
        } else {
          this.allEmployees = mappedEmployees;
        }

        this.filteredEmployees = [...this.allEmployees];
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }


  loadAdvanceDetails(id: any) {
    this.commonService.startLoader();
    this.masterService.getEmployeeAdvanceById(id).subscribe({
      next: (res: any) => {
        if (res) {
          this.form.patchValue(res);
          this.form.get('userId')?.disable(); // Lock selection on edit
        }
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
        // fallback
        if (this.state.row) {
          this.form.patchValue(this.state.row);
          this.form.get('userId')?.disable();
        }
      }
    });
  }

  filterEmployees() {
    const search = this.employeeSearch.toLowerCase();
    this.filteredEmployees = this.allEmployees.filter(emp =>
      emp.name.toLowerCase().includes(search) ||
      String(emp.id).includes(search) ||
      emp.roleName.toLowerCase().includes(search)
    );
  }

  save() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.masterService.showError("Please fill all required fields correctly.");
      return;
    }

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        
        // Calculate status and balance
        const amt = Number(this.form.get('advanceAmount')?.value || 0);
        const rec = Number(this.form.get('recoveredAmount')?.value || 0);
        const bal = amt - rec;
        
        this.form.get('balanceAmount')?.setValue(bal);
        
        let status = 'Pending';
        if (rec > 0) {
          status = bal <= 0 ? 'Recovered' : 'Partial';
        }
        this.form.get('status')?.setValue(status);

        const payload = this.form.getRawValue();

        this.masterService.saveEmployeeAdvance(payload).subscribe({
          next: () => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Employee advance record saved successfully!");
            this.router.navigate(['/hrms/advance-list']);
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save employee advance.");
          }
        });
      }
    });
  }

  goBack() {
    this.router.navigate(['/hrms/advance-list']);
  }
}
