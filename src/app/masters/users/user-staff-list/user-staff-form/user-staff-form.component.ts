import { Component } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { Router } from '@angular/router';
import { SharedModule } from 'app/_shared/shared.module';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';

@Component({
  selector: 'app-user-staff-form',
  templateUrl: './user-staff-form.component.html',
  styleUrls: ['./user-staff-form.component.scss'],
  imports: [
    SharedModule
  ]


})
export class UserStaffFormComponent {
  initialForm!: UntypedFormGroup;
  fullForm!: UntypedFormGroup;
  showFullForm = false;

  constructor(private fb: UntypedFormBuilder, private commonService: CommonService, private masterService: MasterServiceService, private _snackbar: SnackbarMessageService, private router: Router) {

  }
  id = null;
  currentUser: any = null;
  ngOnInit() {
    this.getOrganizationList();
    this.getBranchList();
    this.initialForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      mobileNo: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      firstName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
      lastName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
    });

    this.fullForm = this.fb.group({
      middleName: ['', Validators.required],
      type: [1],
      profilePath: [''],
      organizationId: [null, Validators.required],
      branchId: [null, Validators.required],
      designation: [1, Validators.required],
      dateOfBirth: ['', Validators.required],
      gender: ['', Validators.required],
      address: ['', Validators.required],
      pincode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      username: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
      role: ['STAFF', Validators.required],
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      activeFlag: ['Y']
    });

    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (this.currentUser?.organizationId) {
      this.fullForm.get('organizationId')?.setValue(this.currentUser?.organizationId);
      this.fullForm.get('organizationId')?.disable(); // 🔒 disable the field
    }

    if (this.currentUser?.branchId) {
      this.fullForm.get('branchId')?.setValue(this.currentUser?.branchId);
      this.fullForm.get('branchId')?.disable(); // 🔒 disable the field
    }


    const stateData = history.state.row;

    if (stateData) {
      this.id = stateData.id;
      // If state data is available, populate the initial form with it
      this.initialForm.patchValue({
        email: stateData.email,
        mobileNo: stateData.phone,
        firstName: stateData.firstName,
        lastName: stateData.lastName
      });

      // Optionally, you can also pre-fill the full form if needed
      this.fullForm.patchValue({
        middleName: stateData.middleName || '',
        type: stateData.type || 1,
        profilePath: stateData.profilePath || '',
        designation: stateData.designation || 1,
        dateOfBirth: stateData.dateOfBirth || '',
        gender: stateData.gender || '',
        address: stateData.address || '',
        pincode: stateData.pincode || '',
        username: stateData.address || '',
        password: stateData.password || '',
        role: 'STAFF',
        otp: stateData.pincode || '',
        activeFlag: 'Y'
      });

    }
  }

  get i() {
    return this.initialForm.controls;
  }

  get f() {
    return this.fullForm.controls;
  }

  disableSendOtp = false;
  errorMessage = '';
  sendOtp() {
    this.errorMessage = '';
    if (this.initialForm.valid) {
      this.disableSendOtp = true;
      const payload = {
        id: this.id,
        ...this.initialForm.value
      };
      this.masterService.SendOtpToUser(payload).subscribe({
        next: (res) => {
          this.disableSendOtp = false;
          this.initialForm.disable();
          this.showFullForm = true;

          this.initialForm.disable();
          this.showFullForm = true;
          this._snackbar.showSuccess('OTP sent successfully!');

        },
        error: (err) => {
          this.disableSendOtp = false;
          this._snackbar.showError('Failed to send OTP: ' + err);
          this.errorMessage = err;
        }
      });
    } else {
      this.initialForm.markAllAsTouched();
    }
  }
  goBack(action: any): void {
    this.commonService.goBack(action);
  }

  editInitialForm() {
    this.initialForm.enable();     // Make editable again
    this.showFullForm = false;     // Hide full form again
  }
  isRegisteredDisabled = false;
  errorMessage2 = '';
  submitFullForm() {
    this.errorMessage2 = '';
    if (this.fullForm.valid) {
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {

          this.isRegisteredDisabled = true;
          const fullPayload = {
            id: this.id,
            ...this.initialForm.getRawValue(), // use getRawValue to include disabled fields
            ...this.fullForm.getRawValue()
          };

          this.masterService.saveStaff(fullPayload).subscribe({
            next: (res) => {
              this.isRegisteredDisabled = false;
              
              if (res['status'] == 'SUCCESS') {
                this._snackbar.showSuccess('Staff saved successfully!');
                this.router.navigate(['/masters/staff-list']);
              } else {
                this.errorMessage2 = res['message'];
                this._snackbar.showError('Failed to save staff: ' + res['message']);
              }
            },
            error: (err) => {
              this.isRegisteredDisabled = false;
              this.errorMessage = err;
            }
          });
        }
      })
    } else {
      this.fullForm.markAllAsTouched();
    }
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
    const organizationId = this.fullForm?.get('organizationId')?.value;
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

}
