import { CommonModule, NgTemplateOutlet } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { EmployeePortalService } from '../employee-portal.service';

export type TeamTab = 'team' | 'org-chart';

@Component({
  selector: 'app-employee-team',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, MatButtonModule, NgTemplateOutlet],
  templateUrl: './employee-team.component.html',
  styleUrls: ['./employee-team.component.scss'],
})
export class EmployeeTeamComponent implements OnInit {
  loading = true;
  loadingChart = false;
  activeTab: TeamTab = 'team';
  searchTerm = '';

  selfMember: any = null;
  manager: any = null;
  directReportees: any[] = [];
  peers: any[] = [];
  teamSummary: any = {};

  orgChart: any = null;
  collapsedNodeIds = new Set<number>();

  constructor(private portalService: EmployeePortalService) {}

  ngOnInit(): void {
    this.loadMyTeam();
  }

  switchTab(tab: TeamTab): void {
    this.activeTab = tab;
    if (tab === 'org-chart' && !this.orgChart && !this.loadingChart) {
      this.loadOrgChart();
    }
  }

  refreshActiveTab(): void {
    this.loadMyTeam();
    if (this.activeTab === 'org-chart' || this.orgChart) {
      this.loadOrgChart();
    }
  }

  loadMyTeam(): void {
    this.loading = true;
    this.portalService
      .getMyTeam()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.selfMember = res?.self || null;
          this.manager = res?.manager || null;
          this.directReportees = res?.directReportees || [];
          this.peers = res?.peers || [];
          this.teamSummary = res?.teamSummary || {};
        },
        error: () => {
          this.directReportees = [];
          this.peers = [];
        },
      });
  }

  loadOrgChart(): void {
    this.loadingChart = true;
    this.portalService
      .getOrgChart()
      .pipe(finalize(() => (this.loadingChart = false)))
      .subscribe({
        next: (res) => {
          this.orgChart = res || null;
        },
        error: () => {
          this.orgChart = null;
        },
      });
  }

  get filteredReportees(): any[] {
    return this.filterMembers(this.directReportees);
  }

  get filteredPeers(): any[] {
    return this.filterMembers(this.peers);
  }

  private filterMembers(list: any[]): any[] {
    const q = (this.searchTerm || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) => this.matchesMember(m, q));
  }

  matchesMember(m: any, term?: string): boolean {
    const q = (term ?? this.searchTerm ?? '').trim().toLowerCase();
    if (!q) return true;
    return [m?.fullName, m?.designationName, m?.departmentName, m?.employeeCode, m?.branchName, m?.email]
      .some((v) => String(v || '').toLowerCase().includes(q));
  }

  getInitials(name: string): string {
    const parts = String(name || 'U')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'CLOCKED_IN':
        return 'status-clocked-in';
      case 'CLOCKED_OUT':
        return 'status-completed';
      case 'WFH':
        return 'status-wfh';
      case 'ON_LEAVE':
        return 'status-on-leave';
      case 'WEEK_OFF':
        return 'status-week-off';
      default:
        return 'status-not-in';
    }
  }

  isNodeCollapsed(userId: number): boolean {
    return this.collapsedNodeIds.has(userId);
  }

  toggleNode(userId: number): void {
    if (this.collapsedNodeIds.has(userId)) {
      this.collapsedNodeIds.delete(userId);
    } else {
      this.collapsedNodeIds.add(userId);
    }
  }

  expandAll(): void {
    this.collapsedNodeIds.clear();
  }

  collapseAll(): void {
    const roots = this.orgChart?.roots || [];
    const walk = (nodes: any[]) => {
      for (const n of nodes) {
        if (n?.children?.length > 0 && n?.userId != null) {
          this.collapsedNodeIds.add(n.userId);
          walk(n.children);
        }
      }
    };
    walk(roots);
  }
}
