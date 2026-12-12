import { Injectable } from '@angular/core';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

import { AuthService } from '../service/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard {
  constructor(private authService: AuthService, private router: Router) { }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    const currentUser = this.authService.currentUserValue;

    const loginRoute =
      typeof localStorage !== 'undefined' && localStorage.getItem('loginType') === 'EMPLOYEE'
        ? '/authentication/employee-signin'
        : '/authentication/signin';

    if (!token || !currentUser || !currentUser.token) {
      this.authService.logout();
      this.router.navigate([loginRoute]);
      return false;
    }

    if (this.authService.isTokenExpired(token)) {
      this.authService.logout();
      this.router.navigate([loginRoute], { queryParams: { reason: 'token_expired' } });
      return false;
    }

    if (this.authService.isInactiveTimeout()) {
      this.authService.logout();
      this.router.navigate([loginRoute], { queryParams: { reason: 'session_expired' } });
      return false;
    }

    this.authService.recordUserActivity();
    return true;
  }
}
