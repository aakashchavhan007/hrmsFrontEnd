import { Route } from '@angular/router';
import { TokenAuthGuard } from 'app/_services/auth-guard.service';
import { LeaveTypeListComponent } from './leave-type-list/leave-type-list.component';
import { LeaveAllocationListComponent } from './leave-allocation-list/leave-allocation-list.component';
import { LeaveAllocationFormComponent } from './leave-allocation-list/leave-allocation-form/leave-allocation-form.component';
import { LeaveApplicationListComponent } from './leave-application-list/leave-application-list.component';
import { LeaveApplicationFormComponent } from './leave-application-list/leave-application-form/leave-application-form.component';
import { AttendanceComponent } from './attendance/attendance.component';
import { SalaryDashboardComponent } from './salary-dashboard/salary-dashboard.component';
import { SalaryStructureListComponent } from './salary-structure/salary-structure-list.component';
import { SalaryStructureFormComponent } from './salary-structure/salary-structure-form/salary-structure-form.component';
import { AdvanceListComponent } from './advance-salary/advance-list.component';
import { AdvanceFormComponent } from './advance-salary/advance-form/advance-form.component';
import { ExitManagementComponent } from './exit-management/exit-management.component';
import { AssetManagementComponent } from './asset-management/asset-management.component';
import { PerformanceAppraisalsComponent } from './performance-appraisals/performance-appraisals.component';
import { PoliciesNoticesComponent } from './policies-notices/policies-notices.component';
import { HelpdeskConsoleComponent } from './helpdesk-console/helpdesk-console.component';
import { ReimbursementsConsoleComponent } from './reimbursements-console/reimbursements-console.component';
import { OnboardingConsoleComponent } from './onboarding-console/onboarding-console.component';
import { TaxDeclarationsConsoleComponent } from './tax-declarations-console/tax-declarations-console.component';
import { LearningComplianceComponent } from './learning-compliance/learning-compliance.component';

import { OrgnizationDashboardComponent } from 'app/dashboard/orgnization-dashboard/orgnization-dashboard.component';

export const HRMS_ROUTES: Route[] = [
  {
    path: "hrms-dashboard",
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "leave-type-list",
    component: LeaveTypeListComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "leave-allocation-list",
    component: LeaveAllocationListComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "leave-allocation-form",
    component: LeaveAllocationFormComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "leave-application-list",
    component: LeaveApplicationListComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "leave-application-form",
    component: LeaveApplicationFormComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "attendance",
    component: AttendanceComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "salary-dashboard",
    component: SalaryDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "salary-structure-list",
    component: SalaryStructureListComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "salary-structure-form",
    component: SalaryStructureFormComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "advance-list",
    component: AdvanceListComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "advance-form",
    component: AdvanceFormComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "exit-management",
    component: ExitManagementComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "asset-management",
    component: AssetManagementComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "performance-appraisals",
    component: PerformanceAppraisalsComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "policies-notices",
    component: PoliciesNoticesComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "helpdesk",
    component: HelpdeskConsoleComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "reimbursements",
    component: ReimbursementsConsoleComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "onboarding",
    component: OnboardingConsoleComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "tax-declarations",
    component: TaxDeclarationsConsoleComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "learning-compliance",
    component: LearningComplianceComponent,
    canActivate: [TokenAuthGuard],
  }
];
