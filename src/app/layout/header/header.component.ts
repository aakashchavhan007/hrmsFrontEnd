import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Component,
  Inject,
  ElementRef,
  OnInit,
  Renderer2,
  DOCUMENT
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ConfigService } from '@config';
import { UnsubscribeOnDestroyAdapter } from '@shared';
import {
  InConfiguration,
  LanguageService,
  AuthService,
  RightSidebarService,
} from '@core';
import { NgScrollbar } from 'ngx-scrollbar';
import { MatMenuModule } from '@angular/material/menu';
import { FeatherIconsComponent } from '../../shared/components/feather-icons/feather-icons.component';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { UserServiceService } from 'app/_services/user-service.service';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { EmployeePortalService } from 'app/employee-portal/employee-portal.service';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of, catchError, interval } from 'rxjs';
import moment from 'moment';

interface Notifications {
  id: number;
  title?: string;
  message: string;
  time: string;
  icon: string;
  color: string;
  status: string;
  targetRoute?: string;
  isRead?: string;
}

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  imports: [
    // RouterLink,
    NgClass,
    FormsModule,
    NgScrollbar,
    MatButtonModule,
    FeatherIconsComponent,
    MatMenuModule
  ],
  providers: [RightSidebarService]
})
export class HeaderComponent
  extends UnsubscribeOnDestroyAdapter
  implements OnInit {
  public config!: InConfiguration;
  isNavbarCollapsed = true;
  isNavbarShow = true;
  flagvalue: string | string[] | undefined;
  countryName: string | string[] = [];
  langStoreValue?: string;
  defaultFlag?: string;
  isOpenSidebar?: boolean;
  docElement?: HTMLElement;
  isFullScreen = false;
  constructor(
    @Inject(DOCUMENT) private document: Document,
    private renderer: Renderer2,
    public elementRef: ElementRef,
    private rightSidebarService: RightSidebarService,
    private configService: ConfigService,
    private authService: AuthService,
    private router: Router,
    public languageService: LanguageService,
    public userService: UserServiceService,
    private masterService: MasterServiceService,
    private employeePortalService: EmployeePortalService
  ) {
    super();
  }
  listLang = [
    { text: 'English', flag: 'assets/images/flags/us.jpg', lang: 'en' },
    { text: 'Spanish', flag: 'assets/images/flags/spain.jpg', lang: 'es' },
    { text: 'German', flag: 'assets/images/flags/germany.jpg', lang: 'de' },
  ];
  notifications: Notifications[] = [];
  unreadCount = 0;
  userData: any;
  isEmployeePortal = false;
  directorySearchTerm = '';
  directoryResults: any[] = [];
  showDirectoryDropdown = false;
  clockStatus: any = null;
  private directorySearchSubject = new Subject<string>();

  ngOnInit() {
    this.config = this.configService.configData;
    this.docElement = document.documentElement;
    this.userData = JSON.parse(localStorage.getItem('currentUser') || '{}');
    this.isEmployeePortal = localStorage.getItem('loginType') === 'EMPLOYEE';

    if (this.isEmployeePortal) {
      this.subs.sink = this.employeePortalService.clockStatus$.subscribe((s) => {
        this.clockStatus = s;
      });
      this.subs.sink = this.directorySearchSubject
        .pipe(
          debounceTime(300),
          distinctUntilChanged(),
          switchMap((term) => {
            if (!term || !term.trim()) {
              return of([]);
            }
            return this.employeePortalService.searchDirectory(term.trim()).pipe(catchError(() => of([])));
          })
        )
        .subscribe((rows) => {
          this.directoryResults = Array.isArray(rows) ? rows : [];
          this.showDirectoryDropdown = !!this.directorySearchTerm.trim();
        });
    }

    this.langStoreValue = localStorage.getItem('lang') as string;
    const val = this.listLang.filter((x) => x.lang === this.langStoreValue);
    this.countryName = val.map((element) => element.text);
    if (val.length === 0) {
      if (this.flagvalue === undefined) {
        this.defaultFlag = 'assets/images/flags/us.jpg';
      }
    } else {
      this.flagvalue = val.map((element) => element.flag);
    }
    this.userService.user$.subscribe(user => {
      if (user) {
        this.userData = JSON.parse(localStorage.getItem('currentUser') || '');
        this.loadNotifications();
      }
    });

    this.loadNotifications();
    this.subs.sink = interval(60000).subscribe(() => {
      this.loadNotifications();
    });

  }

  loadNotifications(): void {
    const token = localStorage.getItem('token');
    if (!token) return;
    this.masterService.getMyNotifications().subscribe({
      next: (res: any) => {
        const rows = Array.isArray(res?.notifications) ? res.notifications : [];
        this.notifications = rows.map((n: any) => ({
          id: n.id,
          title: n.title || '',
          message: n.message || n.title || '',
          time: n.createDtTm ? moment(n.createDtTm).fromNow() : 'just now',
          icon: n.icon || 'notifications',
          color: n.color || 'nfc-blue',
          status: n.isRead === 'Y' ? 'msg-read' : 'msg-unread',
          targetRoute: n.targetRoute || '',
          isRead: n.isRead || 'N',
        }));
        this.unreadCount = Number(res?.unreadCount || 0);
      },
      error: () => {},
    });
  }

  onNotificationClick(n: Notifications): void {
    if (n.id && n.isRead !== 'Y') {
      n.isRead = 'Y';
      n.status = 'msg-read';
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.masterService.markNotificationRead(n.id).subscribe({ error: () => {} });
    }
    if (n.targetRoute) {
      this.router.navigate([n.targetRoute]);
    }
  }

  markAllNotificationsRead(event: Event): void {
    event.stopPropagation();
    if (this.unreadCount === 0) return;
    this.notifications = this.notifications.map((n) => ({ ...n, isRead: 'Y', status: 'msg-read' }));
    this.unreadCount = 0;
    this.masterService.markAllNotificationsRead().subscribe({ error: () => {} });
  }

  dismissNotification(event: Event, n: Notifications): void {
    event.stopPropagation();
    if (!n.id) return;
    const wasUnread = n.isRead !== 'Y';
    this.notifications = this.notifications.filter((item) => item.id !== n.id);
    if (wasUnread) {
      this.unreadCount = Math.max(0, this.unreadCount - 1);
    }
    this.masterService.dismissNotification(n.id).subscribe({ error: () => {} });
  }

  callFullscreen() {
    if (!this.isFullScreen) {
      if (this.docElement?.requestFullscreen != null) {
        this.docElement?.requestFullscreen();
      }
    } else {
      document.exitFullscreen();
    }
    this.isFullScreen = !this.isFullScreen;
  }
  setLanguage(text: string, lang: string, flag: string) {
    this.countryName = text;
    this.flagvalue = flag;
    this.langStoreValue = lang;
    this.languageService.setLanguage(lang);
  }
  mobileMenuSidebarOpen(event: Event, className: string) {
    const hasClass = (event.target as HTMLInputElement).classList.contains(
      className
    );
    if (hasClass) {
      this.renderer.removeClass(this.document.body, className);
    } else {
      this.renderer.addClass(this.document.body, className);
    }
  }
  callSidemenuCollapse() {
    const hasClass = this.document.body.classList.contains('side-closed');
    if (hasClass) {
      this.renderer.removeClass(this.document.body, 'side-closed');
      this.renderer.removeClass(this.document.body, 'submenu-closed');
      localStorage.setItem('collapsed_menu', 'false');
    } else {
      this.renderer.addClass(this.document.body, 'side-closed');
      this.renderer.addClass(this.document.body, 'submenu-closed');
      localStorage.setItem('collapsed_menu', 'true');
    }
  }
  get nameInitials(): string {
    const name = this.userData?.fullName?.trim();
    if (!name) return '';

    const parts = name.split(/\s+/); // handles multiple spaces
    const firstInitial = parts[0]?.charAt(0) ?? '';
    const lastInitial = parts.length > 1
      ? parts[parts.length - 1].charAt(0)
      : '';

    return (firstInitial + lastInitial).toUpperCase();
  }


  goProfile() {
    if (localStorage.getItem('loginType') === 'EMPLOYEE') {
      this.router.navigate(['/employee-portal/profile']);
    } else {
      this.router.navigate(['masters/user-profile']);
    }
  }

  onDirectoryInput(val: string) {
    this.directorySearchTerm = val;
    if (!val || !val.trim()) {
      this.directoryResults = [];
      this.showDirectoryDropdown = false;
      return;
    }
    this.directorySearchSubject.next(val);
  }

  closeDirectoryDropdown() {
    setTimeout(() => {
      this.showDirectoryDropdown = false;
    }, 180);
  }

  goEssAttendance() {
    this.router.navigate(['/employee-portal/attendance']);
  }

  goEssLeave() {
    this.router.navigate(['/employee-portal/leave']);
  }

  goEssHoliday() {
    this.router.navigate(['/employee-portal/holiday']);
  }

  goChangePassword() {
    this.router.navigate(['masters/change-password']);
  }

  goSettings() {
    if (localStorage.getItem('loginType') === 'EMPLOYEE') {
      this.router.navigate(['/employee-portal/profile']);
    } else {
      this.router.navigate(['masters/user-profile']);
    }
  }

  logout() {
    const loginType = localStorage.getItem('loginType');
    const isPatient = loginType === 'PATIENT';
    const isEmployee = loginType === 'EMPLOYEE';
    this.subs.sink = this.authService.logout().subscribe((res) => {
      if (!res.success) {
        if (isPatient) {
          this.router.navigate(['/authentication/patient-signin']);
        } else if (isEmployee) {
          this.router.navigate(['/authentication/employee-signin']);
        } else {
          this.router.navigate(['/authentication/signin']);
        }
      }
    });
  }
}
