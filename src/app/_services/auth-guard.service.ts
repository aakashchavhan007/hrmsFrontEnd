import { Injectable } from '@angular/core';
import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
  Router,
  NavigationEnd,
} from '@angular/router';
import { filter, Observable } from 'rxjs';
import { AuthService } from 'app/core/service/auth.service';

@Injectable({
  providedIn: 'root',
})
export class TokenAuthGuard implements CanActivate {
  private history: string[] = [];

  constructor(private router: Router, private authService: AuthService) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.history.push(event.urlAfterRedirects);
      });
  }

  getHistory(): string[] {
    return this.history;
  }

  getPreviousUrl(): string | null {
    if (this.history.length > 1) {
      return this.history[this.history.length - 2];
    }
    return null;
  }

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ):
    | Observable<boolean | UrlTree>
    | Promise<boolean | UrlTree>
    | boolean
    | UrlTree {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    const loginRoute =
      typeof localStorage !== 'undefined' && localStorage.getItem('loginType') === 'EMPLOYEE'
        ? '/authentication/employee-signin'
        : '/authentication/signin';

    if (!token) {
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
