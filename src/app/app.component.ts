import { Component, OnInit, OnDestroy } from '@angular/core';
import { Event, Router, NavigationStart, NavigationEnd, RouterModule } from '@angular/router';
import { PageLoaderComponent } from './layout/page-loader/page-loader.component';
import { SharedModule } from './_shared/shared.module';
import { CommonService } from './_services/common.service';
import { SharedLoaderComponent } from './_shared/components/shared-loader/shared-loader.component';
import { AuthService } from './core/service/auth.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterModule, PageLoaderComponent, SharedLoaderComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  currentUrl!: string;
  isLoading = false;
  isSessionExpired = false;
  sessionExpiredMessage = 'Your session has been changed or expired.';
  private sessionSub?: Subscription;
  private sessionMsgSub?: Subscription;

  constructor(
    public _router: Router,
    public commonService: CommonService,
    private authService: AuthService
  ) {
    this._router.events.subscribe((routerEvent: Event) => {
      if (routerEvent instanceof NavigationStart) {
        this.currentUrl = routerEvent.url.substring(
          routerEvent.url.lastIndexOf('/') + 1
        );
      }
      if (routerEvent instanceof NavigationEnd) {
        /* empty */
      }
      window.scrollTo(0, 0);
    });

    this.commonService.loaderState$.subscribe(state => {
      this.isLoading = state;
    });
  }

  ngOnInit(): void {
    this.sessionSub = this.authService.sessionExpired$.subscribe((expired: boolean) => {
      this.isSessionExpired = expired;
    });
    this.sessionMsgSub = this.authService.sessionExpiredMessage$.subscribe((msg: string) => {
      if (msg) {
        this.sessionExpiredMessage = msg;
      }
    });
  }

  ngOnDestroy(): void {
    this.sessionSub?.unsubscribe();
    this.sessionMsgSub?.unsubscribe();
  }

  onRefreshSession(): void {
    this.authService.confirmSessionTermination();
  }
}

