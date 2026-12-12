import { Route } from '@angular/router';
import { TokenAuthGuard } from 'app/_services/auth-guard.service';
import { EmployeeDeskComponent } from './my-desk/employee-desk.component';
import { EmployeeProfileComponent } from './profile/employee-profile.component';
import { EmployeeAttendanceComponent } from './attendance/employee-attendance.component';
import { EmployeeLeaveComponent } from './leave/employee-leave.component';
import { EmployeeHolidayComponent } from './holiday/employee-holiday.component';
import { EmployeePayrollComponent } from './payroll/employee-payroll.component';
import { EmployeeTeamComponent } from './my-team/employee-team.component';
import { EmployeeExitComponent } from './exit/employee-exit.component';
import { EmployeeAssetsComponent } from './my-assets/employee-assets.component';
import { EmployeePerformanceComponent } from './performance/employee-performance.component';
import { EmployeePoliciesComponent } from './policies/employee-policies.component';
import { EmployeeHelpdeskComponent } from './helpdesk/employee-helpdesk.component';
import { EmployeeReimbursementsComponent } from './reimbursements/employee-reimbursements.component';
import { EmployeeOnboardingComponent } from './onboarding/employee-onboarding.component';
import { EmployeeTaxDeclarationsComponent } from './tax-declarations/employee-tax-declarations.component';
import { EmployeeLearningComponent } from './learning/employee-learning.component';

export const EMPLOYEE_PORTAL_ROUTES: Route[] = [
  {
    path: '',
    redirectTo: 'profile',
    pathMatch: 'full',
  },
  {
    path: 'my-desk',
    component: EmployeeDeskComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'profile',
    component: EmployeeProfileComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'attendance',
    component: EmployeeAttendanceComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'leave',
    component: EmployeeLeaveComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'holiday',
    component: EmployeeHolidayComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'payroll',
    component: EmployeePayrollComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'my-team',
    component: EmployeeTeamComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'exit',
    component: EmployeeExitComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'my-assets',
    component: EmployeeAssetsComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'performance',
    component: EmployeePerformanceComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'policies',
    component: EmployeePoliciesComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'helpdesk',
    component: EmployeeHelpdeskComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'reimbursements',
    component: EmployeeReimbursementsComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'onboarding',
    component: EmployeeOnboardingComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'tax-declarations',
    component: EmployeeTaxDeclarationsComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'learning',
    component: EmployeeLearningComponent,
    canActivate: [TokenAuthGuard],
  },
];
