import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AbstractControl,
  UntypedFormBuilder,
  UntypedFormGroup,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { AuthService } from '@core';
import { UnsubscribeOnDestroyAdapter } from '@shared';
import { MatButtonModule } from '@angular/material/button';
import { DatePipe, NgClass } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { UserServiceService } from 'app/_services/user-service.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-employee-signin',
  standalone: true,
  templateUrl: './employee-signin.component.html',
  styleUrls: ['./employee-signin.component.scss'],
  imports: [
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    MatIconModule,
    NgClass,
    MatButtonModule,
    DatePipe,
  ],
})
export class EmployeeSigninComponent
  extends UnsubscribeOnDestroyAdapter
  implements OnInit
{
  loginForm!: UntypedFormGroup;
  submitted = false;
  error = '';
  hide = true;
  isSubmitting = false;

  // Concurrent Login State
  isConcurrentLoginStep = false;
  pendingActiveSession: any = null;
  pastActivities: any[] = [];
  storedCredentials = { username: '', password: '' };
  isForceLoggingIn = false;

  constructor(
    private formBuilder: UntypedFormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private userService: UserServiceService
  ) {
    super();
  }

  ngOnInit(): void {
    this.subs.sink = this.route.queryParams.subscribe((params) => {
      if (params['reason'] === 'concurrent_login') {
        this.error = 'Your session has been changed or expired. Please sign in again.';
      } else if (params['reason'] === 'session_expired') {
        this.error = 'Your session has expired due to 20 minutes of inactivity. Please sign in again.';
      } else if (params['reason'] === 'token_expired') {
        this.error = 'Your session has expired. Please sign in again.';
      }
    });

    const storedData = localStorage.getItem('currentUser');
    const userData = storedData ? JSON.parse(storedData) : null;
    const token = userData?.token || localStorage.getItem('token');
    if (token) {
      if (this.authService.isTokenExpired(token) || this.authService.isInactiveTimeout()) {
        this.authService.logout();
      } else if (localStorage.getItem('loginType') === 'EMPLOYEE') {
        this.router.navigate(['/employee-portal/profile']);
      } else {
        this.router.navigate(['/dashboard/main']);
      }
    }

    this.loginForm = this.formBuilder.group({
      identifier: ['', [Validators.required, Validators.minLength(2)]],
      password: ['', Validators.required],
    });
  }

  get form(): { [key: string]: AbstractControl } {
    return this.loginForm.controls;
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    if (this.loginForm.invalid) {
      this.error = 'Please enter your Email Id / Mobile Number / Employee Code and Password.';
      return;
    }

    const identifier = String(this.form['identifier'].value || '').trim();
    const password = String(this.form['password'].value || '');
    this.isSubmitting = true;
    this.commonService.startLoader();

    this.subs.sink = this.authService
      .login(identifier, password, 'PORTAL', false)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
          this.commonService.stopLoader();
        })
      )
      .subscribe({
        next: (res: any) => {
          if (res && res.alreadyLoggedIn) {
            this.isConcurrentLoginStep = true;
            this.pendingActiveSession = res.activeSession;
            this.pastActivities = Array.isArray(res.pastActivity) ? res.pastActivity : [];
            this.storedCredentials = { username: identifier, password };
            return;
          }

          if (res && res['token']) {
            this.completeEmployeeLogin(res);
          } else {
            this.error = 'Invalid Login credentials.';
          }
        },
        error: (err) => {
          this.error =
            typeof err === 'string'
              ? err
              : err?.error?.message || 'Invalid credentials. Please check your Email / Mobile / Employee Code and Password.';
          this.submitted = false;
        },
      });
  }

  cancelConcurrentLogin(): void {
    this.isConcurrentLoginStep = false;
    this.pendingActiveSession = null;
    this.pastActivities = [];
    this.storedCredentials = { username: '', password: '' };
    this.error = '';
  }

  confirmForceLogin(): void {
    if (this.isForceLoggingIn || !this.storedCredentials.username) return;
    this.isForceLoggingIn = true;
    this.commonService.startLoader();

    this.subs.sink = this.authService
      .login(this.storedCredentials.username, this.storedCredentials.password, 'PORTAL', true)
      .pipe(
        finalize(() => {
          this.isForceLoggingIn = false;
          this.commonService.stopLoader();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.isConcurrentLoginStep = false;
          if (res && res['token']) {
            this.completeEmployeeLogin(res);
          } else {
            this.error = 'Login failed. Please try again.';
          }
        },
        error: (err) => {
          this.isConcurrentLoginStep = false;
          this.error =
            typeof err === 'string'
              ? err
              : err?.error?.message || 'Login failed. Please try again.';
        },
      });
  }

  private completeEmployeeLogin(res: any): void {
    localStorage.setItem('loginType', 'EMPLOYEE');
    localStorage.setItem('currentUser', JSON.stringify(res));
    this.authService.currentUserSubject.next(res);
    this.userService.setUser(res);
    localStorage.setItem('token', res['token']);
    localStorage.setItem('roles', JSON.stringify(res['roles'] || []));
    if (Array.isArray(res['permissions']) && res['permissions'][0]) {
      localStorage.setItem('permissions', JSON.stringify(res['permissions'][0]));
    } else {
      localStorage.removeItem('permissions');
    }
    this.refreshEmployeePermissions(res?.id || res?.userId || res?.staffId);
    this.authService.recordUserActivity(true);
    this.authService.startSessionHeartbeat();
    if (res?.isPasswordChanged === 'N') {
      this.router.navigate(['/masters/change-password'], { queryParams: { firstLogin: 'true' } });
    } else {
      this.router.navigate(['/employee-portal/profile']);
    }
  }

  private refreshEmployeePermissions(selectedUserId: any): void {
    if (!selectedUserId) return;
    this.masterService.getStaffPermissionByUserId(selectedUserId).subscribe({
      next: (data) => {
        if (data && data[0]) {
          localStorage.setItem('permissions', JSON.stringify(data[0]));
        } else {
          localStorage.removeItem('permissions');
        }
        this.masterService.notifyPermissionUpdated();
      },
      error: (err) => {
        console.error('Error fetching employee permissions:', err);
      },
    });
  }
}
