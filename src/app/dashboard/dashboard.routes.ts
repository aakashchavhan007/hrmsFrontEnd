import { Route } from '@angular/router';
import { MainComponent } from './main/main.component';
import { Dashboard2Component } from './dashboard2/dashboard2.component';
import { Dashboard3Component } from './dashboard3/dashboard3.component';
import { TokenAuthGuard } from 'app/_services/auth-guard.service';
import { OrgnizationDashboardComponent } from './orgnization-dashboard/orgnization-dashboard.component';
import { BranchDashboardComponent } from './branch-dashboard/branch-dashboard.component';
import { SupperDashboardComponent } from './supper-dashboard/supper-dashboard.component';

export const DASHBOARD_ROUTE: Route[] = [
  {
    path: '',
    redirectTo: 'organization-dashboard',
    pathMatch: 'full'
  },
  {
    path: 'main',
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'dashboard2',
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'dashboard3',
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'supper-dashboard',
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'organization-dashboard',
    canActivate: [TokenAuthGuard],
    component: OrgnizationDashboardComponent
  },
  {
    path: 'branch-dashboard',
    component: BranchDashboardComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: 'hrms-dashboard',
    component: OrgnizationDashboardComponent,
    canActivate: [TokenAuthGuard],
  }
];
