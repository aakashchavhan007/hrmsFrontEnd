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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { UserServiceService } from 'app/_services/user-service.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-signin',
  templateUrl: './signin.component.html',
  styleUrls: ['./signin.component.scss'],
  imports: [
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    MatIconModule,
    MatFormFieldModule,
    NgClass,
    MatButtonModule,
    DatePipe,
  ],
})
export class SigninComponent
  extends UnsubscribeOnDestroyAdapter
  implements OnInit
{
  loginForm!: UntypedFormGroup;
  submitted = false;
  error = '';
  hide = true;

  // Concurrent Login State
  isConcurrentLoginStep = false;
  pendingActiveSession: any = null;
  pastActivities: any[] = [];
  storedCredentials = { username: '', password: '' };

  // Doctor Multi-Organization & Branch Selection State
  isDoctorSelectionStep = false;
  pendingDoctorResponse: any = null;
  doctorOrganizations: any[] = [];
  availableDoctorBranches: any[] = [];
  doctorLocationOptions: Array<{
    organizationId: number;
    organizationName: string;
    branchId: number | null;
    branchName: string | null;
  }> = [];
  selectedDoctorOrgId: number | null = null;
  selectedDoctorBranchId: number | null = null;
  locationSearchTerm: string = '';

  get filteredDoctorLocations(): any[] {
    if (!this.locationSearchTerm || !this.locationSearchTerm.trim()) {
      return this.doctorLocationOptions;
    }
    const term = this.locationSearchTerm.trim().toLowerCase();
    return this.doctorLocationOptions.filter(
      (loc: any) =>
        (loc.organizationName && loc.organizationName.toLowerCase().includes(term)) ||
        (loc.branchName && loc.branchName.toLowerCase().includes(term))
    );
  }

  constructor(
    private formBuilder: UntypedFormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private commonService: CommonService,
    private masterService: MasterServiceService,
    private userService: UserServiceService,
  ) {
    super();
  }

  ngOnInit() {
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
      email: ['', [Validators.required, Validators.minLength(5)]],
      password: ['', Validators.required],
    });
  }

  get form(): { [key: string]: AbstractControl } {
    return this.loginForm.controls;
  }

  onSubmit() {
    this.submitted = true;
    this.error = '';
    if (this.loginForm.invalid) {
      this.error = 'Username and Password not valid !';
      return;
    } else {
      this.commonService.startLoader();
      this.subs.sink = this.authService
        .login(this.form['email'].value, this.form['password'].value)
        .subscribe({
          next: (res: any) => {
            this.commonService.stopLoader();

            // Check if account is already logged in on another computer
            if (res && res.alreadyLoggedIn) {
              this.isConcurrentLoginStep = true;
              this.pendingActiveSession = res.activeSession;
              this.pastActivities = this.processPastActivities(res.pastActivity);
              this.storedCredentials = {
                username: this.form['email'].value,
                password: this.form['password'].value,
              };
              return;
            }

            if (res && res['token']) {
              // Check if user has DOCTOR role and multiple organization/branch assignments
              if (res.roles && res.roles.includes('DOCTOR')) {
                const mappingCount = this.getDoctorMappingCount(res.organizationsWithBranches);
                if (mappingCount > 1) {
                  this.isDoctorSelectionStep = true;
                  this.pendingDoctorResponse = res;
                  this.initDoctorLocations(res.organizationsWithBranches);
                  return;
                }
              }

              // Single organization/branch or other user types: proceed with direct login
              this.completeLogin(res);
            } else {
              this.commonService.stopLoader();
              this.error = 'Invalid Login';
            }
          },
          error: (error) => {
            this.error = typeof error === 'string' ? error : error?.error?.message || 'Invalid Login';
            this.submitted = false;
            this.commonService.stopLoader();
          }
        });
    }
  }

  cancelConcurrentLogin(): void {
    this.isConcurrentLoginStep = false;
    this.pendingActiveSession = null;
    this.pastActivities = [];
    this.storedCredentials = { username: '', password: '' };
    this.error = '';
  }

  isForceLoggingIn: boolean = false;

  confirmForceLogin(): void {
    if (this.isForceLoggingIn) return;
    if (!this.storedCredentials.username || !this.storedCredentials.password) {
      this.isConcurrentLoginStep = false;
      return;
    }
    this.isForceLoggingIn = true;
    this.commonService.startLoader();
    const safetyTimer = setTimeout(() => {
      this.commonService.stopLoader();
      this.isForceLoggingIn = false;
    }, 15000);

    this.subs.sink = this.authService
      .login(this.storedCredentials.username, this.storedCredentials.password, 'PORTAL', true)
      .pipe(
        finalize(() => {
          clearTimeout(safetyTimer);
          this.commonService.stopLoader();
          this.isForceLoggingIn = false;
        })
      )
      .subscribe({
        next: (res: any) => {
          this.isConcurrentLoginStep = false;
          if (res && res['token']) {
            if (res.roles && res.roles.includes('DOCTOR')) {
              const mappingCount = this.getDoctorMappingCount(res.organizationsWithBranches);
              if (mappingCount > 1) {
                this.isDoctorSelectionStep = true;
                this.pendingDoctorResponse = res;
                this.initDoctorLocations(res.organizationsWithBranches);
                return;
              }
            }
            this.completeLogin(res);
          } else {
            this.error = 'Login failed. Please try again.';
          }
        },
        error: (error) => {
          this.isConcurrentLoginStep = false;
          this.error = typeof error === 'string' ? error : error?.error?.message || error?.statusText || 'Login failed. Please try again.';
        }
      });
  }

  processPastActivities(backendActivities: any[]): any[] {
    let list: any[] = [];
    if (backendActivities && Array.isArray(backendActivities) && backendActivities.length > 0) {
      list = [...backendActivities];
    }

    // Merge recent activity logged by Spandan from localStorage if present
    try {
      const localStr = localStorage.getItem('spandan_recent_activities');
      if (localStr) {
        const localActs = JSON.parse(localStr);
        if (Array.isArray(localActs) && localActs.length > 0) {
          const existingDescs = new Set(list.map(a => a.description));
          for (const item of localActs) {
            if (!existingDescs.has(item.description)) {
              list.unshift(item);
            }
          }
        }
      }
    } catch (e) {}

    return list;
  }

  // Count total assigned organization-branch combinations for doctor
  getDoctorMappingCount(orgsWithBranches: any[]): number {
    if (!orgsWithBranches || !Array.isArray(orgsWithBranches) || orgsWithBranches.length === 0) {
      return 0;
    }
    let count = 0;
    for (const org of orgsWithBranches) {
      if (org.branches && Array.isArray(org.branches) && org.branches.length > 0) {
        count += org.branches.length;
      } else {
        count += 1;
      }
    }
    return count;
  }

  initDoctorLocations(orgsWithBranches: any[]): void {
    this.doctorOrganizations = orgsWithBranches || [];
    this.doctorLocationOptions = [];

    this.doctorOrganizations.forEach((org: any) => {
      if (org.branches && Array.isArray(org.branches) && org.branches.length > 0) {
        org.branches.forEach((branch: any) => {
          this.doctorLocationOptions.push({
            organizationId: org.id,
            organizationName: org.name,
            branchId: branch.id,
            branchName: branch.name,
          });
        });
      } else {
        this.doctorLocationOptions.push({
          organizationId: org.id,
          organizationName: org.name,
          branchId: null,
          branchName: null,
        });
      }
    });

    if (this.doctorOrganizations.length > 0) {
      this.selectDoctorOrganization(this.doctorOrganizations[0].id);
    }
  }

  selectDoctorOrganization(orgId: any): void {
    this.selectedDoctorOrgId = Number(orgId);
    const org = this.doctorOrganizations.find((o: any) => o.id === this.selectedDoctorOrgId);
    this.availableDoctorBranches = org?.branches || [];

    if (this.availableDoctorBranches.length === 1) {
      this.selectedDoctorBranchId = this.availableDoctorBranches[0].id;
    } else if (this.availableDoctorBranches.length > 1) {
      const exists = this.availableDoctorBranches.some((b: any) => b.id === this.selectedDoctorBranchId);
      if (!exists) {
        this.selectedDoctorBranchId = this.availableDoctorBranches[0].id;
      }
    } else {
      this.selectedDoctorBranchId = null;
    }
  }

  selectDoctorBranch(branchId: any): void {
    this.selectedDoctorBranchId = Number(branchId);
  }

  confirmDoctorSelection(locationOption?: any): void {
    let orgId = this.selectedDoctorOrgId;
    let branchId = this.selectedDoctorBranchId;

    if (locationOption) {
      orgId = locationOption.organizationId;
      branchId = locationOption.branchId;
    }

    const org = this.doctorOrganizations.find((o: any) => o.id === orgId);
    const branch = org?.branches?.find((b: any) => b.id === branchId);

    if (!org) {
      this.error = 'Please select an organization.';
      return;
    }

    const updatedDoctorData = {
      ...this.pendingDoctorResponse,
      organizationId: org.id,
      organizationName: org.name,
      branchId: branch ? branch.id : (this.pendingDoctorResponse?.branchId ?? null),
      branchName: branch ? branch.name : (this.pendingDoctorResponse?.branchName ?? null),
    };

    this.completeLogin(updatedDoctorData);
  }

  cancelDoctorSelection(): void {
    this.isDoctorSelectionStep = false;
    this.pendingDoctorResponse = null;
    this.doctorOrganizations = [];
    this.availableDoctorBranches = [];
    this.doctorLocationOptions = [];
    this.selectedDoctorOrgId = null;
    this.selectedDoctorBranchId = null;
    this.locationSearchTerm = '';
    this.error = '';
  }

  completeLogin(res: any): void {
    localStorage.setItem('currentUser', JSON.stringify(res));
    this.authService.currentUserSubject.next(res);
    this.userService.setUser(res);
    localStorage.setItem('token', res['token']);
    this.authService.recordUserActivity(true);
    this.authService.startSessionHeartbeat();

    const isSupAdmin = res.roles?.some((r: any) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));
    if (!isSupAdmin) {
      this.setPermission(res?.id || res?.userId || res?.staffId);
    }

    localStorage.setItem('roles', JSON.stringify(res['roles']));

    const upperRoles = (res.roles || []).map((r: any) => String(r).toUpperCase());
    const hasManagementRole = upperRoles.some((r: string) =>
      ['ADMIN', 'SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN', 'BRANCH-HEAD', 'BRANCH HEAD', 'DOCTOR'].includes(r)
    );

    if (!hasManagementRole && (upperRoles.includes('STAFF') || upperRoles.includes('EMPLOYEE') || !!res.employeeId)) {
      localStorage.setItem('loginType', 'EMPLOYEE');
      if (res?.isPasswordChanged === 'N') {
        this.router.navigate(['/masters/change-password'], { queryParams: { firstLogin: 'true' } });
      } else {
        this.router.navigate(['/employee-portal/profile']);
      }
      return;
    }

    localStorage.setItem('loginType', 'ADMIN');

    if (
      res.roles?.includes('STAFF') ||
      res.roles?.includes('BRANCH-HEAD')
    ) {
      this.router.navigate(['/dashboard/branch-dashboard']);
    } else if (res.roles?.includes('ADMIN')) {
      this.router.navigate(['/dashboard/organization-dashboard']);
    } else if (res.roles?.includes('SUP-ADMIN')) {
      this.router.navigate(['/dashboard/supper-dashboard']);
    } else if (res.roles?.includes('DOCTOR')) {
      this.router.navigate(['/dashboard/main']);
    } else {
      this.router.navigate(['/dashboard/main']);
    }
  }

  setPermission(selectedUserId: any): void {
    if (!selectedUserId) return;
    this.masterService.getStaffPermissionByUserId(selectedUserId).subscribe({
      next: (data) => {
        if (data && data[0]) {
          localStorage.setItem('permissions', JSON.stringify(data[0]));
          this.masterService.notifyPermissionUpdated();
        }
      },
      error: (err) => {
        console.error('Failed to load user permissions on login:', err);
      }
    });
  }
}
