import { Component, OnInit } from '@angular/core';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { TableExportUtil } from 'app/shared/tableExportUtil';
import moment from 'moment';
import { forkJoin, catchError, of } from 'rxjs';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-salary-dashboard',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './salary-dashboard.component.html',
  styleUrl: './salary-dashboard.component.scss'
})
export class SalaryDashboardComponent implements OnInit {
  isSuperAdmin: boolean = false;
  organizationsList: any[] = [];
  selectedOrganizationId: number | null = null;
  allBranches: any[] = [];

  departmentsList: any[] = [];
  selectedDepartmentId: number | null = null;
  selectedMonth: number = moment().month() + 1;
  selectedYear: number = moment().year();
  selectedProcessStatus: string = 'all';

  monthsList = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ];

  yearsList = [2024, 2025, 2026, 2027, 2028];

  salaryData: any[] = [];
  filteredSalaryData: any[] = [];
  allEmployees: any[] = [];
  currentUser: any;
  isAdminOrSuperAdmin: boolean = false;
  contentLoaded: boolean = false;

  constructor(
    private commonService: CommonService,
    private masterService: MasterServiceService
  ) {}

  ngOnInit() {
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (this.currentUser) {
      let changed = false;
      if (!this.currentUser.organizationId) {
        const orgId = this.currentOrgId;
        if (orgId) {
          this.currentUser.organizationId = orgId;
          changed = true;
        }
      }
      if (!this.currentUser.branchId) {
        const branchId = this.currentBranchId;
        if (branchId) {
          this.currentUser.branchId = branchId;
          changed = true;
        }
      }
      if (changed) {
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
      }
    }

    const roles = this.currentUser?.roles || [];
    this.isAdminOrSuperAdmin = roles.includes('ADMIN') || roles.includes('SUP-ADMIN');
    this.isSuperAdmin = roles.includes('SUP-ADMIN');

    if (this.currentBranchId) {
      this.selectedDepartmentId = this.currentBranchId;
    } else {
      this.selectedDepartmentId = null;
    }

    this.loadAllAdvances();
    this.loadDropdowns();
  }

  get currentOrgId(): number | undefined {
    let orgId = this.currentUser?.organizationId || this.currentUser?.orgId;
    if (!orgId && this.currentUser?.organizations && this.currentUser.organizations.length > 0) {
      orgId = this.currentUser.organizations[0].id || this.currentUser.organizations[0].organizationId;
    }
    return orgId ? Number(orgId) : undefined;
  }

  get currentBranchId(): number | undefined {
    let branchId = this.currentUser?.branchId;
    if (!branchId && this.currentUser?.branches && this.currentUser.branches.length > 0) {
      branchId = this.currentUser.branches[0].id || this.currentUser.branches[0].branchId;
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

  loadDropdowns() {
    this.commonService.startLoader();
    const branchesObs$ = this.masterService.getAllBranch({ pageNo: 0, pageSize: 1000 }).pipe(catchError(() => of([])));
    const orgsObs$ = this.isSuperAdmin
      ? this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).pipe(catchError(() => of([])))
      : of([]);

    forkJoin([branchesObs$, orgsObs$]).subscribe({
      next: ([branchesRes, orgsRes]: any[]) => {
        const allBranches = branchesRes?.mstBranchDtoList || branchesRes?.content || branchesRes || [];
        this.allBranches = allBranches;

        if (this.isSuperAdmin) {
          this.organizationsList = orgsRes?.content || orgsRes || [];
          this.departmentsList = allBranches;
        } else {
          const orgId = this.currentOrgId;
          if (this.isAdminOrSuperAdmin) {
            if (orgId) {
              this.departmentsList = allBranches.filter((b: any) => b.organizationId && String(b.organizationId) === String(orgId));
            } else {
              this.departmentsList = allBranches;
            }
          } else {
            this.departmentsList = allBranches.filter((b: any) => b.id && String(b.id) === String(this.currentBranchId));
          }
        }
        this.loadAllEmployees();
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  onOrganizationChange() {
    if (this.selectedOrganizationId) {
      this.departmentsList = this.allBranches.filter(
        (b: any) => b.organizationId && String(b.organizationId) === String(this.selectedOrganizationId)
      );
      if (this.selectedDepartmentId && !this.departmentsList.some(b => b.id === this.selectedDepartmentId)) {
        this.selectedDepartmentId = null;
      }
    } else {
      this.departmentsList = this.allBranches;
    }
  }

  onBranchChange() {
    this.loadAllEmployees();
  }

  loadAllEmployees() {
    if (this.isSuperAdmin) {
      const orgId = this.selectedOrganizationId || 0;
      const branchId = this.selectedDepartmentId || 0;
      this.masterService.getUsersByOrgAndBranch(orgId, branchId).subscribe({
        next: (users: any[]) => {
          this.allEmployees = (users || []).map(emp => {
            const idVal = emp.id;
            const nameVal = emp.name || `${emp.firstName || ''} ${emp.middleName || ''} ${emp.lastName || ''}`.replace(/\s+/g, ' ').trim();
            return {
              id: idVal,
              name: nameVal,
              branchId: emp.branchId || this.getEmployeeBranchId(emp)
            };
          });
          this.onQuerySalary(false);
        },
        error: (err) => {
          console.error(err);
          this.commonService.stopLoader();
        }
      });
      return;
    }

    const orgId = this.currentOrgId;
    const branchId = this.currentBranchId;

    const fetchParams: any = { pageNo: 0, pageSize: 10000 };
    if (orgId) {
      fetchParams.organizationId = orgId;
    }
    if (!this.isAdminOrSuperAdmin && branchId) {
      fetchParams.branchId = branchId;
    }

    const staff$ = this.masterService.getStaffList(fetchParams).pipe(catchError(() => of([])));
    const doctors$ = this.masterService.getDoctorList(fetchParams).pipe(catchError(() => of([])));
    const admins$ = this.masterService.getAllAdmin(fetchParams).pipe(catchError(() => of([])));
    const managers$ = this.masterService.getAllBranchManager(fetchParams).pipe(catchError(() => of([])));

    forkJoin([staff$, doctors$, admins$, managers$]).subscribe({
      next: ([staffRes, doctorsRes, adminsRes, managersRes]: any[]) => {
        const staff = (staffRes?.content || staffRes || []).map((x: any) => ({ ...x, designation: 'Staff', designationId: 202 }));
        const doctors = (doctorsRes?.content || doctorsRes || []).map((x: any) => ({ ...x, designation: 'Doctor', designationId: 201 }));
        const admins = (adminsRes?.content || adminsRes || []).map((x: any) => ({ ...x, designation: 'Admin', designationId: 203 }));
        const managers = (managersRes?.content || managersRes || []).map((x: any) => ({ ...x, designation: 'Branch Head', designationId: 204 }));

        let combined = [...staff, ...doctors, ...admins, ...managers];

        // Filter based on roles, organization, and branch
        if (this.isAdminOrSuperAdmin) {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return empOrgId && String(empOrgId) === String(orgId);
            });
          }
        } else {
          if (orgId) {
            combined = combined.filter((emp: any) => {
              const empOrgId = this.getEmployeeOrgId(emp);
              return empOrgId && String(empOrgId) === String(orgId);
            });
          }
          if (branchId) {
            combined = combined.filter((emp: any) => {
              const empBranchId = this.getEmployeeBranchId(emp);
              return empBranchId && String(empBranchId) === String(branchId);
            });
          }
        }

        this.allEmployees = combined.map(emp => {
          const idVal = emp.userId || emp.id;
          const nameVal = emp.name || `${emp.firstName || ''} ${emp.middleName || ''} ${emp.lastName || ''}`.replace(/\s+/g, ' ').trim();
          return {
            id: idVal,
            name: nameVal,
            branchId: this.getEmployeeBranchId(emp)
          };
        });

        this.onQuerySalary(false);
      },
      error: (err) => {
        console.error(err);
        this.commonService.stopLoader();
      }
    });
  }

  onQuerySalary(fetchEmployees: boolean = false) {
    if (this.isSuperAdmin && fetchEmployees) {
      this.loadAllEmployees();
      return;
    }

    this.commonService.startLoader();
    const orgId = this.selectedOrganizationId || this.currentOrgId || 0;
    if (!orgId && !this.isSuperAdmin) {
      console.warn('Cannot query salary: organizationId is undefined.');
      this.commonService.stopLoader();
      return;
    }
    const yearMonth = this.selectedYear * 100 + Number(this.selectedMonth);

    let statusParam: string | undefined = undefined;
    if (this.selectedProcessStatus === 'unprocessed') {
      statusParam = 'UNPROCESSED';
    } else if (this.selectedProcessStatus === 'processed') {
      statusParam = 'PAID';
    }

    const branchId = this.selectedDepartmentId;

    this.masterService.getSalaryDashboard(orgId, yearMonth, statusParam, branchId).subscribe({
      next: (res: any) => {
        const list = res || [];
        this.salaryData = list.map((row: any) => {
          const isSalaryProcessed = this.selectedProcessStatus === 'processed' ? true : 
                                    this.selectedProcessStatus === 'unprocessed' ? false :
                                    (row.finalNetSalary !== null && row.finalNetSalary !== undefined);
          const advBal = row.advanceBalance !== null && row.advanceBalance !== undefined ? Number(row.advanceBalance) : 0;
          let advDed = row.advanceDeduction !== null && row.advanceDeduction !== undefined ? Number(row.advanceDeduction) : 0;
          if (advDed > advBal) {
            advDed = advBal;
          }
          const netSal = row.netSalary !== null && row.netSalary !== undefined ? Number(row.netSalary) : 0;
          const attendanceDed = row.attendanceDeduction !== null && row.attendanceDeduction !== undefined ? Number(row.attendanceDeduction) : 0;
          const empAllowance = row.employeeTotalAllowance !== null && row.employeeTotalAllowance !== undefined ? Number(row.employeeTotalAllowance) : 0;
          const empDeduction = row.employeeTotalDeduction !== null && row.employeeTotalDeduction !== undefined ? Number(row.employeeTotalDeduction) : 0;
          const totDeduction = row.totalDeduction !== null && row.totalDeduction !== undefined ? Number(row.totalDeduction) : (empDeduction + advDed + Number(row.rejectedExpenseAmount || 0));
          
          return {
            ...row,
            deduction: attendanceDed,
            employeeTotalAllowance: empAllowance,
            employeeTotalDeduction: empDeduction,
            totalDeduction: totDeduction,
            originalAdvanceDeduction: advDed,
            advanceDeduction: advDed,
            isSalaryProcessed: isSalaryProcessed,
            finalNetSalary: row.finalNetSalary !== null && row.finalNetSalary !== undefined ? Number(row.finalNetSalary) : (netSal - advDed)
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

  searchTerm: string = '';

  applyFilter() {
    let result = [...this.salaryData];

    // Filter by branch
    if (this.selectedDepartmentId) {
      result = result.filter(row => {
        const emp = this.allEmployees.find(e => e.id === row.userId);
        const empBranchId = emp ? emp.branchId : undefined;
        return empBranchId === undefined || empBranchId === null || empBranchId == this.selectedDepartmentId;
      });
    }

    // Filter by process status
    if (this.selectedProcessStatus === 'processed') {
      result = result.filter(row => row.isSalaryProcessed);
    } else if (this.selectedProcessStatus === 'unprocessed') {
      result = result.filter(row => !row.isSalaryProcessed);
    }

    // Filter by search query
    if (this.searchTerm && this.searchTerm.trim() !== '') {
      const search = this.searchTerm.toLowerCase().trim();
      result = result.filter(row => {
        const nameMatch = row.employeeName ? row.employeeName.toLowerCase().includes(search) : false;
        const idMatch = row.userId ? String(row.userId).includes(search) : false;
        const roleMatch = row.roleName ? row.roleName.toLowerCase().includes(search) : false;
        return nameMatch || idMatch || roleMatch;
      });
    }

    this.filteredSalaryData = result;
  }

  get totalBasicPay(): number {
    return this.filteredSalaryData.reduce((sum, row) => sum + (row.basicPay ? Number(row.basicPay) : 0), 0);
  }

  get totalFinalNetSalary(): number {
    return this.filteredSalaryData.reduce((sum, row) => sum + (row.finalNetSalary !== undefined && row.finalNetSalary !== null ? Number(row.finalNetSalary) : (row.netSalary ? Number(row.netSalary) : 0)), 0);
  }

  allAdvances: any[] = [];

  loadAllAdvances() {
    this.masterService.getAllEmployeeAdvance().subscribe({
      next: (res: any) => {
        this.allAdvances = res || [];
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  onAdvanceDeductionChange(row: any) {
    if (row.advanceDeduction < 0) {
      row.advanceDeduction = 0;
    }
    const maxDeduct = row.advanceBalance || 0;
    if (row.advanceDeduction > maxDeduct) {
      row.advanceDeduction = maxDeduct;
    }
    row.finalNetSalary = row.netSalary - row.advanceDeduction;
    row.totalDeduction = Number(row.employeeTotalDeduction || 0) + Number(row.advanceDeduction || 0) + Number(row.rejectedExpenseAmount || 0);
  }

  saveRowDeduction(row: any) {
    const activeAdvance = this.allAdvances.find(adv => adv.userId === row.userId && adv.balanceAmount > 0 && adv.status !== 'Recovered');
    if (!activeAdvance) {
      this.masterService.showError("No active pending advance found for this employee.");
      return;
    }

    if (row.advanceDeduction > activeAdvance.balanceAmount) {
      this.masterService.showError(`Deduction exceeds outstanding balance of ₹${activeAdvance.balanceAmount}.`);
      return;
    }

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        const payload = {
          advanceId: activeAdvance.id,
          userId: row.userId,
          deductionAmount: row.advanceDeduction,
          yearMonth: this.selectedYear * 100 + Number(this.selectedMonth),
          remarks: "Recovered during salary generation"
        };

        this.masterService.saveEmployeeAdvanceDeduction(payload).subscribe({
          next: () => {
            this.masterService.showSuccess("Advance deduction processed successfully.");
            this.loadAllAdvances();
            this.onQuerySalary();
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save deduction recovery.");
          }
        });
      }
    });
  }

  processSalary() {
    if (!this.selectedDepartmentId) {
      this.masterService.showError("Please select a Branch first.");
      return;
    }

    if (this.filteredSalaryData.length === 0) {
      this.masterService.showError("No employee data available to process.");
      return;
    }

    const orgId = this.currentOrgId || 1;
    const yearMonth = this.selectedYear * 100 + Number(this.selectedMonth);

    Swal.fire({
      title: 'Are you sure?',
      html: `
        <div style="font-family: 'Outfit', sans-serif; text-align: left; padding: 5px;">
          <p style="margin-bottom: 15px; color: #475569; font-size: 14px;">
            Are you sure you want to process the salary for the selected branch, month, and year?
          </p>
          <div style="display: flex; align-items: center; gap: 10px; margin-top: 15px; padding: 12px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0;">
            <input type="checkbox" id="confirmCheckbox" style="width: 18px; height: 18px; cursor: pointer; accent-color: #3b82f6;">
            <label for="confirmCheckbox" style="cursor: pointer; font-weight: 500; color: #0f172a; margin-bottom: 0; user-select: none; font-size: 13.5px;">
              I confirm that I have verified all the salary details.
            </label>
          </div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Final Submit',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#ef4444',
      didOpen: () => {
        const confirmButton = Swal.getConfirmButton();
        if (confirmButton) {
          confirmButton.setAttribute('disabled', 'true');
          confirmButton.style.opacity = '0.5';
          confirmButton.style.cursor = 'not-allowed';
        }
        const checkbox = document.getElementById('confirmCheckbox') as HTMLInputElement;
        if (checkbox) {
          checkbox.addEventListener('change', (event: any) => {
            if (confirmButton) {
              if (event.target.checked) {
                confirmButton.removeAttribute('disabled');
                confirmButton.style.opacity = '1';
                confirmButton.style.cursor = 'pointer';
              } else {
                confirmButton.setAttribute('disabled', 'true');
                confirmButton.style.opacity = '0.5';
                confirmButton.style.cursor = 'not-allowed';
              }
            }
          });
        }
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.commonService.startLoader();
        
        const employeesPayload = this.filteredSalaryData.map(row => ({
          userId: row.userId,
          advanceDeduction: Number(row.advanceDeduction || 0)
        }));

        const payload = {
          organizationId: orgId,
          branchId: this.selectedDepartmentId,
          yearMonth: yearMonth,
          employees: employeesPayload
        };

        this.masterService.processSalary(payload).subscribe({
          next: (res: any) => {
            this.commonService.stopLoader();
            this.onQuerySalary();

            const skippedListHtml = res.skippedEmployees && res.skippedEmployees.length > 0
              ? `<div style="text-align: left; margin-top: 10px; font-size: 13px; max-height: 120px; overflow-y: auto; background: #f8fafc; padding: 10px; border-radius: 6px; border: 1px solid #e2e8f0;">
                   <strong style="color: #475569;">Skipped Details:</strong>
                   <ul style="margin: 5px 0 0 15px; padding: 0; color: #64748b;">
                     ${res.skippedEmployees.map((emp: string) => `<li>${emp}</li>`).join('')}
                   </ul>
                 </div>`
              : '';

            Swal.fire({
              icon: 'success',
              title: res.message || 'Salary Process Completed',
              html: `
                <div style="font-family: 'Outfit', sans-serif; font-size: 14px;">
                  <p style="margin-bottom: 8px;"><strong>Processed Count:</strong> <span style="color: #16a34a; font-weight: bold;">${res.processedCount || 0}</span></p>
                  <p style="margin-bottom: 8px;"><strong>Skipped Count:</strong> <span style="color: #ea580c; font-weight: bold;">${res.skippedCount || 0}</span></p>
                  ${skippedListHtml}
                </div>
              `,
              confirmButtonText: 'OK',
              confirmButtonColor: '#3b82f6'
            });
          },
          error: (err) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError(err.error?.message || "Failed to process salary.");
          }
        });
      }
    });
  }

  exportExcel() {
    if (this.filteredSalaryData.length === 0) {
      this.masterService.showError("No data available to export.");
      return;
    }

    const reportData = this.filteredSalaryData.map((row, index) => ({
      'Sr. No.': index + 1,
      'Employee Name': row.employeeName,
      'Role': row.roleName,
      'Basic Pay': row.basicPay,
      'Allowance': row.employeeTotalAllowance || 0,
      'Present Days': row.present,
      'Absent Days': row.absent,
      'Leave Days': row.leave,
      'Week Off Days': row.weekOff,
      'Total Days': row.totalDays,
      'Gross Salary': row.grossSalary,
      'Deduction': row.deduction,
      'Employee Deduction': row.employeeTotalDeduction || 0,
      'Expense': row.rejectedExpenseAmount || 0,
      'Net Salary': row.netSalary,
      'Pending Advance': row.advanceBalance || 0,
      'Advance Deduction': row.advanceDeduction || 0,
      'Total Deduction': row.totalDeduction || 0,
      'Final Net Salary': row.finalNetSalary || row.netSalary
    }));

    const formattedMonth = String(this.selectedMonth).padStart(2, '0');
    TableExportUtil.exportToExcel(reportData, `Salary_Dashboard_${this.selectedYear}${formattedMonth}`);
    this.masterService.showSuccess("Salary dashboard exported successfully!");
  }  printSalarySlip(row: any) {
    this.commonService.startLoader();
    const yearMonth = this.selectedYear * 100 + Number(this.selectedMonth);

    this.masterService.getEmployeeSalarySlip(row.userId, yearMonth, 'pdf').subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        if (res && res.status === 'SUCCESS' && res.base64Data) {
          const base64Data = res.base64Data;
          const fileName = res.fileName || `employee_salary_slip_${row.userId}_${yearMonth}.pdf`;

          const link = document.createElement('a');
          link.href = base64Data;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          this.masterService.showSuccess("Salary slip downloaded successfully.");
        } else {
          this.masterService.showError(res?.message || "Failed to download salary slip.");
        }
      },
      error: (err) => {
        this.commonService.stopLoader();
        console.error(err);
        this.masterService.showError(err.error?.message || "Failed to fetch salary slip from server.");
      }
    });
  }
}
