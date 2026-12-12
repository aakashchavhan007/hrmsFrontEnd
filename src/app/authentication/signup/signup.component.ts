import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AbstractControl,
  FormsModule,
  ReactiveFormsModule,
  UntypedFormBuilder,
  UntypedFormGroup,
  Validators,
} from '@angular/forms';
import { CommonModule, NgClass } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '@core';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';

export type SignupStep = 'IDENTITY' | 'VERIFY_OTP' | 'SET_PASSWORD';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    NgClass,
    MatButtonModule,
  ],
})
export class SignupComponent implements OnInit, OnDestroy {
  currentStep: SignupStep = 'IDENTITY';

  // Forms
  identityForm!: UntypedFormGroup;
  passwordForm!: UntypedFormGroup;

  // Step 1: Identity State
  identitySubmitted = false;
  isSendingOtp = false;
  step1Error = '';

  // Step 2: OTP State
  otpDigits: string[] = ['', '', '', '', '', ''];
  isVerifyingOtp = false;
  step2Error = '';
  maskedEmailDisplay = '';
  countdown = 45;
  canResend = false;
  private timerRef?: any;

  // Step 3: Password State
  passwordSubmitted = false;
  isCompleting = false;
  step3Error = '';
  hidePassword = true;
  hideCPassword = true;

  // In-memory token (short-lived, not in localStorage)
  verifiedToken = '';

  constructor(
    private formBuilder: UntypedFormBuilder,
    private router: Router,
    private authService: AuthService,
    private _snackbar: SnackbarMessageService
  ) {}

  ngOnInit(): void {
    // Step 1: First Name, Last Name, Email, Mobile (Username removed - server generates from email)
    this.identityForm = this.formBuilder.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      mobileNo: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    });

    // Step 3: Password & Confirm Password
    this.passwordForm = this.formBuilder.group(
      {
        password: ['', [Validators.required, Validators.minLength(6)]],
        cpassword: ['', Validators.required],
      },
      {
        validators: this.passwordsMatchValidator,
      }
    );
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  // Client-side Password Match Validator
  passwordsMatchValidator(group: AbstractControl): { [key: string]: boolean } | null {
    const password = group.get('password')?.value;
    const cpassword = group.get('cpassword')?.value;
    if (password && cpassword && password !== cpassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  get idForm(): { [key: string]: AbstractControl } {
    return this.identityForm.controls;
  }

  get passForm(): { [key: string]: AbstractControl } {
    return this.passwordForm.controls;
  }

  get isAlreadyRegistered(): boolean {
    const msg = (this.step1Error || '').toLowerCase();
    return msg.includes('already registered') || msg.includes('already exist') || msg.includes('please login');
  }

  // Helper to mask email if server doesn't return masked version
  private maskEmail(email: string): string {
    if (!email || !email.includes('@')) return email || '';
    const [local, domain] = email.split('@');
    if (local.length <= 2) {
      return `${local[0]}***@${domain}`;
    }
    return `${local[0]}***${local[local.length - 1]}@${domain}`;
  }

  // ================= STEP 1: SEND OTP =================
  onSendOtp(): void {
    this.step1Error = '';
    this.identitySubmitted = true;

    if (this.identityForm.invalid) {
      return;
    }

    this.isSendingOtp = true;
    const payload = {
      firstName: (this.idForm['firstName'].value || '').trim(),
      lastName: (this.idForm['lastName'].value || '').trim(),
      email: (this.idForm['email'].value || '').trim(),
      mobileNo: (this.idForm['mobileNo'].value || '').trim(),
    };

    this.authService.registerSendOtp(payload).subscribe({
      next: (res: any) => {
        this.isSendingOtp = false;
        if (res?.status === 'FAILED') {
          this.step1Error = res.message || 'Failed to send OTP. Please check your details.';
          return;
        }

        // Handle success
        const msg = res?.message || 'OTP sent successfully.';
        this._snackbar.showSuccess(msg);

        // Extract masked email from message or fallback to client masking
        const emailMatch = msg.match(/([a-zA-Z0-9*._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
        this.maskedEmailDisplay = emailMatch ? emailMatch[1] : this.maskEmail(payload.email);

        // Transition to Step 2
        this.currentStep = 'VERIFY_OTP';
        this.step2Error = '';
        this.otpDigits = ['', '', '', '', '', ''];
        this.startTimer(45);
      },
      error: (err: any) => {
        this.isSendingOtp = false;
        const msg = err?.error?.message || (typeof err === 'string' ? err : err?.message) || 'Error sending OTP.';
        this.step1Error = msg;
        console.error('Error sending registration OTP:', err);
      },
    });
  }

  // ================= STEP 2: VERIFY OTP =================
  startTimer(seconds = 45): void {
    this.clearTimer();
    this.countdown = seconds;
    this.canResend = false;

    this.timerRef = setInterval(() => {
      if (this.countdown > 1) {
        this.countdown--;
      } else {
        this.countdown = 0;
        this.canResend = true;
        this.clearTimer();
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerRef) {
      clearInterval(this.timerRef);
      this.timerRef = null;
    }
  }

  resendOtp(): void {
    if (!this.canResend || this.isSendingOtp) return;
    this.step2Error = '';
    this.isSendingOtp = true;

    const payload = {
      firstName: (this.idForm['firstName'].value || '').trim(),
      lastName: (this.idForm['lastName'].value || '').trim(),
      email: (this.idForm['email'].value || '').trim(),
      mobileNo: (this.idForm['mobileNo'].value || '').trim(),
    };

    this.authService.registerSendOtp(payload).subscribe({
      next: (res: any) => {
        this.isSendingOtp = false;
        if (res?.status === 'FAILED') {
          this.step2Error = res.message || 'Failed to resend OTP.';
          return;
        }

        const msg = res?.message || 'New OTP sent successfully.';
        this._snackbar.showSuccess(msg);
        this.otpDigits = ['', '', '', '', '', ''];
        this.startTimer(45);
      },
      error: (err: any) => {
        this.isSendingOtp = false;
        this.step2Error = err?.error?.message || 'Error resending OTP.';
      },
    });
  }

  changeEmailOrMobile(): void {
    this.clearTimer();
    this.currentStep = 'IDENTITY';
    this.step1Error = '';
    this.step2Error = '';
  }

  onOtpInput(event: any, index: number): void {
    const val = event.target.value.replace(/[^0-9]/g, '');
    this.otpDigits[index] = val ? val[val.length - 1] : '';
    event.target.value = this.otpDigits[index];

    if (val && index < 5) {
      const nextInput = document.getElementById(`reg-otp-box-${index + 1}`);
      nextInput?.focus();
    }
  }

  onOtpKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.otpDigits[index] && index > 0) {
      const prevInput = document.getElementById(`reg-otp-box-${index - 1}`);
      prevInput?.focus();
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasteData = event.clipboardData?.getData('text') || '';
    const digits = pasteData.replace(/\D/g, '').slice(0, 6).split('');
    for (let i = 0; i < 6; i++) {
      this.otpDigits[i] = digits[i] || '';
    }
    const lastFilled = Math.min(digits.length, 5);
    const targetInput = document.getElementById(`reg-otp-box-${lastFilled}`);
    targetInput?.focus();
  }

  onlyNumbers(event: any): boolean {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  get otpCombined(): string {
    return this.otpDigits.join('');
  }

  onVerifyOtp(): void {
    this.step2Error = '';
    const otpStr = this.otpCombined;

    if (otpStr.length < 4) {
      this.step2Error = 'Please enter the verification code.';
      return;
    }

    this.isVerifyingOtp = true;
    const payload = {
      email: (this.idForm['email'].value || '').trim(),
      otp: Number(otpStr),
    };

    this.authService.registerVerifyOtp(payload).subscribe({
      next: (res: any) => {
        this.isVerifyingOtp = false;
        if (res?.status === 'FAILED') {
          this.step2Error = res.message || 'Invalid or expired OTP.';
          return;
        }

        const token = res?.verifiedToken || res?.data?.verifiedToken || res?.token;
        if (!token) {
          this.step2Error = 'Verification failed: missing token.';
          return;
        }

        // Store in component memory (short-lived)
        this.verifiedToken = token;
        this.clearTimer();

        // Advance to Step 3
        this.currentStep = 'SET_PASSWORD';
        this.step3Error = '';
      },
      error: (err: any) => {
        this.isVerifyingOtp = false;
        this.step2Error = err?.error?.message || 'Invalid or expired OTP.';
      },
    });
  }

  // ================= STEP 3: SET PASSWORD & COMPLETE =================
  onCompleteRegistration(): void {
    this.step3Error = '';
    this.passwordSubmitted = true;

    if (this.passwordForm.invalid) {
      return;
    }

    if (!this.verifiedToken) {
      this._snackbar.showError('Session expired. Please verify OTP again.');
      this.changeEmailOrMobile();
      return;
    }

    this.isCompleting = true;
    const payload = {
      verifiedToken: this.verifiedToken,
      password: this.passForm['password'].value,
      cpassword: this.passForm['cpassword'].value,
    };

    this.authService.registerComplete(payload).subscribe({
      next: (res: any) => {
        this.isCompleting = false;
        if (res?.status === 'FAILED') {
          const msg = res.message || 'Registration failed.';
          if (msg.toLowerCase().includes('expired') || msg.toLowerCase().includes('session')) {
            this._snackbar.showError('Session expired, please verify OTP again.');
            this.changeEmailOrMobile();
          } else {
            this.step3Error = msg;
          }
          return;
        }

        // Check if login-ready token is returned
        const loginToken = res?.token || res?.data?.token;
        if (loginToken) {
          localStorage.setItem('currentUser', JSON.stringify(res));
          this._snackbar.showSuccess(res.message || 'User Registered Successfully');
          this.router.navigate(['/dashboard/main']);
        } else {
          this._snackbar.showSuccess(res?.message || 'User Registered Successfully');
          this.router.navigate(['/authentication/signin']);
        }
      },
      error: (err: any) => {
        this.isCompleting = false;
        const msg = err?.error?.message || (typeof err === 'string' ? err : err?.message) || 'Registration failed.';
        if (msg.toLowerCase().includes('expired') || msg.toLowerCase().includes('session')) {
          this._snackbar.showError('Session expired, please verify OTP again.');
          this.changeEmailOrMobile();
        } else {
          this.step3Error = msg;
        }
      },
    });
  }
}
