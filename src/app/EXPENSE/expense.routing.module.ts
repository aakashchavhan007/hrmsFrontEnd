import { NgModule } from '@angular/core';
import { Route, RouterModule, Routes } from '@angular/router';
import { TokenAuthGuard } from 'app/_services/auth-guard.service';
import { UserExpenseFormComponent } from './user-expense-form/user-expense-form.component';
import { UserExpenseTableComponent } from './user-expense-table/user-expense-table.component';
export const EXPENSE_ROUTES: Route[] = [
  {
    path: "user-expense-form",
    component: UserExpenseFormComponent,
    canActivate: [TokenAuthGuard],
  },
  {
    path: "user-expense-table",
    component: UserExpenseTableComponent,
    canActivate: [TokenAuthGuard],
  },
 
];