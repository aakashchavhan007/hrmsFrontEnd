import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, Observable } from 'rxjs';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-leave-allocation-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-allocation-form.component.html',
  styleUrl: './leave-allocation-form.component.scss'
})
export class LeaveAllocationFormComponent implements OnInit {
  form!: FormGroup;
  isEditMode = false;
  stateData: any;

  currentUser: any;
  isBranchHead = false;
  isAdminOrSuperAdmin = false;
  departmentsList: any[] = [];
  designationsList: { value: number; label: string }[] = [];
  employeesList: any[] = [];
  filteredEmployees: any[] = [];
  yearsList = ['2024', '2025', '2026', '2027', '2028'];

  allocationsTable: any[] = [];

  totalPending = 0;
  totalCredit = 0;
  totalAllocated = 0;
  totalUsed = 0;
  totalUnused = 0;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private masterService: MasterServiceService,
    private commonService: CommonService
  ) {
    const navigation = this.router.getCurrentNavigation();
    this.stateData = navigation?.extras?.state?.['row'];
    this.isEditMode = !!this.stateData;

    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles = this.currentUser?.roles || [];
    this.isBranchHead = roles.includes('BRANCH-HEAD') || roles.includes('BRANCH-MANAGER');
    this.isAdminOrSuperAdmin = roles.includes('ADMIN') || roles.includes('SUP-ADMIN');
  }

  ngOnInit(): void {
    const defaultBranchId = (!this.isAdminOrSuperAdmin && this.currentUser?.branchId) ? this.currentUser.branchId : null;

    this.form = this.fb.group({
      id: [null],
      branchId: [defaultBranchId, [Validators.required]],
      designationId: [null, [Validators.required]],
      userId: [null, [Validators.required]],
      year: ['2026', [Validators.required]]
    });

    this.loadDropdowns();
    this.loadDesignations();

    // Listen to changes to fetch employees dynamically
    this.form.get('branchId')?.valueChanges.subscribe(() => this.onDesignationOrBranchChange());
    this.form.get('designationId')?.valueChanges.subscribe(() => this.onDesignationOrBranchChange());
  }

  loadDesignations() {
    this.masterService.getAllDesignation({ pageNo: 0, pageSize: 1000, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        const list = res?.content || (Array.isArray(res) ? res : []);
        this.designationsList = list.map((d: any) => ({
          value: d.id,
          label: d.designation || d.designationName || `Designation ${d.id}`
        }));
      },
      error: (err) => console.error('Failed to load designations:', err)
    });
  }

  loadDropdowns() {
    this.commonService.startLoader();
    
    // Fetch departments (branches)
    this.masterService.getAllBranch({ pageNo: 0, pageSize: 1000 }).subscribe({
      next: (res: any) => {
        const branches = res.content || res || [];
        this.departmentsList = branches;

        if (this.isBranchHead && !this.form.get('branchId')?.value) {
          const userBranchId = this.currentUser?.branchId || (this.currentUser?.branches?.[0]?.id);
          if (userBranchId) {
            this.form.patchValue({ branchId: Number(userBranchId) });
          }
        }
        
        if (this.isEditMode && this.stateData) {
          this.loadAllocationDetails(this.stateData.id);
        } else {
          this.loadDefaultLeaveTypes();
        }
      },
      error: (err) => console.error(err),
      complete: () => this.commonService.stopLoader()
    });
  }

  onDesignationOrBranchChange(): any {
    const deptId = this.form.get('branchId')?.value;
    const desigId = this.form.get('designationId')?.value;

    const subject = new Subject<any>();

    // Fetch employees from Employee Master
    const params: any = { pageNo: 0, pageSize: 10000, activeFlag: 'Y' };
    if (deptId) params.branchId = deptId;

    this.masterService.getAllEmployee(params).subscribe({
      next: (res: any) => {
        const list = res?.content || (Array.isArray(res) ? res : []);
        let mapped = list.map((item: any) => ({
          userId: item.userId || item.id,
          name: item.fullName || `${item.firstName || ''} ${item.middleName || ''} ${item.lastName || ''}`.replace(/\s+/g, ' ').trim(),
          branchId: item.branchId,
          designationId: item.designationId
        }));

        // Filter by branch if selected
        if (deptId) {
          mapped = mapped.filter((emp: any) => String(emp.branchId) === String(deptId));
        }

        // Filter by designation if selected
        if (desigId) {
          const matchedByDesig = mapped.filter((emp: any) => String(emp.designationId) === String(desigId));
          // If some employees match the designation, show them; otherwise show all of branch
          this.filteredEmployees = matchedByDesig.length > 0 ? matchedByDesig : mapped;
        } else {
          this.filteredEmployees = mapped;
        }

        subject.next(this.filteredEmployees);
        subject.complete();
      },
      error: (err) => {
        console.error('Failed to load employees from Employee Master:', err);
        this.filteredEmployees = [];
        subject.error(err);
      }
    });

    return subject.asObservable();
  }


  loadDefaultLeaveTypes() {
    this.masterService.getAllLeaveTypes({ pageNo: 0, pageSize: 100, sortBy: 'id', sortDir: 'asc' }).subscribe({
      next: (res: any) => {
        const activeLeaveTypes = (res.mstLeaveTypeDtoList || res.content || []).filter((lt: any) => lt.activeFlag === 'Y');
        this.allocationsTable = activeLeaveTypes.map((lt: any) => {
          const row = {
            leaveTypeId: lt.id,
            leaveTypeName: lt.leaveTypeName,
            pendingLeaves: 0,
            creditLeaves: lt.creditLeaves || 0,
            usedLeaves: 0,
            unUsedLeaves: lt.creditLeaves || 0,
            totalAllocated: lt.creditLeaves || 0,
            year: this.form.get('year')?.value || '2026'
          };
          return row;
        });
        this.calculateTotals();
      },
      error: (err) => console.error(err)
    });
  }

  loadAllocationDetails(id: number) {
    this.commonService.startLoader();
    this.masterService.getLeaveAllocationById(id).subscribe({
      next: (res: any) => {
        this.form.patchValue({
          id: res.id,
          designationId: res.designationId,
          year: res.year,
          branchId: res.branchId
        });

        // Trigger loading the employee list and patch userId once completed
        const loadObs = this.onDesignationOrBranchChange();
        if (loadObs) {
          loadObs.subscribe({
            next: () => {
              this.form.patchValue({ userId: res.userId });
            }
          });
        }

        this.allocationsTable = res.leaveAllocations || [];
        this.calculateTotals();
      },
      error: (err) => console.error(err),
      complete: () => this.commonService.stopLoader()
    });
  }

  onRowValueChange(row: any) {
    row.totalAllocated = (Number(row.pendingLeaves) || 0) + (Number(row.creditLeaves) || 0);
    row.unUsedLeaves = row.totalAllocated - (Number(row.usedLeaves) || 0);
    this.calculateTotals();
  }

  calculateTotals() {
    this.totalPending = this.allocationsTable.reduce((sum, item) => sum + (Number(item.pendingLeaves) || 0), 0);
    this.totalCredit = this.allocationsTable.reduce((sum, item) => sum + (Number(item.creditLeaves) || 0), 0);
    this.totalAllocated = this.allocationsTable.reduce((sum, item) => sum + (Number(item.totalAllocated) || 0), 0);
    this.totalUsed = this.allocationsTable.reduce((sum, item) => sum + (Number(item.usedLeaves) || 0), 0);
    this.totalUnused = this.allocationsTable.reduce((sum, item) => sum + (Number(item.unUsedLeaves) || 0), 0);
  }

  onSave() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const rawValue = this.form.getRawValue();
    const payload = {
      id: rawValue.id,
      designationId: rawValue.designationId,
      year: rawValue.year,
      userId: rawValue.userId,
      leaveAllocations: this.allocationsTable.map(item => ({
        ...item,
        year: rawValue.year
      }))
    };

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.saveLeaveAllocation(payload).subscribe({
          next: (resp: any) => {
            this.commonService.stopLoader();
            this.masterService.showSuccess("Leave Allocation saved successfully");
            this.router.navigate(['/hrms/leave-allocation-list']);
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            console.error(err);
            this.masterService.showError("Failed to save Leave Allocation");
          }
        });
      }
    });
  }

  onBack() {
    this.router.navigate(['/hrms/leave-allocation-list']);
  }
}
