import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-employee-master-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './employee-master-form.component.html',
  styleUrl: './employee-master-form.component.scss'
})
export class EmployeeMasterFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  errorMessage = '';
  currentStep = 1;
  totalSteps = 4;

  departments: any[] = [];
  designations: any[] = [];
  reportingManagers: any[] = [];
  editingEmployeeUserId: number | null = null;
  banks: any[] = [];
  branches: any[] = [];
  branchList: any[] = [];
  filteredBranchList: any[] = [];
  branchSearch = '';

  organizationList: any[] = [];
  filteredOrganizationList: any[] = [];
  orgSearch = '';

  allocationTypes = [
    'Permanent',
    'Contractual',
    'Deputation',
    'Daily Wages',
    'Probationary',
    'Temporary'
  ];

  genders = ['Male', 'Female', 'Other'];

  religions = [
    'Hindu',
    'Muslim',
    'Christian',
    'Sikh',
    'Buddhist',
    'Jain',
    'Parsi',
    'Other'
  ];

  castes = ['General', 'OBC', 'SC', 'ST', 'NT', 'VJNT', 'SBC', 'EWS', 'SEBC'];

  bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  yesNoOptions = ['No', 'Yes'];

  accountTypes = ['Savings', 'Salary', 'Current'];

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private employeePortalService: EmployeePortalService
  ) {}

  ngOnInit(): void {
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
    const isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
    const isOrgAdmin = !isSuperAdmin && roles.includes('ADMIN');
    const defaultOrgId = currentUser?.organizationId || null;
    const branchId = currentUser?.branchId || 1;

    this.form = this.fb.group({
      id: [null],
      organizationId: [defaultOrgId, Validators.required],
      branchId: [branchId, Validators.required],
      employeeCode: [''],
      ddoName: [''],

      // Step 1: User Information
      departmentId: [null, Validators.required],
      designationId: [null, Validators.required],
      reportingManagerId: [null],
      ward: [''],
      allocationType: ['', Validators.required],
      firstName: ['', Validators.required],
      middleName: [''],
      lastName: ['', Validators.required],
      gender: ['', Validators.required],
      gpfAccountNo: [''],
      basicPay: [null, [Validators.min(0)]],
      email: ['', [Validators.required, Validators.email]],
      mobileNo: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],

      // Step 2: Employee Details
      firstNameMr: [''],
      middleNameMr: [''],
      lastNameMr: [''],
      religion: [''],
      caste: [''],
      subCaste: [''],
      passportNo: [''],
      drivingLicenceNo: [''],
      panNo: ['', Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i)],
      bloodGroup: [''],
      handicapped: ['No', Validators.required],
      nmmcHouse: ['No'],
      mscitPassingDate: [''],
      gisMember: ['No'],

      // Step 3: Bank Account Details
      bankId: [null, Validators.required],
      bankName: [''],
      bankBranch: ['', Validators.required],
      accountType: ['Salary', Validators.required],
      accountNo: ['', [Validators.required, Validators.pattern(/^[0-9]{9,18}$/)]],
      ifscCode: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/i)]],
      aadhaarNo: ['', [Validators.required, Validators.pattern(/^[0-9]{12}$/)]],

      activeFlag: ['Y']
    });

    if (!isSuperAdmin) {
      this.form.get('organizationId')?.disable({ emitEvent: false });
      if (!isOrgAdmin) {
        this.form.get('branchId')?.disable({ emitEvent: false });
      }
    }

    this.getOrganizationList(defaultOrgId);
    this.loadBanks();

    this.form.get('departmentId')?.valueChanges.subscribe((deptId) => {
      if (deptId) {
        this.loadDesignationsByDepartment(deptId);
      } else {
        this.designations = [];
      }
    });

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.masterService.getEmployeeById(this.state.row.id).subscribe({
        next: (res) => {
          if (res) {
            this.editingEmployeeUserId = res.userId || null;
            this.form.patchValue(res);
            if (res.organizationId) {
              this.loadBranches(res.organizationId, res.branchId);
              this.loadDepartments(res.organizationId);
              this.loadReportingManagers(res.organizationId);
            } else if (res.branchId) {
              this.loadBranches(null, res.branchId);
            }
            if (res.departmentId) {
              this.loadDesignationsByDepartment(res.departmentId);
            }
            if (res.bankId) {
              this.loadBranchesByBank(res.bankId, res.bankBranch);
            }
          }
        },
        error: (err) => {
          console.error(err);
          this.editingEmployeeUserId = this.state.row?.userId || null;
          this.form.patchValue(this.state.row);
          if (this.state.row?.organizationId) {
            this.loadBranches(this.state.row.organizationId, this.state.row.branchId);
            this.loadDepartments(this.state.row.organizationId);
            this.loadReportingManagers(this.state.row.organizationId);
          } else if (this.state.row?.branchId) {
            this.loadBranches(null, this.state.row.branchId);
          }
          if (this.state.row?.departmentId) {
            this.loadDesignationsByDepartment(this.state.row.departmentId);
          }
          if (this.state.row?.bankId) {
            this.loadBranchesByBank(this.state.row.bankId, this.state.row.bankBranch);
          }
        }
      });
    }
  }

  getOrganizationList(initialOrgId?: any) {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
        this.filteredOrganizationList = [...this.organizationList];

        const currentOrg = this.form.get('organizationId')?.value || initialOrgId;
        if (!currentOrg && this.organizationList.length === 1) {
          const autoOrgId = this.organizationList[0].id;
          this.form.get('organizationId')?.setValue(autoOrgId);
          this.loadBranches(autoOrgId);
          this.loadDepartments(autoOrgId);
          this.loadReportingManagers(autoOrgId);
        } else if (currentOrg) {
          this.loadBranches(currentOrg, this.form.get('branchId')?.value);
          this.loadDepartments(currentOrg);
          this.loadReportingManagers(currentOrg);
        } else {
          this.loadBranches();
          this.loadDepartments();
          this.loadReportingManagers();
        }
      },
      error: (err) => console.error('Error fetching organization list:', err)
    });
  }

  onOrganizationChange(orgId: any) {
    this.form.get('branchId')?.setValue(null);
    this.form.get('departmentId')?.setValue(null);
    this.form.get('designationId')?.setValue(null);
    this.form.get('reportingManagerId')?.setValue(null);
    this.branchList = [];
    this.filteredBranchList = [];
    this.departments = [];
    this.designations = [];
    this.reportingManagers = [];
    if (orgId) {
      this.loadBranches(orgId);
      this.loadDepartments(orgId);
      this.loadReportingManagers(orgId);
    }
  }

  loadReportingManagers(orgId?: any) {
    this.employeePortalService.getReportingManagers(orgId).subscribe({
      next: (res: any[]) => {
        const list = Array.isArray(res) ? res : [];
        this.reportingManagers = list.filter(
          (m) => !this.editingEmployeeUserId || m.userId !== this.editingEmployeeUserId
        );
      },
      error: (err) => console.error('Failed loading reporting managers', err)
    });
  }

  loadBranches(orgId?: any, selectedBranchId?: any) {
    const params: any = { dropdown: true, activeFlag: 'Y' };
    if (orgId) params.organizationId = orgId;
    this.masterService.getAllBranch(params).subscribe({
      next: (res: any) => {
        this.branchList = res?.content || (Array.isArray(res) ? res : []);
        this.filteredBranchList = [...this.branchList];
        if (selectedBranchId) {
          this.form.get('branchId')?.setValue(selectedBranchId);
        } else if (this.branchList.length === 1 && !this.form.get('branchId')?.value) {
          this.form.get('branchId')?.setValue(this.branchList[0].id);
        }
      },
      error: (err) => console.error('Failed loading branches', err)
    });
  }

  filterBranchList() {
    const term = (this.branchSearch || '').toLowerCase().trim();
    this.filteredBranchList = this.branchList.filter(b =>
      b.branchName?.toLowerCase().includes(term)
    );
  }

  loadDepartments(orgId?: any) {
    const params: any = { dropdown: true, activeFlag: 'Y' };
    if (orgId) params.organizationId = orgId;
    this.masterService.getAllDepartment(params).subscribe({
      next: (res: any) => {
        this.departments = res?.content || (Array.isArray(res) ? res : []);
      },
      error: (err) => console.error('Failed loading departments', err)
    });
  }

  filterOrganizationList() {
    const term = (this.orgSearch || '').toLowerCase().trim();
    this.filteredOrganizationList = this.organizationList.filter(org =>
      org.organizationName?.toLowerCase().includes(term)
    );
  }

  loadBanks() {
    this.masterService.getAllBank({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.banks = res?.content || (Array.isArray(res) ? res : []);
        const currentBankId = this.form.get('bankId')?.value;
        const currentBankName = this.form.get('bankName')?.value;
        if (!currentBankId && currentBankName) {
          const matched = this.banks.find(b => b.bankName === currentBankName);
          if (matched) {
            this.form.patchValue({ bankId: matched.id });
            this.loadBranchesByBank(matched.id, this.form.get('bankBranch')?.value);
          }
        } else if (currentBankId && (!this.branches || this.branches.length === 0)) {
          this.loadBranchesByBank(currentBankId, this.form.get('bankBranch')?.value);
        }
      },
      error: (err) => console.error('Failed loading banks', err)
    });
  }

  onBankChange(bankId: any) {
    const selectedBank = this.banks.find(b => b.id === bankId);
    this.form.patchValue({
      bankId: bankId || null,
      bankName: selectedBank ? selectedBank.bankName : '',
      bankBranch: '',
      ifscCode: ''
    });
    this.branches = [];
    if (bankId) {
      this.loadBranchesByBank(bankId);
    }
  }

  loadBranchesByBank(bankId: any, patchBranchName?: string) {
    this.masterService.getBranchesByBank(bankId).subscribe({
      next: (res: any) => {
        this.branches = Array.isArray(res) ? res : (res?.content || []);
        if (patchBranchName) {
          const matched = this.branches.find(b => b.branchName === patchBranchName);
          if (matched) {
            this.form.patchValue({
              bankBranch: matched.branchName,
              ifscCode: matched.ifscCode
            });
          }
        }
      },
      error: (err) => console.error('Failed loading branches for bank', err)
    });
  }

  onBranchChange(branchName: string) {
    const selected = this.branches.find(b => b.branchName === branchName);
    if (selected) {
      this.form.patchValue({
        bankBranch: selected.branchName,
        ifscCode: selected.ifscCode || ''
      });
    } else {
      this.form.patchValue({
        bankBranch: branchName
      });
    }
  }

  loadDesignationsByDepartment(deptId: any) {
    this.masterService.getAllDesignation({ departmentId: deptId, dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        const list = res?.content || (Array.isArray(res) ? res : []);
        if (list && list.length > 0) {
          this.designations = list;
        }
      },
      error: (err) => console.error('Failed loading designations for department', err)
    });
  }

  nextStep() {
    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
    } else {
      this.saveEmployee();
    }
  }

  prevStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
    } else {
      this.goBack('NO');
    }
  }

  saveEmployee() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.masterService.showError('Please check all required fields before submitting.');
      return;
    }

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveEmployee(this.form.getRawValue()).subscribe({
          next: () => {
            this.masterService.showSuccess('Employee record saved successfully!');
            history.back();
          },
          error: (err) => {
            console.error(err);
            this.errorMessage = typeof err === 'string' ? err : (err?.error?.message || 'Failed to save employee.');
            this.masterService.showError(this.errorMessage);
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
