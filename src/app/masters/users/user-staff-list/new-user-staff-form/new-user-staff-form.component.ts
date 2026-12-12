import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { DocumentTableComponent } from "app/_shared/components/document-table/document-table.component";

@Component({
  selector: 'app-new-user-staff-form',
  imports: [SharedModule, DocumentTableComponent],
  templateUrl: './new-user-staff-form.component.html',
  styleUrl: './new-user-staff-form.component.scss'
})
export class NewUserStaffFormComponent implements OnInit {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  documentList: any[] = [];
  myManagerIdList: any[] = [];
  uploadedFiles: { [key: string]: File | null } = {};
  uploadedDocuments: any[] = [];
  documentTypeOptions: any = [];
  currentUser: any = null;
  isVerified: boolean = false;
  errorMessage: string = '';

  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  userSearch: string = '';

  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';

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

    this.state = history.state || {};
    this.localStorageData = this.commonService.getLocalStorageData();
    this.getOrganizationList();
    if (this.state?.row?.id) {
      this.getByIdStaff(this.state?.row?.id);
    }

    this.form = this.fb.group(
      {
        id: [null],
        userId: [null],
        email: ['', [Validators.required, Validators.email]],
        mobileNo: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
        firstName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
        lastName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
        middleName: ['', Validators.required],
        type: [1],
        profilePath: [''],
        organizationId: [null, Validators.required],
        branchId: [null, Validators.required],
        designation: [1, Validators.required],
        dateOfBirth: ['', Validators.required],
        gender: ['', Validators.required],
        address: ['', Validators.required],
        staffAuthoritySign: [[]],
        myManagerId: [[]],
        pincode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
        username: ['', Validators.required],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required],
        role: ['STAFF', Validators.required],
        activeFlag: ['Y']
      },
      { validators: this.passwordMatchValidator }
    );

    const isSupAdmin = this.currentUser?.roles?.includes('SUP-ADMIN') || this.currentUser?.roles?.includes('SUPERADMIN') || this.currentUser?.roles?.includes('SUPER_ADMIN');
    const isAdmin = this.currentUser?.roles?.includes('ADMIN');

    if (this.currentUser?.organizationId) {
      this.form.get('organizationId')?.setValue(this.currentUser?.organizationId);
      if (!isSupAdmin) {
        this.form.get('organizationId')?.disable();
      }
    }

    if (this.currentUser?.branchId) {
      this.form.get('branchId')?.setValue(this.currentUser?.branchId);
      if (!isSupAdmin && !isAdmin) {
        this.form.get('branchId')?.disable();
      }
    }

    if (this.state.action === 'edit' && this.state.row) {
      this.isVerified = true;
      this.form.patchValue(this.state.row);
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();

      const rawAuthSign = this.state.row?.staffAuthoritySign;
      const parsedAuthSign = rawAuthSign
        ? (Array.isArray(rawAuthSign) ? rawAuthSign.map(Number) : String(rawAuthSign).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n)))
        : [];
      this.form.get('staffAuthoritySign')?.setValue(parsedAuthSign);

      const rawManager = this.state.row?.myManagerId;
      const parsedManager = rawManager
        ? (Array.isArray(rawManager) ? rawManager.map(Number) : String(rawManager).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n)))
        : [];
      this.form.get('myManagerId')?.setValue(parsedManager);

      if (this.state.row?.organizationId) {
        this.form.get('organizationId')?.setValue(this.state.row.organizationId);
        this.getBranchList(() => {
          if (this.state.row?.branchId) {
            this.form.get('branchId')?.setValue(this.state.row.branchId);
            this.getStaffAuthoritySign();
          }
          this.getMyManagerList();
        });
      } else if (this.state.row?.branchId) {
        this.getStaffAuthoritySign();
        this.getMyManagerList();
      }
    } else {
      this.getBranchList(() => {
        const currentBranch = this.form.get('branchId')?.value;
        if (currentBranch) {
          this.getStaffAuthoritySign();
        }
        this.getMyManagerList();
      });
    }

    if (this.state?.verified && this.state?.verifiedId) {
      this.form.patchValue(this.state.formValue2);
      this.form.get('mobileNo')?.setValue(this.state.userForm?.mobileNo);
      this.form.get('email')?.setValue(this.state.userForm?.email);
      this.form.get('firstName')?.setValue(this.state.userForm?.firstName);
      this.form.get('lastName')?.setValue(this.state.userForm?.lastName);
      this.form.get('username')?.setValue(this.state.userForm?.username);
      this.form.get('userId')?.setValue(this.state?.verifiedId);

      this.isVerified = true;
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();
    }

    if (this.state?.verified === false) {
      this.form.patchValue(this.state.formValue2);
      this.form.patchValue(this.state.userForm);
    }

    this.masterService.getByUserType('STAFF').subscribe((resp: any) => {
      this.documentTypeOptions = resp || [];
    });
  }

  goToVerifyUser() {
    if (this.form.get('email')?.invalid || this.form.get('mobileNo')?.invalid) {
      this._snackbar.showError('Please enter valid Email and Mobile Number');
      return;
    }

    this.router.navigate(['masters/verify-user-form'], {
      state: JSON.parse(JSON.stringify({
        formValue: this.form.getRawValue(),
        routingInfo: 'masters/staff-registration',
        ...this.state
      }))
    });
  }

  onOrganizationChange() {
    const organizationId = this.form.get('organizationId')?.value;
    this.form.get('branchId')?.setValue(null);
    this.form.get('staffAuthoritySign')?.setValue([]);
    this.form.get('myManagerId')?.setValue([]);
    this.documentList = [];
    this.myManagerIdList = [];

    if (organizationId) {
      this.getBranchList(() => {
        this.getMyManagerList();
      });
    } else {
      this.BranchList = [];
      this.filteredBranchList = [];
    }
  }

  onBranchChange() {
    this.form.get('staffAuthoritySign')?.setValue([]);
    this.documentList = [];
    this.getStaffAuthoritySign();
    this.getMyManagerList();
  }

  getStaffAuthoritySign() {
    const branchId = this.form.get('branchId')?.value;
    if (!branchId) {
      this.documentList = [];
      return;
    }

    this.masterService.getStaffAuthoritySign(branchId, 'yes').subscribe({
      next: (res: any) => {
        let list: any[] = [];
        if (Array.isArray(res)) {
          list = res;
        } else if (res && Array.isArray(res.content)) {
          list = res.content;
        } else if (res && Array.isArray(res.data)) {
          list = res.data;
        }

        if (list.length > 0) {
          this.documentList = list;
        } else {
          // Fallback with 'no'
          this.masterService.getStaffAuthoritySign(branchId, 'no').subscribe({
            next: (resNo: any) => {
              let listNo: any[] = [];
              if (Array.isArray(resNo)) {
                listNo = resNo;
              } else if (resNo && Array.isArray(resNo.content)) {
                listNo = resNo.content;
              } else if (resNo && Array.isArray(resNo.data)) {
                listNo = resNo.data;
              }
              this.documentList = listNo;
            },
            error: () => {
              this.documentList = [];
            }
          });
        }
      },
      error: (err) => {
        console.error('Error fetching Staff Authority Sign list:', err);
        this.documentList = [];
      }
    });
  }

  getMyManagerList() {
    const orgId = this.form.get('organizationId')?.value;
    const branchId = this.form.get('branchId')?.value;

    if (!orgId && !branchId) {
      this.myManagerIdList = [];
      return;
    }

    this.masterService.getMyManagerList(branchId || '', 'yes').subscribe({
      next: (res: any) => {
        let rawList: any[] = [];
        if (Array.isArray(res)) {
          rawList = res;
        } else if (res && Array.isArray(res.content)) {
          rawList = res.content;
        } else if (res && Array.isArray(res.data)) {
          rawList = res.data;
        }

        if (orgId) {
          this.masterService.getAllAdmin({ organizationId: orgId, dropdown: true, activeFlag: 'Y' }).subscribe({
            next: (adminRes: any) => {
              const adminList = (adminRes && adminRes.content) ? adminRes.content : (Array.isArray(adminRes) ? adminRes : []);
              const mappedAdmins = adminList.map((a: any) => ({
                userId: a.id || a.userId,
                fullName: (a.fullName || `${a.firstName || ''} ${a.lastName || ''}`).trim(),
                role: 'ADMIN',
                organizationId: a.organizationId || orgId,
                branchId: a.branchId
              }));
              this.processAndFilterManagerList(rawList, mappedAdmins, orgId, branchId);
            },
            error: () => {
              this.processAndFilterManagerList(rawList, [], orgId, branchId);
            }
          });
        } else {
          this.processAndFilterManagerList(rawList, [], orgId, branchId);
        }
      },
      error: (err) => {
        console.error('Error fetching manager list:', err);
        if (orgId) {
          this.masterService.getAllAdmin({ organizationId: orgId, dropdown: true, activeFlag: 'Y' }).subscribe({
            next: (adminRes: any) => {
              const adminList = (adminRes && adminRes.content) ? adminRes.content : (Array.isArray(adminRes) ? adminRes : []);
              const mappedAdmins = adminList.map((a: any) => ({
                userId: a.id || a.userId,
                fullName: (a.fullName || `${a.firstName || ''} ${a.lastName || ''}`).trim(),
                role: 'ADMIN',
                organizationId: a.organizationId || orgId,
                branchId: a.branchId
              }));
              this.processAndFilterManagerList([], mappedAdmins, orgId, branchId);
            },
            error: () => {
              this.myManagerIdList = [];
            }
          });
        } else {
          this.myManagerIdList = [];
        }
      }
    });
  }

  processAndFilterManagerList(rawManagers: any[], extraAdmins: any[], orgId: any, branchId: any) {
    const combined = [...rawManagers, ...extraAdmins];
    const orgBranchIds = (this.BranchList || []).map((b: any) => Number(b.id));
    if (branchId) {
      orgBranchIds.push(Number(branchId));
    }

    const uniqueMap = new Map<number, any>();

    for (const item of combined) {
      const uId = Number(item.userId || item.id);
      if (!uId || uniqueMap.has(uId)) continue;

      const itemOrgId = item.organizationId || item.organization_id || item.orgId;
      const itemBranchId = item.branchId || item.branch_id;

      if (orgId && itemOrgId && Number(itemOrgId) !== Number(orgId)) {
        continue;
      }

      if (itemBranchId && orgBranchIds.length > 0 && !orgBranchIds.includes(Number(itemBranchId))) {
        if (!(item.role === 'ADMIN' && itemOrgId && Number(itemOrgId) === Number(orgId))) {
          continue;
        }
      }

      const fullName = (item.fullName || `${item.firstName || ''} ${item.lastName || ''}`).trim();
      if (!fullName) continue;

      uniqueMap.set(uId, {
        userId: uId,
        id: uId,
        fullName: fullName,
        role: item.role || 'BRANCH_HEAD',
        organizationId: itemOrgId || orgId,
        branchId: itemBranchId
      });
    }

    this.myManagerIdList = Array.from(uniqueMap.values());
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res && res['content']) {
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
    const search = (this.userSearch || '').toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName || ''}`)
        .toLowerCase()
        .includes(search)
    );
  }

  getBranchList(callback?: () => void) {
    const organizationId = this.form?.get('organizationId')?.value;
    if (!organizationId) {
      this.BranchList = [];
      this.filteredBranchList = [];
      this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res) => {
          if (res && res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
          if (callback) callback();
        },
        error: (err) => {
          console.error('Error fetching branch list:', err);
          if (callback) callback();
        }
      });
    } else {
      this.masterService.getBranchByOrganizationId({ dropdown: true, activeFlag: 'Y', organizationId: organizationId }).subscribe({
        next: (res) => {
          if (res && res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
          if (callback) callback();
        },
        error: (err) => {
          console.error('Error fetching branch list:', err);
          if (callback) callback();
        }
      });
    }
  }

  filterBranchList() {
    const search = (this.branchSearch || '').toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName || ''}`)
        .toLowerCase()
        .includes(search)
    );
  }

  onlyNumberInput(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode < 48 || charCode > 57) {
      event.preventDefault();
    }
  }

  saveUser() {
    this.form.markAllAsTouched();

    if (this.form.valid && this.isVerified) {
      this.errorMessage = '';
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          const formVal = this.form.getRawValue();
          const staffAuthoritySignVal = formVal.staffAuthoritySign;
          const staffAuthoritySignStr = Array.isArray(staffAuthoritySignVal)
            ? staffAuthoritySignVal.join(',')
            : (staffAuthoritySignVal ? String(staffAuthoritySignVal) : '');

          const myManagerIdVal = formVal.myManagerId;
          const myManagerIdStr = Array.isArray(myManagerIdVal)
            ? myManagerIdVal.join(',')
            : (myManagerIdVal ? String(myManagerIdVal) : '');

          const payload = {
            ...formVal,
            staffAuthoritySign: staffAuthoritySignStr,
            myManagerId: myManagerIdStr,
            uploadedDocumentList: this.uploadedDocuments
          };

          this.masterService.saveStaff(payload).subscribe({
            next: (resp: any) => {
              if (resp?.status === 'SUCCESS' || resp?.status === 'success') {
                this.router.navigate(['masters/staff-list']);
                this._snackbar.showSuccess('Staff saved successfully');
              } else {
                this.errorMessage = resp?.message || 'Failed to save staff';
              }
            },
            error: (err: any) => {
              this.errorMessage = err?.error?.message || 'Error occurred while saving staff';
            }
          });
        }
      });
    } else {
      this.form.markAllAsTouched();
      if (!this.isVerified) {
        this._snackbar.showError('Please verify user details before saving.');
      }
    }
  }

  getByIdStaff(id: any) {
    if (!id) return;
    this.masterService.getStaffById(id).subscribe((data: any) => {
      this.uploadedDocuments = data?.uploadedDocumentList || [];
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
