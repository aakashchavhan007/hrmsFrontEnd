import { Route } from "@angular/router";
import { LedgerReportComponent } from "./ledger-report/ledger-report.component";
import { TokenAuthGuard } from "app/_services/auth-guard.service";

export const REPORT_ROUTES: Route[] = [
  {
    path: "ledger-report",
    component: LedgerReportComponent,
    canActivate: [TokenAuthGuard],
  },
];
