/* eslint-disable @typescript-eslint/no-unused-vars */
import { NgClass } from '@angular/common';
import {
  Router,
  NavigationEnd,
  RouterLinkActive,
  RouterLink,
} from '@angular/router';
import {
  Component,
  Inject,
  ElementRef,
  OnInit,
  Renderer2,
  HostListener,
  DOCUMENT
} from '@angular/core';
import { AuthService } from '@core';
import { RouteInfo } from './sidebar.metadata';
import { TranslateModule } from '@ngx-translate/core';
import { FeatherModule } from 'angular-feather';
import { NgScrollbar } from 'ngx-scrollbar';
import { UnsubscribeOnDestroyAdapter } from '@shared';
import { SidebarService } from './sidebar.service';
import { PermissionServiceService } from 'app/_services/permission-service.service';
import { CommonService } from 'app/_services/common.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { MatIcon, MatIconModule } from '@angular/material/icon';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { UserServiceService } from 'app/_services/user-service.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  imports: [
    NgScrollbar,
    RouterLinkActive,
    RouterLink,
    NgClass,
    FeatherModule,
    TranslateModule,
    MatMenu,
    MatMenuModule,
    MatIconModule,
    MatButtonModule,
    MatIcon
  ]
})
export class SidebarComponent
  extends UnsubscribeOnDestroyAdapter
  implements OnInit {
  public sidebarItems!: RouteInfo[];
  public innerHeight?: number;
  public bodyTag!: HTMLElement;
  listMaxHeight?: string;
  listMaxWidth?: string;
  headerHeight = 60;
  userRole: any;
  userData: any;
  loggedUserName: any;
  permissionList: any;
  logoError: boolean = false;
  organizationLogoBlobUrl: string | null = null;
  userProfileBlobUrl: string | null = null;
  isEmployeePortal = false;
  clockStatus: any = null;
  isClockSubmitting = false;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private renderer: Renderer2,
    public elementRef: ElementRef,
    private authService: AuthService,
    private permissionService: PermissionServiceService,
    private router: Router,
    private sidebarService: SidebarService,
    private masterService: MasterServiceService,
    private userService: UserServiceService,
    private commonService: CommonService,
    private employeePortalService: EmployeePortalService,
    private snackbarService: SnackbarMessageService
  ) {
    super();
    this.subs.sink = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        // close sidebar on mobile screen after menu select
        this.renderer.removeClass(this.document.body, 'overlay-open');
      }
    });
  }

  @HostListener('window:resize')
  windowResizecall() {
    this.setMenuHeight();
    this.checkStatuForResize(false);
  }

  @HostListener('document:mousedown', ['$event'])
  onGlobalClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.renderer.removeClass(this.document.body, 'overlay-open');
    }
  }
  callToggleMenu(event: Event, length: number) {
    if (this.commonService) {
      this.commonService.isNavigatingFromPatientDetails = false;
    }
    if (length > 0) {
      const parentElement = (event.target as HTMLInputElement).closest('li');
      const activeClass = parentElement?.classList.contains('active');

      if (activeClass) {
        this.renderer.removeClass(parentElement, 'active');
        this.renderer.removeClass(parentElement, 'activeSub');
      } else {
        this.renderer.addClass(parentElement, 'active');
        this.renderer.addClass(parentElement, 'activeSub');
      }
    }
  }
  ngOnInit() {
    this.masterService.permissionUpdated$.subscribe(() => {
      this.setData();
    });

    this.setData();
  }
  get nameInitials(): string {
    const name = this.userData?.fullName?.trim() || `${this.userData?.firstName || ''} ${this.userData?.lastName || ''}`.trim();
    if (!name) return 'SP';

    const parts = name.split(/\s+/); // handles multiple spaces
    const firstInitial = parts[0]?.charAt(0) ?? '';
    const lastInitial = parts.length > 1
      ? parts[parts.length - 1].charAt(0)
      : '';

    return (firstInitial + lastInitial).toUpperCase();
  }

  setData() {
    const userRoles = this.permissionService.getRoleId();
    const isSupAdmin = userRoles?.some((r: any) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));

    const storedData = localStorage.getItem('currentUser');
    this.userData = storedData ? JSON.parse(storedData) : null;
    this.loggedUserName = this.userData?.fullName || `${this.userData?.firstName || ''} ${this.userData?.lastName || ''}`.trim();
    this.userRole = this.userData?.['roles']?.[0] || '';
    this.logoError = false;

    const loginType = localStorage.getItem('loginType');
    const isPatient = loginType === 'PATIENT' || userRoles?.includes('PATIENT');
    const isEmployee = loginType === 'EMPLOYEE';
    this.isEmployeePortal = isEmployee;

    if (!isSupAdmin && !isPatient) {
      this.permissionList = JSON.parse(localStorage.getItem('permissions') || '{}');
      const userId = this.userData?.id || this.userData?.userId || this.userData?.staffId;
      if (userId) {
        this.masterService.getStaffPermissionByUserId(userId).subscribe({
          next: (data) => {
            if (data && data[0]) {
              localStorage.setItem('permissions', JSON.stringify(data[0]));
              this.permissionList = data[0];
            } else {
              localStorage.removeItem('permissions');
              this.permissionList = {};
            }
            if (this.isEmployeePortal) {
              this.buildEmployeeSidebar(userRoles);
            } else {
              this.subs.sink = this.sidebarService
                .getRouteInfo()
                .subscribe((routes: RouteInfo[]) => {
                  this.sidebarItems = this.filterRoutesByAccess(routes, userRoles);
                });
            }
          },
          error: (err) => {
            console.error('Failed to refresh user permissions in sidebar:', err);
          }
        });
      }
    }

    if (isEmployee) {
      this.buildEmployeeSidebar(userRoles);

      this.subs.sink = this.employeePortalService.clockStatus$.subscribe((status) => {
        this.clockStatus = status;
      });
      this.employeePortalService.getClockStatus().subscribe({ error: () => {} });
    } else if (isPatient) {
      this.sidebarItems = [
        {
          path: '',
          title: 'PATIENT PORTAL',
          icon: '',
          class: 'header',
          groupTitle: true,
          role: ['PATIENT'],
          module: '',
          submenu: []
        },
        {
          path: '/dashboard/patient-dashboard',
          title: 'Patient Dashboard',
          icon: 'home',
          class: '',
          groupTitle: false,
          role: ['PATIENT'],
          module: '',
          submenu: []
        }
      ];
    } else if (this.authService.currentUserValue) {
      this.subs.sink = this.sidebarService
        .getRouteInfo()
        .subscribe((routes: RouteInfo[]) => {
          this.sidebarItems = this.filterRoutesByAccess(routes, userRoles);
        });
    }

    if (this.userData?.organizationLogoPath) {
      this.getOrgLogoPreview(this.userData.organizationLogoPath);
    }

    // Use userProfilePath from login response as requested
    const userPhotoPath = this.userData?.userProfilePath || this.userData?.profilePath || this.userData?.profilePhotoPath;
    if (userPhotoPath) {
      this.getUserProfilePreview(userPhotoPath);
    }

    this.initLeftSidebar();
    this.bodyTag = this.document.body;
  }


  private getEmployeePortalRoutes(): RouteInfo[] {
    return [
      {
        path: '/employee-portal/my-desk',
        title: 'My Desk',
        icon: 'monitor',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/profile',
        title: 'Profile',
        icon: 'user',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/attendance',
        title: 'Attendance',
        icon: 'calendar',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/leave',
        title: 'Leave',
        icon: 'file-text',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/holiday',
        title: 'Holiday',
        icon: 'sun',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/payroll',
        title: 'Payroll',
        icon: 'credit-card',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/my-team',
        title: 'My Team',
        icon: 'users',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/exit',
        title: 'Resignation / Exit',
        icon: 'log-out',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/my-assets',
        title: 'My Assets',
        icon: 'monitor',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/performance',
        title: 'Performance / Goals',
        icon: 'award',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/policies',
        title: 'Policies & Notices',
        icon: 'file-text',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/helpdesk',
        title: 'Helpdesk / Support',
        icon: 'headphones',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/reimbursements',
        title: 'Reimbursements',
        icon: 'credit-card',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/onboarding',
        title: 'Onboarding',
        icon: 'check-square',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/tax-declarations',
        title: 'Tax Declarations',
        icon: 'percent',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      },
      {
        path: '/employee-portal/learning',
        title: 'Learning & Certs',
        icon: 'award',
        class: '',
        groupTitle: false,
        role: ['STAFF', 'EMPLOYEE'],
        module: '',
        submenu: []
      }
    ];
  }

  private buildEmployeeSidebar(userRoles: any): void {
    const baseEssRoutes = this.getEmployeePortalRoutes();
    this.sidebarItems = baseEssRoutes;

    this.subs.sink = this.sidebarService.getRouteInfo().subscribe((routes: RouteInfo[]) => {
      const grantedRoutes = this.filterRoutesByAccess(routes, userRoles, true);
      if (grantedRoutes.length > 0) {
        const assignedHeader: RouteInfo = {
          path: '',
          title: 'ASSIGNED ACCESS',
          icon: '',
          class: 'header',
          groupTitle: true,
          role: ['STAFF', 'EMPLOYEE'],
          module: '',
          submenu: []
        };
        this.sidebarItems = [...baseEssRoutes, assignedHeader, ...grantedRoutes];
      } else {
        this.sidebarItems = baseEssRoutes;
      }
    });
  }

  filterRoutesByAccess(routes: RouteInfo[] = [], userRoles: any, requireExplicitModule = false): RouteInfo[] {
    return routes
      .map(route => {
        if (requireExplicitModule && route.groupTitle) {
          return null;
        }

        // Recursively filter submenu first
        const filteredSubmenu = this.filterRoutesByAccess(route.submenu || [], userRoles, requireExplicitModule);

        // For parent containers in employee portal mode, only show if at least one permitted child exists
        if (requireExplicitModule && route.submenu && route.submenu.length > 0) {
          if (filteredSubmenu.length > 0) {
            return {
              ...route,
              submenu: filteredSubmenu
            };
          }
          return null;
        }

        // Check access for current route
        const hasAccess = this.hasAccess(route, userRoles, requireExplicitModule);
        // Return route if:
        // 1. It has access itself, OR
        // 2. Any of its submenus are accessible
        if (hasAccess || filteredSubmenu.length > 0) {
          return {
            ...route,
            submenu: filteredSubmenu
          };
        }

        return null;
      })
      .filter(route => route !== null);
  }

  hasAccess(route: RouteInfo, userRoles: any[], requireExplicitModule = false): boolean {
    if (userRoles?.includes('PATIENT') || localStorage.getItem('loginType') === 'PATIENT') {
      return false;
    }
    // Patient dashboard is strictly for patient login only
    if (route.path === '/dashboard/patient-dashboard' || route.path?.includes('patient-dashboard')) {
      return false;
    }

    const isSupAdmin = userRoles?.some((r: any) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(String(r).toUpperCase()));

    if (requireExplicitModule) {
      const modules = Array.isArray(route.module)
        ? route.module.filter(Boolean)
        : (route.module ? [route.module] : []);
      if (modules.length === 0) {
        return false;
      }
      return modules.some(mod => this.permissionService.hasPermission(mod, 'read'));
    }

    // Define role-specific paths that should not be bypassed by module checks
    const isRoleSpecific = [
      '/dashboard/branch-dashboard',
      '/dashboard/doctor-dashboard',
      '/dashboard/organization-dashboard',
      'patient/patient-list',
      'patient/patient-list-doc'
    ].includes(route.path);

    // 1. Role matching check (if route is role-specific or has no module)
    if (isRoleSpecific || !route.module) {
      if (!route.role || !Array.isArray(route.role) || route.role.length === 0) {
        return false; // If no roles specified, the menu is disabled/hidden
      }
      const hasRoleAccess = route.role.some(role => userRoles?.includes(role));
      if (!hasRoleAccess) {
        return false;
      }
    }

    // 2. Module Permission Check (for all non-SUP-ADMIN users like ADMIN, BRANCH-HEAD, STAFF, DOCTOR)
    // SUP-ADMIN gets all module features; ADMIN and other roles strictly respect permissions from Access Control
    if (!isSupAdmin && route.module) {
      const modules = Array.isArray(route.module) ? route.module : [route.module];
      const hasAtLeastOnePermission = modules.some(mod =>
        this.permissionService.hasPermission(mod, 'read')
      );
      return hasAtLeastOnePermission;
    }

    // For parent/toggle menu routes that have no module but have submenus,
    // return false so they only show if at least one submenu is accessible.
    if (!isSupAdmin && !route.module && route.submenu && route.submenu.length > 0) {
      return false;
    }

    return true;
  }
  get formattedRole(): string {
    if (!this.userRole) return '';
    return this.userRole
      .toLowerCase()
      .replace(/_/g, ' ')          // replace underscores with space
      .replace(/\b\w/g, (c: any) => c.toUpperCase()); // capitalize each word
  }



  initLeftSidebar() {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const _this = this;
    // Set menu height
    _this.setMenuHeight();
    _this.checkStatuForResize(true);
  }
  setMenuHeight() {
    this.innerHeight = window.innerHeight;
    const pinnedOrgHeaderOffset = 112;
    const height = Math.max(240, this.innerHeight - this.headerHeight - pinnedOrgHeaderOffset);
    this.listMaxHeight = height + '';
    this.listMaxWidth = '500px';
  }
  isOpen() {
    return this.bodyTag.classList.contains('overlay-open');
  }
  checkStatuForResize(firstTime: boolean) {
    if (window.innerWidth < 1025) {
      this.renderer.addClass(this.document.body, 'ls-closed');
    } else {
      this.renderer.removeClass(this.document.body, 'ls-closed');
    }
  }
  mouseHover() {
    const body = this.elementRef.nativeElement.closest('body');

    if (body.classList.contains('submenu-closed')) {
      this.renderer.addClass(this.document.body, 'side-closed-hover');
      this.renderer.removeClass(this.document.body, 'submenu-closed');
    }
  }
  mouseOut() {
    const body = this.elementRef.nativeElement.closest('body');

    if (body.classList.contains('side-closed-hover')) {
      this.renderer.removeClass(this.document.body, 'side-closed-hover');
      this.renderer.addClass(this.document.body, 'submenu-closed');
    }
  }
  switchOrganization(org: any) {
    this.userData.organizationId = org.id;
    this.userData.organizationName = org.name;
    localStorage.setItem('currentUser', JSON.stringify(this.userData));
    this.userService.setUser(this.userData);

    this.userData.branchName = org.branchName;

    // Refresh logo for the new organization if path changed
    if (this.userData?.organizationLogoPath) {
      this.getOrgLogoPreview(this.userData.organizationLogoPath);
    }
  }

  getOrgLogoPreview(filePath: string) {
    if (!filePath) return;
    this.commonService.getDocPreview(filePath).subscribe({
      next: (resp: any) => {
        if (resp && resp.uri) {
          const blob = this.convertToBlob(resp.uri, resp.mimeType);
          this.organizationLogoBlobUrl = URL.createObjectURL(blob);
        }
      },
      error: (err: any) => {
        console.error('Error fetching org logo preview:', err);
        this.logoError = true;
      }
    });
  }

  getUserProfilePreview(filePath: string) {
    if (!filePath) return;
    this.commonService.getDocPreview(filePath).subscribe({
      next: (resp: any) => {
        if (resp && resp.uri) {
          const blob = this.convertToBlob(resp.uri, resp.mimeType);
          this.userProfileBlobUrl = URL.createObjectURL(blob);
        }
      },
      error: (err: any) => console.error('Error fetching user profile preview:', err)
    });
  }

  private convertToBlob(uri: string, mimeType: string): Blob {
    const byteCharacters = atob(uri);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType || 'image/png' });
  }

  handleSidebarClockAction(): void {
    if (this.isClockSubmitting) return;
    this.isClockSubmitting = true;
    const isClockedIn = !!this.clockStatus?.clockedIn;
    const obs$ = isClockedIn
      ? this.employeePortalService.clockOut()
      : this.employeePortalService.clockIn();

    obs$.subscribe({
      next: (res: any) => {
        this.isClockSubmitting = false;
        this.snackbarService.showSuccess(res?.message || (isClockedIn ? 'Clocked out successfully' : 'Clocked in successfully'));
      },
      error: (err: any) => {
        this.isClockSubmitting = false;
        this.snackbarService.showError(err?.error?.message || 'Unable to update clock status');
      }
    });
  }

}
