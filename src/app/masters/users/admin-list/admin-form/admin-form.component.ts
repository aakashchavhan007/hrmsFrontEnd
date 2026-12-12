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
  selector: 'app-admin-form',
  imports: [SharedModule, DocumentTableComponent],
  templateUrl: './admin-form.component.html',
  styleUrl: './admin-form.component.scss'
})
export class AdminFormComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  userSearch: string = '';
uploadedFiles: { [key: string]: File | null } = {};
uploadedDocuments: any[] = [];
documentTypeOptions:any = [];
  constructor(
    private fb: FormBuilder,
    private _snackbar: SnackbarMessageService,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private router: Router
  ) { }
  isVerified: boolean = false;
  currentUser: any = null;
  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();
    this.getOrganizationList();


    this.form = this.fb.group(
      {
        id: [null],
        userId: [null],
        organizationId: [null, Validators.required],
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
        aadharNo: [
          '',
          [ Validators.pattern(/^[0-9]{12}$/), Validators.maxLength(12)],
        ],
        password: ['', Validators.required],
        confirmPassword: ['', Validators.required],
        // numberOfBranch: [null, [Validators.min(1)]],
        activeFlag: ['Y', Validators.required],
      },
      { validators: this.passwordMatchValidator }
    );

    // Custom validator for password matchc
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;


    if (this.currentUser?.organizationId) {
      this.form.get('organizationId')?.setValue(this.currentUser?.organizationId);
      if (!this.currentUser?.roles.includes('SUP-ADMIN')) {
        this.form.get('organizationId')?.disable(); // 🔒 disable the field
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

      // this.form.patchValue(this.state.userForm);
      this.isVerified = true;
      this.form.get('mobileNo')?.disable();
      this.form.get('email')?.disable();
      this.form.get('username')?.disable();
    }

    if (this.state?.verified == false) {
      this.form.patchValue(this.state.formValue2);
      this.form.patchValue(this.state.userForm);
    }

    this.masterService.getByUserType('ADMIN').subscribe((resp: any) => {
      this.documentTypeOptions = resp || [];
    });
    
    this.getByAdmin();

  }

  onUsernameInput(event: any): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/\s/g, ''); // remove all spaces
    this.form.get('username')?.setValue(input.value, { emitEvent: false });
  }


  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }
  errorMessage: string = '';

  saveUser() {
    this.form.markAllAsTouched();
    if (this.isVerified) {
      if (this.form.invalid) {
        this.form.markAllAsTouched();
        this._snackbar.showError('Please fill all required fields correctly before saving.');
        return;
      }
      this.errorMessage = '';
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          this.masterService.saveAdmin({...this.form.getRawValue(), uploadedDocumentList: this.uploadedDocuments}).subscribe((resp: any) => {
            if (resp.status != 'Failure') {
              this._snackbar.showSuccess('Admin saved successfully!');
              // history.back();
              this.router.navigate(['masters/admin-list']);
            } else {
              console.error('Error saving admin:', resp.message);
              this.errorMessage = resp.message; // Display error message in the form
              this._snackbar.showError(resp.message);
            }
          }, (error) => {
            this._snackbar.showError('Failed to save admin. Please try again.');
            console.error('Error saving admin:', error);
          });
        }
      });
    } else {
      this._snackbar.showError('Please verify user details before saving.');
    }
  }

  goToVerifyUser() {
    if (this.form.get('email')?.invalid || this.form.get('mobileNo')?.invalid || this.form.get('username')?.invalid) {
      this._snackbar.showError('Please enter valid Email,Mobile Number and Username');
      return;
    }

    this.router.navigate(['masters/verify-user-form'], {
      state: {
        formValue: this.form.getRawValue(),
        routingInfo: 'masters/admin-form',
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
    const search = this.userSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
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


  getByAdmin() {
    this.masterService.getAdminById(this.state?.row?.id).subscribe((data: any) => {
this.uploadedDocuments = data.uploadedDocumentList || [];
    });
  }

}
