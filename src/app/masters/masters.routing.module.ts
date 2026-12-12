import { Route } from '@angular/router';
import { AcessControlComponent } from './acess-control/acess-control.component';
import { ModuleListComponent } from './module-list/module-list.component';
import { ModuleFormComponent } from './module-list/module-form/module-form.component';
import { UserStaffFormComponent } from './users/user-staff-list/user-staff-form/user-staff-form.component';
import { UserStaffListComponent } from './users/user-staff-list/user-staff-list.component';
import { UserListComponent } from './users/user-list/user-list.component';
import { UserFormComponent } from './users/user-list/user-form/user-form.component';
import { TokenAuthGuard } from 'app/_services/auth-guard.service';
import { BranchComponent } from './branch/branch.component';
import { AddBranchComponent } from './branch/add-branch/add-branch.component';
import { StateComponent } from './state/state.component';
import { AddStateComponent } from './state/add-state/add-state.component';
import { AddDistrictComponent } from './district/add-district/add-district.component';
import { DistrictComponent } from './district/district.component';
import { TalukaListComponent } from './taluka-list/taluka-list.component';
import { AddTalukaComponent } from './taluka-list/add-taluka/add-taluka.component';
import { ProfilePageComponent } from './profile-page/profile-page.component';
import { ChangePasswordComponent } from './change-password/change-password.component';
import { AdminListComponent } from './users/admin-list/admin-list.component';
import { SuperAdminListComponent } from './users/super-admin-list/super-admin-list.component';
import { SuperAdminFormComponent } from './users/super-admin-list/super-admin-form/super-admin-form.component';
import { AdminFormComponent } from './users/admin-list/admin-form/admin-form.component';
import { BranchManagerListComponent } from './users/branch-manager-list/branch-manager-list.component';
import { BranchManagerFormComponent } from './users/branch-manager-list/branch-manager-form/branch-manager-form.component';
import { VendorManagerListComponent } from './users/vendor-manager-list/vendor-manager-list.component';
import { VendorMasterFormComponent } from './users/vendor-manager-list/vendor-master-form/vendor-master-form.component';
import { HeadBranchListComponent } from './head-branch-list/head-branch-list.component';
import { HeadBranchFormComponent } from './head-branch-list/head-branch-form/head-branch-form.component';
import { VerifyUserComponent } from './users/verify-user/verify-user.component';
import { NewUserStaffFormComponent } from './users/user-staff-list/new-user-staff-form/new-user-staff-form.component';
import { PaymentModeDetailsComponent } from './payment-mode-details/payment-mode-details.component';
import { PaymentModeDetailsFormComponent } from './payment-mode-details/payment-mode-details-form/payment-mode-details-form.component';
import { MstDocumentTypeFormComponent } from './mst-document-type/mst-document-type-form/mst-document-type-form.component';
import { MstDocumentTypeComponent } from './mst-document-type/mst-document-type.component';
import { MstServiceTypeComponent } from './mst-service-type/mst-service-type.component';
import { MstServiceTypeFormComponent } from './mst-service-type/mst-service-type-form/mst-service-type-form.component';
import { MstServiceComponent } from './mst-service/mst-service.component';
import { MstServiceFormComponent } from './mst-service/mst-service-form/mst-service-form.component';
import { MstBranchServiceMappingComponent } from './mst-branch-service-mapping/mst-branch-service-mapping.component';
import { MstBranchServiceMappingFormComponent } from './mst-branch-service-mapping/mst-branch-service-mapping-form/mst-branch-service-mapping-form.component';
import { MstPlanComponent } from './mst-plan/mst-plan.component';
import { MstPlanFormComponent } from './mst-plan/mst-plan-form/mst-plan-form.component';
import { PlanServiceMappingComponent } from './plan-service-mapping/plan-service-mapping.component';
import { PlanServiceMappingFormComponent } from './plan-service-mapping/plan-service-mapping-form/plan-service-mapping-form.component';
import { BranchPlanMappingComponent } from './branch-plan-mapping/branch-plan-mapping.component';
import { BranchPlanMappingFormComponent } from './branch-plan-mapping/branch-plan-mapping-form/branch-plan-mapping-form.component';
import { MstReminderComponent } from './mst-reminder/mst-reminder.component';
import { MstReminderFormComponent } from './mst-reminder/mst-reminder-form/mst-reminder-form.component';
import { MstCouponComponent } from './mst-coupon/mst-coupon.component';
import { MstCouponFormComponent } from './mst-coupon/mst-coupon-form/mst-coupon-form.component';
import { BranchSubscriptionComponent } from './branch-subscription/branch-subscription.component';
import { BranchSubscriptionFormComponent } from './branch-subscription/branch-subscription-form/branch-subscription-form.component';
import { CategoryMasterComponent } from './category-master/category-master.component';
import { CategoryMasterFormComponent } from './category-master/category-master-form/category-master-form.component';
import { LoanListComponent } from './loan-list/loan-list.component';
import { LoanFormComponent } from './loan-form/loan-form.component';
import { LoanEmiScheduleComponent } from './loan-emi-schedule/loan-emi-schedule.component';
import { BankMasterComponent } from './bank-master/bank-master.component';
import { BankMasterFormComponent } from './bank-master/bank-master-form/bank-master-form.component';
import { BankBranchMasterComponent } from './bank-branch-master/bank-branch-master.component';
import { BankBranchFormComponent } from './bank-branch-master/bank-branch-form/bank-branch-form.component';
import { OrgMessageTemplateComponent } from './org-message-template/org-message-template.component';
import { DepartmentMasterComponent } from './department-master/department-master.component';
import { DepartmentMasterFormComponent } from './department-master/department-master-form/department-master-form.component';
import { DesignationMasterComponent } from './designation-master/designation-master.component';
import { DesignationMasterFormComponent } from './designation-master/designation-master-form/designation-master-form.component';
import { EmployeeMasterComponent } from './employee-master/employee-master.component';
import { EmployeeMasterFormComponent } from './employee-master/employee-master-form/employee-master-form.component';
import { HolidayMasterComponent } from './holiday-master/holiday-master.component';
import { ShiftMasterComponent } from './shift-master/shift-master.component';
import { ShiftAssignmentComponent } from './shift-assignment/shift-assignment.component';

export const MASTER_ROUTES: Route[] = [
  {
    path: 'access-control',
    component: AcessControlComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'module-list',
    component: ModuleListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'module-form',
    component: ModuleFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'staff-registration',
    component: NewUserStaffFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'staff-list',
    component: UserStaffListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'user-list',
    component: UserListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'user-form',
    component: UserFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'state-list',
    component: StateComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'state-form',
    component: AddStateComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-list',
    component: BranchComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-form',
    component: AddBranchComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'district-form',
    component: AddDistrictComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'district-list',
    component: DistrictComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'taluka-list',
    component: TalukaListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'taluka-form',
    component: AddTalukaComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'user-profile',
    component: ProfilePageComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'change-password',
    component: ChangePasswordComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'super-admin-list',
    component: SuperAdminListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'super-admin-form',
    component: SuperAdminFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'admin-list',
    component: AdminListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'admin-form',
    component: AdminFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-manager-list',
    component: BranchManagerListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-manager-form',
    component: BranchManagerFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'vendor-list',
    component: VendorManagerListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'vendor-form',
    component: VendorMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'head-branch-list',
    component: HeadBranchListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'head-branch-form',
    component: HeadBranchFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'verify-user-form',
    component: VerifyUserComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'payment-mode-details',
    component: PaymentModeDetailsComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'payment-mode-details-form',
    component: PaymentModeDetailsFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'document-type-form',
    component: MstDocumentTypeFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'document-type',
    component: MstDocumentTypeComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'service-type',
    component: MstServiceTypeComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'service-type-form',
    component: MstServiceTypeFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'service',
    component: MstServiceComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'service-form',
    component: MstServiceFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-service-mapping',
    component: MstBranchServiceMappingComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-service-mapping-form',
    component: MstBranchServiceMappingFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'plan',
    component: MstPlanComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'plan-form',
    component: MstPlanFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'plan-service-mapping',
    component: PlanServiceMappingComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'plan-service-mapping-form',
    component: PlanServiceMappingFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-plan-mapping',
    component: BranchPlanMappingComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-plan-mapping-form',
    component: BranchPlanMappingFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'reminder',
    component: MstReminderComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'reminder-form',
    component: MstReminderFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'coupon',
    component: MstCouponComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'coupon-form',
    component: MstCouponFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-subscription',
    component: BranchSubscriptionComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'branch-subscription-form',
    component: BranchSubscriptionFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'category-master',
    component: CategoryMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'category-master-form',
    component: CategoryMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'loans',
    component: LoanListComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'loans-form',
    component: LoanFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'loans-emi-schedule',
    component: LoanEmiScheduleComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'bank',
    component: BankMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'bank-form',
    component: BankMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'bank-branch',
    component: BankBranchMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'bank-branch-form',
    component: BankBranchFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'message-templates',
    component: OrgMessageTemplateComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'department',
    component: DepartmentMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'department-master',
    component: DepartmentMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'department-form',
    component: DepartmentMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'designation',
    component: DesignationMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'designation-master',
    component: DesignationMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'designation-form',
    component: DesignationMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'employee',
    component: EmployeeMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'employee-master',
    component: EmployeeMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'employee-form',
    component: EmployeeMasterFormComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'holiday',
    component: HolidayMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'holiday-master',
    component: HolidayMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'shift',
    component: ShiftMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'shift-master',
    component: ShiftMasterComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'shift-assignment',
    component: ShiftAssignmentComponent,
    canActivate: [TokenAuthGuard]
  },
  {
    path: 'employee-shift-assignment',
    component: ShiftAssignmentComponent,
    canActivate: [TokenAuthGuard]
  },
];
