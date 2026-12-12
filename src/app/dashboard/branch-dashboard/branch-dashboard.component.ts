import { Component } from '@angular/core';
import { OrgnizationDashboardComponent } from '../orgnization-dashboard/orgnization-dashboard.component';

@Component({
  selector: 'app-branch-dashboard',
  imports: [
    OrgnizationDashboardComponent
  ],
  templateUrl: './branch-dashboard.component.html',
  styleUrl: './branch-dashboard.component.scss'
})
export class BranchDashboardComponent {
  constructor() {}
}
