import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-user-form',
  imports: [SharedModule],
  templateUrl: './user-form.component.html',
  styleUrl: './user-form.component.scss'
})
export class UserFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  isVerified = false;
  errorMessage = '';

  organizationList: any[] = [];
  filteredOrganizationList: any[] = [];
  orgSearch = '';

  branchList: any[] = [];
  filteredBranchList: any[] = [];
  branchSearch = '';

  usersList: any[] = [];
  filteredUsersList: any[] = [];
  userSearch = '';

  banksList: any[] = [];
  filteredBanksList: any[] = [];
  bankSearch = '';

  bankBranchesList: any[] = [];
  filteredBankBranchesList: any[] = [];
  bankBranchSearch = '';

  currentUser: any = null;

  designationsList = [
    { value: 201, label: 'Doctor' },
    { value: 202, label: 'Staff' },
    { value: 203, label: 'Admin' },
    { value: 204, label: 'Branch Head' }
  ];

  rolesList = [
    { value: 1, label: 'Super Admin', name: 'SUP-ADMIN' },
    { value: 2, label: 'Admin', name: 'ADMIN' },
    { value: 6, label: 'Branch Head', name: 'BRANCH-HEAD' },
    { value: 8, label: 'Staff', name: 'STAFF' },
    { value: 7, label: 'Doctor', name: 'DOCTOR' },
    { value: 9, label: 'Vendor', name: 'VENDOR' }
  ];

  statusList = [
    { value: 'PENDING', label: 'Pending' },
    { value: 'VERIFIED', label: 'Verified' }
  ];

  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private _snackbar: SnackbarMessageService,
    private router: Router
  ) { }

  ngOnInit(): void {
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

    this.isVerified = true; // Default verification to true as requested
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    this.form = this.fb.group({
      id: [null],
      userId: [null],
      firstName: ['', [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]],
      middleName: [''],
      lastName: ['', [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]],
      email: ['', [Validators.required, Validators.email]],
      mobileNo: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      username: ['', Validators.required],
      password: [''],
      confirmPassword: [''],
      organizationId: [null, Validators.required],
      branchId: [null, Validators.required],
      designationId: [null],
      rollId: [null, Validators.required],
      address: ['', Validators.required],
      statusVerification: ['PENDING'],
      activeFlag: ['Y'],

      // Salary & Pay Details
      basic: [null],
      commissionName: [''],
      payBound: [''],
      gradePay: [null],
      gradePayLevel: [''],
      specialPay: [0],
      gpfAccNo: [''],
      panNo: ['', [Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)]],

      // Bank Account Details
      bankId: [null],
      bankName: [''],
      bankBranchId: [null],
      bankBranch: [''],
      accountType: ['SAVINGS'],
      accountNo: [''],
      ifscCode: ['', [Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/)]],
      aadharNo: ['', [Validators.pattern(/^[0-9]{12}$/)]]
    });

    // Handle verification redirects
    if (this.state?.verified) {
      this.isVerified = true;
      if (this.state.formValue) {
        this.form.patchValue(this.state.formValue);
        const fVal = this.state.formValue;
        if (fVal.organizationId) {
          this.organizationList = [{ id: fVal.organizationId, organizationName: fVal.organizationName || 'Selected Organization' }];
          this.filteredOrganizationList = [...this.organizationList];
        }
        if (fVal.branchId) {
          this.branchList = [{ id: fVal.branchId, branchName: fVal.branchName || 'Selected Branch' }];
          this.filteredBranchList = [...this.branchList];
        }
      }
    }

    if (this.currentUser?.organizationId) {
      this.form.get('organizationId')?.setValue(this.currentUser?.organizationId);
      this.organizationList = [{ id: this.currentUser.organizationId, organizationName: this.currentUser.organizationName || 'My Organization' }];
      this.filteredOrganizationList = [...this.organizationList];
      
      this.branchList = [{ id: this.currentUser.branchId, branchName: this.currentUser.branchName || 'My Branch' }];
      this.filteredBranchList = [...this.branchList];
      this.form.get('branchId')?.setValue(this.currentUser.branchId);

      if (!this.currentUser?.roles.includes('SUP-ADMIN')) {
        this.form.get('organizationId')?.disable();
      }
    }

    if (this.state.action === 'edit' || this.state.row?.id) {
      this.isVerified = true;
      const id = this.state.row.id;
      this.masterService.getUserById(id).subscribe({
        next: (user: any) => {
          if (user) {
            const mappedUser = { ...user };
            if (mappedUser.basicPay !== undefined && mappedUser.basicPay !== null) {
              mappedUser.basic = mappedUser.basicPay;
            }
            if (mappedUser.mobile !== undefined && mappedUser.mobile !== null) {
              mappedUser.mobileNo = mappedUser.mobile;
            }
            if (mappedUser.roleName) {
              const match = this.rolesList.find(r => r.name === mappedUser.roleName || r.label.toUpperCase() === mappedUser.roleName.toUpperCase());
              if (match) {
                mappedUser.rollId = match.value;
              }
            }
            
            if (mappedUser.organizationId) {
              this.organizationList = [{ id: mappedUser.organizationId, organizationName: mappedUser.organizationName || 'Organization' }];
              this.filteredOrganizationList = [...this.organizationList];
            }
            if (mappedUser.branchId) {
              this.branchList = [{ id: mappedUser.branchId, branchName: mappedUser.branchName || 'Branch' }];
              this.filteredBranchList = [...this.branchList];
            }
            if (mappedUser.bankId) {
              this.banksList = [{ id: mappedUser.bankId, bankName: mappedUser.bankName || 'Bank' }];
              this.filteredBanksList = [...this.banksList];
            }
            if (mappedUser.bankBranchId) {
              this.bankBranchesList = [{ id: mappedUser.bankBranchId, branchName: mappedUser.bankBranchName || mappedUser.bankBranch || 'Branch', ifscCode: mappedUser.ifscCode }];
              this.filteredBankBranchesList = [...this.bankBranchesList];
            }

            this.form.patchValue(mappedUser);
          }
        },
        error: (err) => {
          console.error('Error fetching user by ID:', err);
          const row = { ...this.state.row };
          if (row.basicPay !== undefined && row.basicPay !== null) {
            row.basic = row.basicPay;
          }
          if (row.mobile !== undefined && row.mobile !== null) {
            row.mobileNo = row.mobile;
          }
          if (row.roleName) {
            const match = this.rolesList.find(r => r.name === row.roleName || r.label.toUpperCase() === row.roleName.toUpperCase());
            if (match) {
              row.rollId = match.value;
            }
          }
          if (row.organizationId) {
            this.organizationList = [{ id: row.organizationId, organizationName: row.organizationName || 'Organization' }];
            this.filteredOrganizationList = [...this.organizationList];
          }
          if (row.branchId) {
            this.branchList = [{ id: row.branchId, branchName: row.branchName || 'Branch' }];
            this.filteredBranchList = [...this.branchList];
          }
          if (row.bankId) {
            this.banksList = [{ id: row.bankId, bankName: row.bankName || 'Bank' }];
            this.filteredBanksList = [...this.banksList];
          }
          if (row.bankBranchId) {
            this.bankBranchesList = [{ id: row.bankBranchId, branchName: row.bankBranchName || row.bankBranch || 'Branch', ifscCode: row.ifscCode }];
            this.filteredBankBranchesList = [...this.bankBranchesList];
          }
          this.form.patchValue(row);
        }
      });
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();
    }

    this.form.get('mobileNo')?.valueChanges.subscribe(val => {
      if (val && !this.form.get('username')?.touched && this.state.action !== 'edit') {
        this.form.get('username')?.setValue(val);
      }
    });

    const orgId = this.currentOrgId;
    const branchId = this.currentBranchId;
    if (orgId && branchId && this.state.action !== 'edit') {
      this.fetchBranchUsers(orgId, branchId);
    }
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

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  saveUser() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this._snackbar.showError('Please fill all required fields correctly before saving.');
      return;
    }

    this.errorMessage = '';
    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        const rawVal = this.form.getRawValue();
        const payload = {
          ...rawVal,
          basicPay: rawVal.basic,
          basic_pay: rawVal.basic,
          mobile: rawVal.mobileNo,
          isActive: rawVal.activeFlag === 'Y',
          branchName: rawVal.bankBranch // Map bank branch name to branchName for backend compatibility
        };
        this.masterService.saveUser(payload).subscribe({
          next: (resp: any) => {
            if (resp.status != 'Failure' && resp.status != 'FAILURE') {
              this._snackbar.showSuccess('User saved successfully!');
              this.router.navigate(['masters/user-list']);
            } else {
              console.error('Error saving user:', resp.message);
              this.errorMessage = resp.message;
              this._snackbar.showError(resp.message);
            }
          },
          error: (err) => {
            this._snackbar.showError('Failed to save user. Please try again.');
            console.error('Error saving user:', err);
          }
        });
      }
    });
  }

  goToVerifyUser() {
    if (this.form.get('email')?.invalid || this.form.get('mobileNo')?.invalid || this.form.get('username')?.invalid) {
      this._snackbar.showError('Please enter valid Email, Mobile Number, and Username');
      return;
    }

    this.router.navigate(['masters/verify-user-form'], {
      state: {
        formValue: this.form.getRawValue(),
        routingInfo: 'masters/user-form',
        ...this.state
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }

  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.organizationList = res['content'] || [];
          this.filteredOrganizationList = [...this.organizationList];
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const search = this.orgSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(org =>
      org.organizationName.toLowerCase().includes(search)
    );
  }

  getBranchList(targetBranchId?: any) {
    const orgId = this.form.getRawValue().organizationId;
    if (!orgId) {
      this.branchList = [];
      this.filteredBranchList = [];
      return;
    }

    const isAdmin = this.currentUser?.roles?.includes('ADMIN') || this.currentUser?.roles?.includes('SUP-ADMIN');

    this.masterService.getBranchByOrganizationId({ organizationId: orgId, dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        let list = [];
        if (res && res['content']) {
          list = res['content'] || [];
        } else {
          list = res || [];
        }

        if (isAdmin) {
          this.branchList = list;
        } else {
          this.branchList = list.filter((b: any) => b.id === this.currentUser?.branchId);
          if (this.branchList.length === 0 && this.currentUser?.branchId) {
            this.branchList = [{
              id: this.currentUser.branchId,
              branchName: this.currentUser.branchName || 'My Branch'
            }];
          }
        }
        this.filteredBranchList = [...this.branchList];
        
        if (targetBranchId) {
          this.form.get('branchId')?.setValue(targetBranchId);
          this.onBranchChange(targetBranchId);
        }
      },
      error: (err) => {
        console.error('Error fetching branch list:', err);
        if (!isAdmin && this.currentUser?.branchId) {
          this.branchList = [{
            id: this.currentUser.branchId,
            branchName: this.currentUser.branchName || 'My Branch'
          }];
          this.filteredBranchList = [...this.branchList];
        }
        
        if (targetBranchId) {
          this.form.get('branchId')?.setValue(targetBranchId);
          this.onBranchChange(targetBranchId);
        }
      }
    });
  }

  filterBranchList() {
    const search = this.branchSearch.toLowerCase();
    this.filteredBranchList = this.branchList.filter(branch =>
      branch.branchName.toLowerCase().includes(search)
    );
  }

  onBranchChange(branchId: any) {
    if (this.state.action !== 'edit') {
      const orgId = this.form.getRawValue().organizationId;
      this.fetchBranchUsers(orgId, branchId);
    }
  }

  fetchBranchUsers(organizationId: any, branchId: any) {
    if (!organizationId || !branchId) {
      this.usersList = [];
      this.filteredUsersList = [];
      return;
    }
    this.masterService.getOrganizationByBranchByUserList(organizationId, branchId).subscribe({
      next: (res: any) => {
        this.usersList = res || [];
        this.filteredUsersList = [...this.usersList];
      },
      error: (err) => {
        console.error('Error fetching users for branch:', err);
      }
    });
  }

  filterUsersList() {
    const search = this.userSearch.toLowerCase();
    this.filteredUsersList = this.usersList.filter(u =>
      `${u.firstName} ${u.middleName || ''} ${u.lastName}`.toLowerCase().includes(search) ||
      (u.mobileNo && u.mobileNo.includes(search)) ||
      (u.username && u.username.toLowerCase().includes(search))
    );
  }

  onUserSelect(user: any) {
    if (user) {
      let mappedRoleId = null;
      if (user.roles && user.roles.length > 0) {
        const apiRole = user.roles[0];
        const match = this.rolesList.find(r => r.value === apiRole.id || r.name === apiRole.name);
        mappedRoleId = match ? match.value : apiRole.id;
      }

      this.form.patchValue({
        id: user.id,
        userId: user.id,
        firstName: user.firstName,
        middleName: user.middleName || '',
        lastName: user.lastName,
        email: user.email || '',
        mobileNo: user.mobile || user.mobileNo || user.mobileNumber || user.username || '',
        username: user.username || user.mobile || user.mobileNo || user.mobileNumber || '',
        address: user.address || '',
        designationId: user.designationId || null,
        rollId: mappedRoleId || user.rollId || null,
        statusVerification: user.statusVerification || 'PENDING',
        activeFlag: user.activeFlag || 'Y',
        basic: user.basic || null,
        commissionName: user.commissionName || '',
        payBound: user.payBound || '',
        gradePay: user.gradePay || null,
        gradePayLevel: user.gradePayLevel || '',
        specialPay: user.specialPay || 0,
        gpfAccNo: user.gpfAccNo || '',
        panNo: user.panNo || '',
        bankName: user.bankName || '',
        bankBranch: user.bankBranch || user.branchName || '',
        accountType: user.accountType || 'SAVINGS',
        accountNo: user.accountNo || '',
        ifscCode: user.ifscCode || '',
        aadharNo: user.aadharNo || ''
      });
      this.isVerified = true;
    }
  }

  onlyNumberInput(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode < 48 || charCode > 57) {
      event.preventDefault();
    }
  }

  pendingPatchUser: any = null;

  getBanksList() {
    this.masterService.getAllBank({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.banksList = res?.content || res || [];
        this.filteredBanksList = [...this.banksList];

        if (this.pendingPatchUser) {
          this.matchAndLoadBankDetails(this.pendingPatchUser);
          this.pendingPatchUser = null;
        } else {
          const bankId = this.form.get('bankId')?.value;
          if (bankId) {
            this.fetchBranches(bankId, false, this.form.get('bankBranch')?.value);
          }
        }
      },
      error: (err) => {
        console.error('Error fetching banks list:', err);
      }
    });
  }

  filterBanks() {
    const search = this.bankSearch.toLowerCase();
    this.filteredBanksList = this.banksList.filter(b =>
      b.bankName.toLowerCase().includes(search)
    );
  }

  filterBankBranches() {
    const search = this.bankBranchSearch.toLowerCase();
    this.filteredBankBranchesList = this.bankBranchesList.filter(b =>
      b.branchName.toLowerCase().includes(search)
    );
  }

  onBankChange(bankId: any) {
    const selectedBank = this.banksList.find(b => b.id === bankId);
    if (selectedBank) {
      this.form.get('bankName')?.setValue(selectedBank.bankName);
    } else {
      this.form.get('bankName')?.setValue('');
    }
    this.fetchBranches(bankId, true);
  }

  fetchBranches(bankId: any, resetBranchAndIfsc = true, targetBranchName?: string) {
    this.masterService.getBranchesByBank(bankId).subscribe({
      next: (res: any) => {
        this.bankBranchesList = res || [];
        this.filteredBankBranchesList = [...this.bankBranchesList];

        if (resetBranchAndIfsc) {
          this.form.get('bankBranch')?.setValue('');
          this.form.get('bankBranchId')?.setValue(null);
          this.form.get('ifscCode')?.setValue('');
        } else {
          const bankBranchId = this.form.get('bankBranchId')?.value;
          if (bankBranchId) {
            const matchedBranch = this.bankBranchesList.find(b => b.id === bankBranchId);
            if (matchedBranch) {
              this.form.get('bankBranch')?.setValue(matchedBranch.branchName);
              this.form.get('ifscCode')?.setValue(matchedBranch.ifscCode);
            }
          } else if (targetBranchName) {
            const matchedBranch = this.bankBranchesList.find(b => b.branchName?.trim().toLowerCase() === targetBranchName.trim().toLowerCase());
            if (matchedBranch) {
              this.form.get('bankBranchId')?.setValue(matchedBranch.id);
              this.form.get('bankBranch')?.setValue(matchedBranch.branchName);
              this.form.get('ifscCode')?.setValue(matchedBranch.ifscCode);
            }
          }
        }
      },
      error: (err) => {
        console.error('Error fetching branches by bank:', err);
      }
    });
  }

  onBankBranchChange(branchId: any) {
    const selectedBranch = this.bankBranchesList.find(b => b.id === branchId);
    if (selectedBranch) {
      this.form.get('bankBranch')?.setValue(selectedBranch.branchName);
      this.form.get('ifscCode')?.setValue(selectedBranch.ifscCode);
    } else {
      this.form.get('bankBranch')?.setValue('');
      this.form.get('ifscCode')?.setValue('');
    }
  }

  matchAndLoadBankDetails(mappedUser: any) {
    if (!mappedUser.bankId && mappedUser.bankName) {
      const matchedBank = this.banksList.find(b => b.bankName?.trim().toLowerCase() === mappedUser.bankName?.trim().toLowerCase());
      if (matchedBank) {
        mappedUser.bankId = matchedBank.id;
      }
    }
    this.form.patchValue(mappedUser);
    if (mappedUser.bankId) {
      this.fetchBranches(mappedUser.bankId, false, mappedUser.bankBranch || mappedUser.branchName || mappedUser.bankBranchName);
    }
  }

  bankListLoaded = false;
  onBankDropdownOpened(opened: boolean) {
    if (opened && !this.bankListLoaded) {
      this.masterService.getAllBank({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res: any) => {
          this.banksList = res?.content || res || [];
          this.filteredBanksList = [...this.banksList];
          this.bankListLoaded = true;
        }
      });
    }
  }

  orgListLoaded = false;
  onOrgDropdownOpened(opened: boolean) {
    if (opened && !this.orgListLoaded) {
      this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res: any) => {
          let list = [];
          if (res && res['content']) {
            list = res['content'] || [];
          } else {
            list = res || [];
          }
          this.organizationList = list;
          this.filteredOrganizationList = [...this.organizationList];
          this.orgListLoaded = true;
        }
      });
    }
  }

  bankBranchListLoaded = false;
  onBankBranchDropdownOpened(opened: boolean) {
    if (opened && !this.bankBranchListLoaded) {
      const bankId = this.form.get('bankId')?.value;
      if (bankId) {
        this.masterService.getBranchesByBank(bankId).subscribe({
          next: (res: any) => {
            this.bankBranchesList = res || [];
            this.filteredBankBranchesList = [...this.bankBranchesList];
            this.bankBranchListLoaded = true;
          }
        });
      }
    }
  }

  branchListLoaded = false;
  onBranchDropdownOpened(opened: boolean) {
    if (opened && !this.branchListLoaded) {
      const orgId = this.form.getRawValue().organizationId;
      if (orgId) {
        const isAdmin = this.currentUser?.roles?.includes('ADMIN') || this.currentUser?.roles?.includes('SUP-ADMIN');
        this.masterService.getBranchByOrganizationId({ organizationId: orgId, dropdown: true, activeFlag: 'Y' }).subscribe({
          next: (res: any) => {
            let list = [];
            if (res && res['content']) {
              list = res['content'] || [];
            } else {
              list = res || [];
            }
            if (isAdmin) {
              this.branchList = list;
            } else {
              this.branchList = list.filter((b: any) => b.id === this.currentUser?.branchId);
            }
            this.filteredBranchList = [...this.branchList];
            this.branchListLoaded = true;
          }
        });
      }
    }
  }
}
