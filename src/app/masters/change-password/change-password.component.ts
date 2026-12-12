import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '@core';
import { CommonService } from 'app/_services/common.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss'],
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    NgIf
  ]
})
export class ChangePasswordComponent implements OnInit {
  changePasswordForm!: FormGroup;
  submitted = false;
  error = '';
  success = '';
  
  // Toggle Visibility variables
  hideOld = true;
  hideNew = true;
  hideConfirm = true;
  isFirstLogin = false;

  userData: any;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private commonService: CommonService,
    private snackbarService: SnackbarMessageService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const storedData = localStorage.getItem('currentUser');
    this.userData = storedData ? JSON.parse(storedData) : null;
    this.isFirstLogin = this.route.snapshot.queryParams['firstLogin'] === 'true' || this.userData?.isPasswordChanged === 'N';
    
    this.changePasswordForm = this.fb.group({
      oldPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: this.passwordMatchValidator
    });
  }

  passwordMatchValidator(g: FormGroup) {
    const newPass = g.get('newPassword')?.value;
    const confirmPass = g.get('confirmPassword')?.value;
    if (newPass !== confirmPass) {
      g.get('confirmPassword')?.setErrors({ mismatch: true });
      return { mismatch: true };
    } else {
      return null;
    }
  }

  get f() {
    return this.changePasswordForm.controls;
  }

  private getReturnRoute(): string {
    return localStorage.getItem('loginType') === 'EMPLOYEE'
      ? '/employee-portal/profile'
      : '/masters/user-profile';
  }

  goBack() {
    this.router.navigate([this.getReturnRoute()]);
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.changePasswordForm.invalid) {
      return;
    }

    const payload = {
      userId: this.userData?.id || this.userData?.userId,
      oldPassword: this.changePasswordForm.value.oldPassword,
      newPassword: this.changePasswordForm.value.newPassword
    };

    if (!payload.userId) {
      this.error = 'User identity not found! Please re-login.';
      this.snackbarService.showError(this.error);
      return;
    }

    this.commonService.startLoader();
    this.authService.changePassword(payload).subscribe({
      next: (res: any) => {
        this.commonService.stopLoader();
        if (this.userData) {
          this.userData.isPasswordChanged = 'Y';
          localStorage.setItem('currentUser', JSON.stringify(this.userData));
        }
        this.isFirstLogin = false;
        this.success = 'Password changed successfully!';
        this.snackbarService.showSuccess(this.success);
        this.changePasswordForm.reset();
        this.submitted = false;
        
        setTimeout(() => {
          this.router.navigate([this.getReturnRoute()]);
        }, 1200);
      },
      error: (err: any) => {
        this.commonService.stopLoader();
        this.error = err?.error?.message || err || 'Failed to change password. Please check your credentials.';
        this.snackbarService.showError(this.error);
      }
    });
  }
}
