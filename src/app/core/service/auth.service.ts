import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { BehaviorSubject, map, Observable, of, throwError } from 'rxjs';
import { User } from '../models/user';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  public currentUserSubject: BehaviorSubject<User>;
  public currentUser: Observable<User>;

 
  public readonly INACTIVITY_LIMIT_MS = 20 * 60 * 1000; // 20 minutes
  private lastActivityThrottle = 0;
  private inactivityCheckInterval: any = null;
  private activityListenersAttached = false;
  private onUserActivityBound = () => this.recordUserActivity();
  private autoLogoutTimer: any = null;

  private sessionExpiredSubject = new BehaviorSubject<boolean>(false);
  public sessionExpired$ = this.sessionExpiredSubject.asObservable();
  private sessionExpiredMessageSubject = new BehaviorSubject<string>(
    'Your session has been changed or expired.'
  );
  public sessionExpiredMessage$ = this.sessionExpiredMessageSubject.asObservable();
  public isSessionExpired = false;
  public sessionTerminationReason: 'inactivity' | 'session_changed' = 'session_changed';
  private heartbeatInterval: any = null;

  constructor(private http: HttpClient) {
    this.currentUserSubject = new BehaviorSubject<User>(
      JSON.parse(localStorage.getItem('currentUser') || '{}')
    );
    this.currentUser = this.currentUserSubject.asObservable();

    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      if (this.isTokenExpired(token) || this.isInactiveTimeout()) {
        this.logout();
      } else {
        this.startSessionHeartbeat();
        this.startInactivityTracker();
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === 'token') {
          if (!event.newValue) {
            if (!this.isSessionExpired) {
              this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
            }
          } else if (event.oldValue && event.newValue !== event.oldValue) {
            if (!this.isSessionExpired) {
              this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
            }
          }
        }
      });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && localStorage.getItem('token') && !this.isSessionExpired) {
          if (this.isInactiveTimeout()) {
            this.triggerSessionExpiredPopup('Your session has expired due to 20 minutes of inactivity.', 'inactivity');
            return;
          }
          if (this.isTokenExpired()) {
            this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
            return;
          }
          this.checkSession().subscribe({
            error: (err) => {
              if (err?.status === 401 || err === 'SESSION_TERMINATED' || err?.error?.error === 'SESSION_TERMINATED') {
                this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
              }
            }
          });
        }
      });
    }
  }

  public get currentUserValue(): User {
    return this.currentUserSubject.value;
  }

  isTokenExpired(token?: string | null): boolean {
    const jwt = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null);
    if (!jwt) return true;
    try {
      const parts = jwt.split('.');
      if (parts.length !== 3) return true;
      let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      while (base64.length % 4) {
        base64 += '=';
      }
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const parsed = JSON.parse(jsonPayload);
      if (typeof parsed.exp === 'number') {
        return parsed.exp * 1000 <= Date.now();
      }
      return false;
    } catch {
      return true;
    }
  }

  isInactiveTimeout(): boolean {
    if (typeof localStorage === 'undefined') return false;
    const token = localStorage.getItem('token');
    if (!token) return false;
    const lastStr = localStorage.getItem('last_activity_time');
    if (!lastStr) return false;
    const last = parseInt(lastStr, 10);
    if (isNaN(last)) return false;
    return (Date.now() - last) > this.INACTIVITY_LIMIT_MS;
  }

  recordUserActivity(force: boolean = false) {
    const now = Date.now();
    if (force || now - this.lastActivityThrottle > 5000) {
      this.lastActivityThrottle = now;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('token')) {
        localStorage.setItem('last_activity_time', now.toString());
      }
    }
  }

  startInactivityTracker() {
    this.stopInactivityTracker();
    this.recordUserActivity(true);

    if (typeof window !== 'undefined' && !this.activityListenersAttached) {
      const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
      events.forEach((evt) => {
        window.addEventListener(evt, this.onUserActivityBound, { passive: true });
      });
      this.activityListenersAttached = true;
    }

    this.inactivityCheckInterval = setInterval(() => {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        this.stopInactivityTracker();
        return;
      }

      if (this.isSessionExpired) {
        return;
      }

      if (this.isInactiveTimeout()) {
        this.triggerSessionExpiredPopup('Your session has expired due to 20 minutes of inactivity.', 'inactivity');
        return;
      }

      if (this.isTokenExpired(token)) {
        this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
        return;
      }
    }, 15000);
  }

  stopInactivityTracker() {
    if (this.inactivityCheckInterval) {
      clearInterval(this.inactivityCheckInterval);
      this.inactivityCheckInterval = null;
    }
    if (typeof window !== 'undefined' && this.activityListenersAttached) {
      const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
      events.forEach((evt) => {
        window.removeEventListener(evt, this.onUserActivityBound);
      });
      this.activityListenersAttached = false;
    }
  }

  triggerSessionExpiredPopup(
    message: string = 'Your session has been changed or expired.',
    reason: 'inactivity' | 'session_changed' = 'session_changed'
  ) {
    const token = localStorage.getItem('token');
    const hash = (typeof window !== 'undefined' && window.location.hash) ? window.location.hash : '';
    // Do not trigger on authentication screens or when not logged in
    if (!token && hash.includes('/authentication/')) {
      return;
    }

    if (this.isSessionExpired) {
      return;
    }

    this.isSessionExpired = true;
    this.sessionTerminationReason = reason;
    this.sessionExpiredMessageSubject.next(message);
    this.sessionExpiredSubject.next(true);
    this.stopSessionHeartbeat();
    this.stopInactivityTracker();

    if (this.autoLogoutTimer) {
      clearTimeout(this.autoLogoutTimer);
    }
    this.autoLogoutTimer = setTimeout(() => {
      if (this.isSessionExpired) {
        this.confirmSessionTermination();
      }
    }, 60000);
  }

  confirmSessionTermination() {
    if (this.autoLogoutTimer) {
      clearTimeout(this.autoLogoutTimer);
      this.autoLogoutTimer = null;
    }
    const isEmployee = localStorage.getItem('loginType') === 'EMPLOYEE';
    const reasonParam = this.sessionTerminationReason === 'inactivity' ? 'session_expired' : 'concurrent_login';
    this.isSessionExpired = false;
    this.sessionExpiredSubject.next(false);
    this.stopSessionHeartbeat();
    this.stopInactivityTracker();
    this.logout();
    window.location.href = `#/authentication/${isEmployee ? 'employee-signin' : 'signin'}?reason=${reasonParam}`;
    location.reload();
  }

  login(username: string, password: string, mode: string = 'PORTAL', forceLogin: boolean = false): Observable<any> {
    const headers = new HttpHeaders({
      'Mode': mode,
    });
    return this.http.post<any>(
      `${environment.apiUrl}/auth/signin`,
      {
        username,
        password,
        forceLogin,
      },
      { headers }
    );
  }

  checkSession(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/auth/check-session`);
  }

  startSessionHeartbeat() {
    this.stopSessionHeartbeat();
    this.startInactivityTracker();
    // Check every 25 seconds for visible tabs to detect concurrent logins without saturating the DB
    this.heartbeatInterval = setInterval(() => {
      const token = localStorage.getItem('token');
      const isVisible = typeof document === 'undefined' || !document.hidden;
      if (token && !this.isSessionExpired && isVisible) {
        if (this.isInactiveTimeout()) {
          this.triggerSessionExpiredPopup('Your session has expired due to 20 minutes of inactivity.', 'inactivity');
          return;
        }
        if (this.isTokenExpired(token)) {
          this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
          return;
        }
        this.checkSession().subscribe({
          error: (err) => {
            if (err?.status === 401 || err === 'SESSION_TERMINATED' || err?.error?.error === 'SESSION_TERMINATED') {
              this.triggerSessionExpiredPopup('Your session has been changed or expired.', 'session_changed');
            }
          }
        });
      }
    }, 25000);
  }

  stopSessionHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  ok(body?: {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    token: string;
  }) {
    return of(new HttpResponse({ status: 200, body }));
  }
  error(message: string) {
    return throwError(message);
  }

  logout() {
    this.stopSessionHeartbeat();
    this.stopInactivityTracker();
    if (this.autoLogoutTimer) {
      clearTimeout(this.autoLogoutTimer);
      this.autoLogoutTimer = null;
    }
    const token = localStorage.getItem('token');
    if (token) {
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({
        error: () => {}
      });
    }

    // Preserve UI preferences, theme, and user settings across sessions
    const preservedPrefixes = [
      'lh_',
      'patient_portal_',
      'portal_visibility_',
      'user_setting_',
      'choose_',
      'theme',
      'menuOption',
      'isRtl',
      'collapsed_menu',
      'selected_branch',
      'selected_organization'
    ];
    const preservedData: { [key: string]: string } = {};

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && preservedPrefixes.some(p => key.startsWith(p) || key === p)) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          preservedData[key] = val;
        }
      }
    }

    localStorage.clear();

    // Restore preserved preferences & user settings
    Object.keys(preservedData).forEach(k => {
      localStorage.setItem(k, preservedData[k]);
    });

    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('roles');
    localStorage.removeItem('permissions');
    localStorage.removeItem('last_activity_time');

    this.currentUserSubject.next({} as User);
    return of({ success: false });
  }


  signUp(userDetails: any) {
    
    return (
      this.http
        .post<User>(`${environment.apiUrl}/auth/register`, {
          ...userDetails,
        })
        //  userDetails.username,
        //   userDetails.password
        .pipe(
          map((user: any) => {
            
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUserSubject.next(user);
            return user;
          })
        )
    );
  }
  sendOtpNewRegistration(userDetails: any) {
    return this.http
      .post<User>(`${environment.apiUrl}/auth/sendOtpNewRegistration`, {
        ...userDetails,
      });
  }

  // 3-Step Registration Endpoints
  registerSendOtp(payload: { firstName: string; lastName: string; email: string; mobileNo: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/register/send-otp`, payload);
  }

  registerVerifyOtp(payload: { email: string; otp: number }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/register/verify-otp`, payload);
  }

  registerComplete(payload: { verifiedToken: string; password: string; cpassword: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/register/complete`, payload);
  }
  changePassword(payload: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/changePassword`, payload);
  }

  forgetPasswordSendOtp(email: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/forgetPasswordSendOtp`, { email });
  }

  forgotPasswordVerifyOtp(email: string, otp: number): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/forgotPasswordVerifyOtp`, { email, otp });
  }

  forgotPasswordChangePassword(email: string, newPassword: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/forgotPasswordChangePassword`, { email, newPassword });
  }

  sendPatientOtp(data: { email?: string | null; mobileNo?: string | null; isRegistration?: boolean }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/patient/send-otp`, data);
  }

  verifyPatientOtp(data: { email?: string | null; mobileNo?: string | null; otp: number | string; isRegistration?: boolean }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/patient/verify-otp`, data);
  }

  selectPatientProfile(data: { identityToken: string; patientId: number }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/patient/select-profile`, data);
  }

  // Patient Password Login
  patientPasswordLogin(username: string, password: string): Observable<any> {
    return this.http.post<any>(
      `${environment.apiUrl}/auth/patient/signin`,
      { username, password }
    );
  }

  // Patient Reset Password (after OTP verification)
  patientResetPassword(payload: { email?: string | null; mobileNo?: string | null; newPassword: string; confirmPassword: string }): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/patient/reset-password`, payload);
  }
}
