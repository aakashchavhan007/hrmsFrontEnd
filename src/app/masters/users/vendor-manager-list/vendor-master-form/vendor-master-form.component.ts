import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { DocumentTableComponent } from "app/_shared/components/document-table/document-table.component";

@Component({
  selector: 'app-vendor-master-form',
  imports: [SharedModule, DocumentTableComponent],
  templateUrl: './vendor-master-form.component.html',
  styleUrl: './vendor-master-form.component.scss'
})
export class VendorMasterFormComponent {
  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
uploadedFiles: { [key: string]: File | null } = {};
uploadedDocuments: any[] = [];
documentTypeOptions:any = [];
  constructor(
    private fb: FormBuilder,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private _snackbar: SnackbarMessageService,
    private router: Router
  ) { }
  currentUser: any = null;
  isVerified: boolean = false;

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
    this.getOrganizationList();
    this.getBranchList();
    this.form = this.fb.group(
      {
        id: [null],
        userId: [null],
        organizationId: [null, Validators.required],
        branchId: [null, Validators.required],
        firstName: [
          '',
          [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)], // Only letters and spaces
        ],
        middleName: [''],
        lastName: [
          '',
          [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)], // Only letters and spaces
        ],
        username: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        mobileNo: [
          '',
          [Validators.required, Validators.pattern(/^[0-9]{10}$/)],
        ],
        address: ['', Validators.required],
        password: ['', Validators.required],
        confirmPassword: ['', Validators.required],
        // numberOfBranch: [null, [Validators.min(1)]],
        activeFlag: ['Y', Validators.required],
      },
      { validators: this.passwordMatchValidator }
    );
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (this.currentUser?.organizationId) {
      this.form.get('organizationId')?.setValue(this.currentUser?.organizationId);
      if (!this.currentUser?.roles.includes('SUP-ADMIN')) {
        this.form.get('organizationId')?.disable(); // 🔒 disable the field
      }
    }

    if (this.currentUser?.branchId) {
      this.form.get('branchId')?.setValue(this.currentUser?.branchId);
      if (!this.currentUser?.roles.includes('SUP-ADMIN') || !this.currentUser?.roles.includes('ADMIN')) {
        this.form.get('branchId')?.disable(); // 🔒 disable the field
      }
    }

    if (this.state.action === 'edit') {
      this.isVerified = true;
      this.form.patchValue(this.state.row);
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();
    }


    if (this.state?.verified && this.state?.verifiedId) {
      this.form.patchValue(this.state.formValue2);
      this.form.get('mobileNo')?.setValue(this.state.userForm.mobileNo);
      this.form.get('email')?.setValue(this.state.userForm.email);
      this.form.get('firstName')?.setValue(this.state.userForm.firstName);
      this.form.get('lastName')?.setValue(this.state.userForm.lastName);
      this.form.get('username')?.setValue(this.state.userForm.username);
      this.form.get('userId')?.setValue(this.state?.verifiedId);

      this.isVerified = true;
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();
    }

    if (this.state?.verified == false) {
      this.form.patchValue(this.state.formValue2);
      this.form.patchValue(this.state.userForm);
    }

     this.masterService.getByUserType('VENDOR').subscribe((resp: any) => {
        this.documentTypeOptions = resp || [];
    });
    this.getByVendorId();
  }
  getByVendorId() {
     this.masterService.getByVendorId(this.state?.row?.id).subscribe((data: any) => {
 this.uploadedDocuments = data.uploadedDocumentList || [];
     });
   }

  goToVerifyUser() {
    if (this.form.get('email')?.invalid || this.form.get('mobileNo')?.invalid || this.form.get('username')?.invalid) {
      this._snackbar.showError('Please enter valid Email,Mobile Number and Username');
      return;
    }
    

    this.router.navigate(['masters/verify-user-form'], {
      state: {
        formValue: this.form.getRawValue(),
        routingInfo: 'masters/vendor-form',
        ...this.state
      }
    });
  }


  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }
  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  userSearch: string = '';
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
    const search = this.userSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';
  getBranchList() {
    const organizationId = this.form?.get('organizationId')?.value;
    if (!organizationId) {
      this.BranchList = [];
      this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    } else {
      this.masterService.getBranchByOrganizationId({ dropdown: true, activeFlag: 'Y', organizationId: organizationId }).subscribe({
        next: (res) => {
          if (res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
        },
        error: (err) => {
          console.error('Error fetching organization list:', err);
        }
      });
    }
  }

  filterBranchList() {
    const search = this.branchSearch.toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName}`)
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

  errorMessage: string = '';

  saveUser() {
    this.form.markAllAsTouched();
    if (this.form.valid && this.isVerified) {

      this.errorMessage = '';
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          this.masterService.saveVendor({...this.form.getRawValue(), uploadedDocumentList: this.uploadedDocuments}).subscribe((resp: any) => {
            if (resp.status === 'SUCCESS') {
              this._snackbar.showSuccess('Vendor Manager saved successfully.');
              this.router.navigate(['masters/vendor-list']);
            } else {
              this.errorMessage = resp.message;
            }
          });
        }
      });
    } else {
      this._snackbar.showError('Please verify user details before saving.');
    }
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
