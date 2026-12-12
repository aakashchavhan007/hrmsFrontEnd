import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-verify-user',
  imports: [SharedModule],
  templateUrl: './verify-user.component.html',
  styleUrl: './verify-user.component.scss'
})
export class VerifyUserComponent {

  userForm!: FormGroup;
  otpForm!: FormGroup;
  otpSent = false;
  isEditing = false;
  loading = false;
  errorMessage = '';
  state: any;
  formValue: any;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private masterService: MasterServiceService,
    private commonService: CommonService
  ) { }

  ngOnInit() {
    this.state = history.state;
    this.userForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
      lastName: ['', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]],
      email: ['', [Validators.required, Validators.email]],
      mobileNo: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      username: ['', Validators.required]
    });


    if (this.state?.formValue) {
      this.formValue = this.state.formValue;
      this.userForm.patchValue(this.state.formValue);
    }


    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern('^[0-9]{4,6}$')]]
    });
  }

  ngOnDestroy(): void {
    

    // Reset forms safely
    this.userForm?.reset();
    this.otpForm?.reset();

    // Clear local state
    if (this.state && this.state.formValue) {
      delete this.state.formValue;
    }

    // Also clear formValue from browser history.state (if present)
    if (history.state && history.state.formValue) {
      const newState = { ...history.state };
      delete newState.formValue;
      history.replaceState(newState, document.title, location.pathname);
    }


    // Clear browser history state
    // history.replaceState({}, document.title, location.pathname);
  }

  sendOtp() {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const payload = this.userForm.value;

    this.masterService.SendOtpToUser(payload).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.otpSent = true;
        this.isEditing = false;
        this.userForm.disable();
      },
      error: (err: any) => {
        this.loading = false;
        
        this.errorMessage = err || 'Failed to send OTP. Please try again.';
      }
    });
  }
  goBack(action: any): void {
    // this.commonService.goBack(action);
    this.router.navigate([this.state.routingInfo], {
      state: {
        ...this.state,
        verified: false,
        userForm: this.userForm.getRawValue(),
        formValue: this.formValue,
        formValue2: this.formValue

      }
    });


  }

  verifyOtp() {
    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    const otp = Number(this.otpForm.value.otp);
    const details = this.userForm.getRawValue();



    this.masterService.verifyOtp({ ...details, otp }).subscribe({
      next: (res: any) => {
        
        if (res.status == 'SUCCESS' && res.userId) {
          this.router.navigate([this.state.routingInfo], {
            state: {
              ...this.state,
              verified: true,
              verifiedId: res.userId,
              userForm: this.userForm.getRawValue(),
              formValue: this.formValue,
              formValue2: this.formValue
            }
          });
          this.userForm.reset();
          this.otpForm.reset();
        } else {
          this.errorMessage = res?.message || 'Invalid OTP. Please try again.';

        }


        // this.router.navigate(['/registration-form'], {
        //   state: { userDetails: details }
        // });
      },
      error: (err: any) => {
        this.errorMessage = err?.error?.message || 'Invalid OTP. Please try again.';
      }
    });
  }

  editCredentials() {
    this.isEditing = true;
    this.userForm.enable();
    this.otpSent = false;
    this.errorMessage = '';
  }
}
