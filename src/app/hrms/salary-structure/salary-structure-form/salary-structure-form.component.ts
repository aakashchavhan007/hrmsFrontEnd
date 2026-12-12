import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { forkJoin, catchError, of } from 'rxjs';

@Component({
  selector: 'app-salary-structure-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './salary-structure-form.component.html',
  styleUrl: './salary-structure-form.component.scss'
})
export class SalaryStructureFormComponent implements OnInit {
  form!: FormGroup;
  state: any;
  allEmployees: any[] = [];
  filteredEmployees: any[] = [];
  employeeSearch: string = '';
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;
  errorMessage: string = '';
  capPfWageAt15k: boolean = true;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = this.currentUser?.roles || [];
    this.isAdminOrSuperAdmin = roles.includes('ADMIN') || roles.includes('SUP-ADMIN');

    this.state = history.state || { action: 'add', title: 'Add Salary Structure', row: {} };

    this.form = this.fb.group({
      id: [null],
      userId: [null, Validators.required],
      basicPay: [0, [Validators.required, Validators.min(0)]],
      
      // Allowances
      hra: [0, [Validators.min(0)]],
      da: [0, [Validators.min(0)]],
      medicalAllowance: [0, [Validators.min(0)]],
      travelAllowance: [0, [Validators.min(0)]],
      specialAllowance: [0, [Validators.min(0)]],
      otherAllowance: [0, [Validators.min(0)]],

      // Deductions
      pf: [0, [Validators.min(0)]],
      esi: [0, [Validators.min(0)]],
      professionalTax: [0, [Validators.min(0)]],
      tds: [0, [Validators.min(0)]],
      otherDeduction: [0, [Validators.min(0)]],
      
      activeFlag: ['Y']
    });

    this.form.get('userId')?.valueChanges.subscribe(userId => {
      if (userId && this.state.action !== 'edit') {
        this.fetchBasicPay(userId);
      }
    });

    this.loadAllEmployees();

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.loadSalaryStructure(this.state.row.id);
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

        // 1. Prioritize Employee Master (mst_employee)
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
              organizationId: emp.organizationId,
              basicPay: emp.basicPay || 0
            });
          }
        });

        // 2. Also include staff, admins, branch managers if not already in employee master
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
              organizationId: s.organizationId,
              basicPay: 0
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
              organizationId: m.organizationId,
              basicPay: 0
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
                organizationId: a.organizationId,
                basicPay: 0
              });
            }
          });
        }

        // If user is BRANCH HEAD or branch-restricted non-admin, filter by branchId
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

        this.filteredEmployees = [...this.allEmployees];
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }


  loadSalaryStructure(id: any) {
    this.commonService.startLoader();
    this.masterService.getSalaryStructureById(id).subscribe({
      next: (res: any) => {
        if (res) {
          this.form.patchValue(res);
          this.form.get('userId')?.disable(); // Lock user in edit mode
        }
        this.commonService.stopLoader();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
        // Fallback to row state if API fails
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

  getEmployeeLabel(userId: any): string {
    const emp = this.allEmployees.find(e => e.id === userId);
    return emp ? `${emp.name} (${emp.roleName})` : '';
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
        const payload = this.form.getRawValue();
        
        this.masterService.saveSalaryStructure(payload).subscribe({
          next: (res: any) => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Salary structure saved successfully!");
            this.router.navigate(['/hrms/salary-structure-list']);
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save salary structure.");
          }
        });
      }
    });
  }

  goBack() {
    this.router.navigate(['/hrms/salary-structure-list']);
  }

  fetchBasicPay(userId: any) {
    const matched = this.allEmployees.find(e => e.id === userId || e.userId === userId);
    if (matched && matched.basicPay) {
      this.form.get('basicPay')?.setValue(Number(matched.basicPay));
    }
    this.masterService.getBasicPayByUserId(userId).subscribe({
      next: (res: any) => {
        if (res !== null && res !== undefined && res !== '') {
          this.form.get('basicPay')?.setValue(Number(res));
        }
      },
      error: (err) => {
        console.error('Error fetching basic pay:', err);
      }
    });
  }

  get totalAllowancesPreview(): number {
    const v = this.form?.getRawValue() || {};
    return (
      Number(v.hra || 0) +
      Number(v.da || 0) +
      Number(v.medicalAllowance || 0) +
      Number(v.travelAllowance || 0) +
      Number(v.specialAllowance || 0) +
      Number(v.otherAllowance || 0)
    );
  }

  get monthlyGrossPreview(): number {
    return Number(this.form?.get('basicPay')?.value || 0) + this.totalAllowancesPreview;
  }

  get totalDeductionsPreview(): number {
    const v = this.form?.getRawValue() || {};
    return (
      Number(v.pf || 0) +
      Number(v.esi || 0) +
      Number(v.professionalTax || 0) +
      Number(v.tds || 0) +
      Number(v.otherDeduction || 0)
    );
  }

  get monthlyNetPreview(): number {
    return Math.max(0, this.monthlyGrossPreview - this.totalDeductionsPreview);
  }

  get employerPfPreview(): number {
    const empPf = Number(this.form?.get('pf')?.value || 0);
    return empPf > 0 ? empPf : 0;
  }

  get employerEsiPreview(): number {
    const empEsi = Number(this.form?.get('esi')?.value || 0);
    return empEsi > 0 ? Math.round(this.monthlyGrossPreview * 0.0325) : 0;
  }

  get monthlyCtcPreview(): number {
    return this.monthlyGrossPreview + this.employerPfPreview + this.employerEsiPreview;
  }

  autoCalculateStatutory(): void {
    const basic = Number(this.form.get('basicPay')?.value || 0);
    if (basic <= 0) {
      this.masterService.showError('Enter Basic Pay first to calculate statutory deductions.');
      return;
    }

    const gross = this.monthlyGrossPreview;

    // 1. Employee PF: 12% of Basic (optionally capped at Rs. 15,000 wage ceiling = Rs. 1,800)
    const pfBase = this.capPfWageAt15k ? Math.min(basic, 15000) : basic;
    const pf = Math.round(pfBase * 0.12);

    // 2. ESI: 0.75% of Gross when monthly gross <= Rs. 21,000
    const esi = gross <= 21000 ? Math.ceil(gross * 0.0075) : 0;

    // 3. Professional Tax (Maharashtra standard slab)
    let pt = 0;
    if (gross > 10000) {
      pt = 200;
    } else if (gross > 7500) {
      pt = 175;
    }

    // 4. Monthly TDS (FY New Regime estimate with Rs. 75,000 standard deduction & 12L rebate)
    const annualGross = gross * 12;
    const taxable = Math.max(0, annualGross - 75000);
    let annualTax = 0;
    if (taxable > 1200000) {
      if (taxable > 400000) annualTax += Math.min(taxable - 400000, 400000) * 0.05;
      if (taxable > 800000) annualTax += Math.min(taxable - 800000, 400000) * 0.10;
      if (taxable > 1200000) annualTax += Math.min(taxable - 1200000, 400000) * 0.15;
      if (taxable > 1600000) annualTax += Math.min(taxable - 1600000, 400000) * 0.20;
      if (taxable > 2000000) annualTax += Math.min(taxable - 2000000, 400000) * 0.25;
      if (taxable > 2400000) annualTax += (taxable - 2400000) * 0.30;
      if (annualTax > taxable - 1200000) {
        annualTax = taxable - 1200000;
      }
      annualTax = annualTax * 1.04;
    }
    const tds = Math.round(annualTax / 12);

    this.form.patchValue({
      pf,
      esi,
      professionalTax: pt,
      tds,
    });
    this.masterService.showSuccess('Statutory PF, ESI, PT, and TDS calculated! Review or adjust as needed.');
  }

}
