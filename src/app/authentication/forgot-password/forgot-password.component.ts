import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AbstractControl, UntypedFormBuilder, UntypedFormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { NgClass } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '@core';
import { CommonService } from 'app/_services/common.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';

@Component({
    selector: 'app-forgot-password',
    templateUrl: './forgot-password.component.html',
    styleUrls: ['./forgot-password.component.scss'],
    imports: [
        RouterLink,
        FormsModule,
        ReactiveFormsModule,
        MatIconModule,
        MatFormFieldModule,
        MatSnackBarModule,
        NgClass,
        MatButtonModule,
    ]
})
export class ForgotPasswordComponent implements OnInit {
  forgotForm!: UntypedFormGroup;
  submitted = false;
  currentStep = 1; // 1: Send OTP, 2: Verify OTP, 3: Reset Password
  error = '';
  success = '';
  
  // Toggle password visibility
  hideNew = true;
  hideConfirm = true;
  fromEmployee = false;

  constructor(
    private fb: UntypedFormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private commonService: CommonService,
    private snackbarService: SnackbarMessageService
  ) { }

  ngOnInit() {
    this.fromEmployee = this.route.snapshot.queryParams['from'] === 'employee';
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      otp: ['', []],
      newPassword: ['', []],
      confirmPassword: ['', []]
    }, {
      validators: this.passwordMatchValidator.bind(this)
    });
  }

  passwordMatchValidator(g: AbstractControl) {
    if (this.currentStep !== 3) return null;
    const newPass = g.get('newPassword')?.value;
    const confirmPass = g.get('confirmPassword')?.value;
    if (newPass !== confirmPass) {
      g.get('confirmPassword')?.setErrors({ mismatch: true });
      return { mismatch: true };
    } else {
      return null;
    }
  }

  get f(): { [key: string]: AbstractControl } {
    return this.forgotForm.controls;
  }

  onSubmit() {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.currentStep === 1) {
      this.handleStep1();
    } else if (this.currentStep === 2) {
      this.handleStep2();
    } else if (this.currentStep === 3) {
      this.handleStep3();
    }
  }

  handleStep1() {
    const emailControl = this.f['email'];
    emailControl.setValidators([Validators.required, Validators.email]);
    emailControl.updateValueAndValidity();

    if (emailControl.invalid) {
      return;
    }

    const email = String(emailControl.value || '').trim().toLowerCase();
    emailControl.setValue(email);
    this.commonService.startLoader();
    this.authService.forgetPasswordSendOtp(email).subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        this.success = 'OTP sent successfully to your email!';
        this.snackbarService.showSuccess(this.success);
        this.currentStep = 2;
        this.submitted = false;
        
        // Add required validator to OTP field for step 2
        this.f['otp'].setValidators([Validators.required, Validators.pattern('^[0-9]{6}$')]);
        this.f['otp'].updateValueAndValidity();
      },
      error: (err: any) => {
        this.commonService.stopLoader();
        this.error = err?.error?.message || err || 'Failed to send OTP. Please check your email.';
        this.snackbarService.showError(this.error);
      }
    });
  }

  handleStep2() {
    const otpControl = this.f['otp'];
    if (otpControl.invalid) {
      return;
    }

    const email = String(this.f['email'].value || '').trim().toLowerCase();
    const otp = Number(otpControl.value);

    this.commonService.startLoader();
    this.authService.forgotPasswordVerifyOtp(email, otp).subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        this.success = 'OTP verified successfully!';
        this.snackbarService.showSuccess(this.success);
        this.currentStep = 3;
        this.submitted = false;

        // Add validations to password fields for step 3
        this.f['newPassword'].setValidators([Validators.required, Validators.minLength(6)]);
        this.f['newPassword'].updateValueAndValidity();
        this.f['confirmPassword'].setValidators([Validators.required]);
        this.f['confirmPassword'].updateValueAndValidity();
      },
      error: (err: any) => {
        this.commonService.stopLoader();
        this.error = err?.error?.message || err || 'Invalid OTP. Please check and try again.';
        this.snackbarService.showError(this.error);
      }
    });
  }

  handleStep3() {
    if (this.forgotForm.invalid) {
      return;
    }

    const email = String(this.f['email'].value || '').trim().toLowerCase();
    const newPassword = this.f['newPassword'].value;

    this.commonService.startLoader();
    this.authService.forgotPasswordChangePassword(email, newPassword).subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        this.success = 'Password reset successfully! Redirecting to login...';
        this.snackbarService.showSuccess(this.success);
        this.submitted = false;

        setTimeout(() => {
          this.router.navigate([this.fromEmployee ? '/authentication/employee-signin' : '/authentication/signin']);
        }, 2000);
      },
      error: (err: any) => {
        this.commonService.stopLoader();
        this.error = err?.error?.message || err || 'Failed to reset password. Please try again.';
        this.snackbarService.showError(this.error);
      }
    });
  }

  resendOtp() {
    const email = String(this.f['email'].value || '').trim().toLowerCase();
    this.commonService.startLoader();
    this.authService.forgetPasswordSendOtp(email).subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        this.success = 'OTP resent successfully!';
        this.snackbarService.showSuccess(this.success);
        this.error = '';
      },
      error: (err: any) => {
        this.commonService.stopLoader();
        this.error = err?.error?.message || err || 'Failed to resend OTP.';
        this.snackbarService.showError(this.error);
      }
    });
  }
}
