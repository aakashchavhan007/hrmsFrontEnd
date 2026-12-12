import { AuthService } from '../service/auth.service';
import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CommonService } from 'app/_services/common.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private authenticationService: AuthService, private commonService: CommonService) { }

  intercept(
    request: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((err) => {
        this.commonService.stopLoader();
        if (err.status === 401) {
          const isAuthPage = typeof window !== 'undefined' && window.location.hash.includes('/authentication/');
          const hasToken = typeof localStorage !== 'undefined' && !!localStorage.getItem('token');

          if (hasToken && !isAuthPage) {
            this.authenticationService.triggerSessionExpiredPopup(
              'Your session has been changed or expired.',
              'session_changed'
            );
          } else if (!isAuthPage) {
            this.authenticationService.logout();
            location.reload();
          }
        }

        const rawStringError = typeof err?.error === 'string' && err.error.trim().length > 0 && !err.error.trim().startsWith('<')
          ? err.error.trim()
          : null;
        const error = err?.error?.message || rawStringError || err?.message || err?.statusText || 'Request failed';
        return throwError(error);
      })
    );
  }
}
