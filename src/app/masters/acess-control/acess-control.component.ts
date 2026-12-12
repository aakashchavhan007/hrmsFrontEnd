import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MasterServiceService } from '../_service/master-service.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { CommonService } from 'app/_services/common.service';
import { PermissionServiceService } from 'app/_services/permission-service.service';
import { SharedModule } from 'app/_shared/shared.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of, catchError, finalize, Subscription } from 'rxjs';

export interface ModulePermission {
  read: boolean;
  write: boolean;
  update: boolean;
  delete: boolean;
}

export interface AccessModule {
  id: any;
  staffId: any;
  key: string;
  label: string;
  moduleId: any;
  permissions: ModulePermission;
}

export interface BackendModule {
  id: number;
  moduleKey: string;
  moduleName: string;
}

@Component({
  selector: 'app-acess-control',
  templateUrl: './acess-control.component.html',
  styleUrls: ['./acess-control.component.scss'],
  imports: [
    SharedModule, NgxDatatableModule
  ]
})
export class AcessControlComponent implements OnInit, OnDestroy {
  userList: any[] = [];
  form!: FormGroup;
  currentUser: any = null;
  isLoadingUsers: boolean = false;
  private userFetchSub?: Subscription;
  selectedUser: any = null;
  hasSavedPermissions: boolean = false;
  allExpanded: boolean = true;
  moduleSearch: string = '';
  showOnlyAssigned: boolean = false;
  isSupAdmin: boolean = false;
  isAdmin: boolean = false;

  accessModules: AccessModule[] = [];

  moduleGroups: { [groupName: string]: string[] } = {
    'Master Configuration': [
      'state_master', 'district_master', 'taluka_master', 'document_type', 
      'access_control', 'message_template_master', 'message_templates', 'module_master', 'payment_config', 
      'service_type', 'service', 'branch_service_mapping', 'plan', 
      'plan_service_mapping', 'branch_plan_mapping', 'reminder_master', 
      'coupon_master', 'branch_subscription', 'my_loans', 
      'department_master', 'designation_master', 'employee_master', 'mst_employee',
      'organization', 'branch', 'organization_dashboard', 'branch_dashboard'
    ],
    'Doctor Management': [
      'doctor_commission', 'doctor_commission_master', 'doctor_commission_transaction', 
      'doctor_settlement_master', 'doctor_settlement', 'doctor_commission_settlement',
      'doctor_master', 'refered_by', 'doctor_config'
    ],
    'User Management': [
      'super_admin_master', 'admin_master', 'branch_manager_master', 
      'staff_master', 'user_master', 'vendor_master', 
      'bank_master', 'bank branch master', 'outsource_lab_master', 'users'
    ],
    'Inventory Management': [
      'inventory_management', 'category_master', 'unit_master', 
      'supplier_master', 'warehouse_master', 'item_master', 
      'patient_inventory_master', 'purchase_master', 'stock_issue_master', 
      'stock_adjustment_master', 'stock_ledger_master', 'current_stock_master'
    ],
    'Test Configuration': [
      'test_master', 'branch_test_master', 'branch_profile_master', 
      'outsource_lab_test_master', 'outsource_lab_ledger', 'tests'
    ],
    'Form Builder': [
      'test_parameter_type', 'report_type', 'report_row_type', 'test_form_builder', 'form_builder'
    ],
    'Patient Management': [
      'patient_doc', 'patients_doc', 'patient_master_doc',
      'patient_master', 'patient', 'patient_dashboard', 'patientDashboard'
    ],
    'Expense Management': [
      'expense'
    ],
    'HRMS (Human Resource)': [
      'leave_type', 'leave_allocation', 'leave_applications', 'leave_application',
      'leave-applications', 'leave-application', 'leave_application_list',
      'attendance', 'salary_dashboard', 'salary_structure', 'advance_salary',
      'holiday_master', 'holiday',
      'department_master', 'designation_master', 'employee_master', 'mst_employee',
      'shift_master', 'shift', 'shift_assignment', 'employee_shift_assignment',
      'hrms'
    ],
    'Reports': [
      'ledger', 'patient_summary', 'referral_summary', 'referral_details', 'reports'
    ]
  };

  get groupedModules(): { name: string, modules: AccessModule[] }[] {
    const groups: { [key: string]: AccessModule[] } = {
      'Master Configuration': [],
      'Doctor Management': [],
      'User Management': [],
      'Inventory Management': [],
      'Test Configuration': [],
      'Form Builder': [],
      'Patient Management': [],
      'Expense Management': [],
      'HRMS (Human Resource)': [],
      'Reports': [],
      'Other Modules': []
    };

    const mapping = this.moduleGroups;
    const searchTerm = (this.moduleSearch || '').toLowerCase().trim();

    this.accessModules.forEach(mod => {
      // 1. For non-SUP-ADMIN users (e.g. ADMIN), exclude Super-Admin-exclusive modules
      if (!this.isSupAdmin) {
        const supAdminOnlyKeys = [
          'super_admin_master', 'admin_master', 'module_master', 'organization', 'organization_dashboard'
        ];
        if (supAdminOnlyKeys.includes(mod.key)) {
          return;
        }

        // 2. Only show modules that the logged-in Admin has read access to
        const isMsgTemplate = mod.key === 'message_template_master' || mod.key === 'message_templates';
        if (!isMsgTemplate && !this.permissionService.hasPermission(mod.key, 'read')) {
          return;
        }
      }

      if (searchTerm) {
        const matchesLabel = (mod.label || '').toLowerCase().includes(searchTerm);
        const matchesKey = (mod.key || '').toLowerCase().includes(searchTerm);
        if (!matchesLabel && !matchesKey) return;
      }

      if (this.showOnlyAssigned) {
        const hasAnyPerm = mod.permissions.read || mod.permissions.write || mod.permissions.update || mod.permissions.delete;
        if (!hasAnyPerm) return;
      }

      let assigned = false;
      for (const groupName in mapping) {
        if (mapping[groupName].includes(mod.key)) {
          groups[groupName].push(mod);
          assigned = true;
          break;
        }
      }

      // Robust fallback for HRMS-related modules if key variant is not exact match
      if (!assigned) {
        const k = (mod.key || '').toLowerCase().replace(/[-_ ]/g, '');
        const l = (mod.label || '').toLowerCase();
        if (
          k.includes('leave') || l.includes('leave') ||
          k.includes('attendance') || l.includes('attendance') ||
          k.includes('salary') || l.includes('salary') ||
          k.includes('holiday') || l.includes('holiday')
        ) {
          groups['HRMS (Human Resource)'].push(mod);
          assigned = true;
        }
      }

      if (!assigned) {
        groups['Other Modules'].push(mod);
      }
    });

    for (const groupName in groups) {
      if (mapping[groupName]) {
        groups[groupName].sort((a, b) => {
          let indexA = mapping[groupName].indexOf(a.key);
          let indexB = mapping[groupName].indexOf(b.key);
          if (indexA === -1) {
            indexA = mapping[groupName].findIndex(k => 
              (k.includes('leave') && (a.key?.includes('leave') || a.label?.toLowerCase().includes('leave'))) ||
              (k.includes('holiday') && (a.key?.includes('holiday') || a.label?.toLowerCase().includes('holiday')))
            );
          }
          if (indexB === -1) {
            indexB = mapping[groupName].findIndex(k => 
              (k.includes('leave') && (b.key?.includes('leave') || b.label?.toLowerCase().includes('leave'))) ||
              (k.includes('holiday') && (b.key?.includes('holiday') || b.label?.toLowerCase().includes('holiday')))
            );
          }
          if (indexA !== -1 && indexB !== -1) return indexA - indexB;
          return 0;
        });
      }
    }

    return Object.keys(groups)
      .map(name => ({ name, modules: groups[name] }))
      .filter(g => g.modules.length > 0);
  }

  isRowAllChecked(row: AccessModule): boolean {
    return !!(row.permissions.read && row.permissions.write && row.permissions.update && row.permissions.delete);
  }

  isRowIndeterminate(row: AccessModule): boolean {
    const count = (row.permissions.read ? 1 : 0) + 
                  (row.permissions.write ? 1 : 0) + 
                  (row.permissions.update ? 1 : 0) + 
                  (row.permissions.delete ? 1 : 0);
    return count > 0 && count < 4;
  }

  toggleRowAll(row: AccessModule, checked: boolean): void {
    row.permissions.read = checked;
    row.permissions.write = checked;
    row.permissions.update = checked;
    row.permissions.delete = checked;
  }

  isGroupFullChecked(groupName: string): boolean {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (!group || group.modules.length === 0) return false;
    return group.modules.every(mod => this.isRowAllChecked(mod));
  }

  isGroupFullIndeterminate(groupName: string): boolean {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (!group || group.modules.length === 0) return false;
    const anyChecked = group.modules.some(mod => 
      mod.permissions.read || mod.permissions.write || mod.permissions.update || mod.permissions.delete
    );
    return anyChecked && !this.isGroupFullChecked(groupName);
  }

  toggleGroupAll(groupName: string, checked: boolean): void {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (group) {
      group.modules.forEach(mod => {
        mod.permissions.read = checked;
        mod.permissions.write = checked;
        mod.permissions.update = checked;
        mod.permissions.delete = checked;
      });
    }
  }

  toggleGroupPermission(groupName: string, type: 'read' | 'write' | 'update' | 'delete', checked: boolean) {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (group) {
      group.modules.forEach(mod => {
        mod.permissions[type] = checked;
        this.onPermissionChange(mod, type);
      });
    }
  }

  isGroupAllChecked(groupName: string, type: 'read' | 'write' | 'update' | 'delete'): boolean {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (!group || group.modules.length === 0) return false;
    return group.modules.every(mod => mod.permissions[type]);
  }

  getGroupPermittedCount(groupName: string): number {
    const group = this.groupedModules.find(g => g.name === groupName);
    if (!group) return 0;
    return group.modules.filter(mod => mod.permissions.read || mod.permissions.write || mod.permissions.update || mod.permissions.delete).length;
  }

  toggleExpandAll(): void {
    this.allExpanded = !this.allExpanded;
  }

  isTitleMaster(mod: AccessModule): boolean {
    if (!mod) return false;
    const label = (mod.label || '').toLowerCase().trim();
    const key = (mod.key || '').toLowerCase().trim();
    return label === 'title master' || label === 'titlemaster' || key === 'title_master' || (mod.moduleId === 14 && label.includes('title'));
  }

  applyPreset(preset: 'DOCTOR' | 'BRANCH_HEAD' | 'ADMIN' | 'STAFF' | 'READ_ONLY' | 'CLEAR'): void {
    if (!this.form.get('selectedUserId')?.value) {
      this._snackbar.showError('Please select a user first before applying access templates.');
      return;
    }

    const isModManageable = (key: string): boolean => {
      if (this.isSupAdmin) return true;
      const supAdminOnlyKeys = ['super_admin_master', 'admin_master', 'module_master', 'organization', 'organization_dashboard'];
      if (supAdminOnlyKeys.includes(key)) return false;
      return this.permissionService.hasPermission(key, 'read');
    };

    switch (preset) {
      case 'ADMIN':
        this.accessModules.forEach(mod => {
          if (!isModManageable(mod.key) || this.isTitleMaster(mod)) {
            mod.permissions.read = false;
            mod.permissions.write = false;
            mod.permissions.update = false;
            mod.permissions.delete = false;
            return;
          }
          mod.permissions.read = true;
          mod.permissions.write = true;
          mod.permissions.update = true;
          mod.permissions.delete = true;
        });
        this._snackbar.showSuccess('Admin / Full Access (All Permissions) applied!');
        break;

      case 'BRANCH_HEAD': {
        const branchHeadAllowedKeys = [
          // 1. Inventory Management (Whole Master Include)
          'inventory_management', 'category_master', 'unit_master',
          'supplier_master', 'warehouse_master', 'item_master',
          'patient_inventory_master', 'purchase_master', 'stock_issue_master',
          'stock_adjustment_master', 'stock_ledger_master', 'current_stock_master',
          // 2. Form Builder (Whole)
          'form_builder', 'test_form_builder', 'test_parameter_type', 'report_type', 'report_row_type',
          // 3. Patient Management (Only Patient)
          'patient', 'patient_master',
          // 4. Test Configuration (Branch Test Profile and Branch Test Master)
          'branch_test_master', 'branch_profile_master',
          // 5. Message Template Master
          'message_template_master', 'message_templates'
        ];

        this.accessModules.forEach(mod => {
          if (!this.isTitleMaster(mod) && branchHeadAllowedKeys.includes(mod.key)) {
            mod.permissions.read = true;
            mod.permissions.write = true;
            mod.permissions.update = true;
            mod.permissions.delete = true;
          } else {
            mod.permissions.read = false;
            mod.permissions.write = false;
            mod.permissions.update = false;
            mod.permissions.delete = false;
          }
        });
        this._snackbar.showSuccess('Branch Head Template applied: Inventory, Form Builder, Patient & Branch Tests');
        break;
      }

      case 'STAFF': {
        const staffAllowedKeys = [
          // 1. Inventory Management (Whole Master Include)
          'inventory_management', 'category_master', 'unit_master',
          'supplier_master', 'warehouse_master', 'item_master',
          'patient_inventory_master', 'purchase_master', 'stock_issue_master',
          'stock_adjustment_master', 'stock_ledger_master', 'current_stock_master',
          // 2. Form Builder (Whole)
          'form_builder', 'test_form_builder', 'test_parameter_type', 'report_type', 'report_row_type',
          // 3. Patient Management (Only Patient)
          'patient', 'patient_master',
          // 4. Test Configuration (Branch Test Profile and Branch Test Master)
          'branch_test_master', 'branch_profile_master',
          // 5. Message Template Master
          'message_template_master', 'message_templates'
        ];

        this.accessModules.forEach(mod => {
          if (!this.isTitleMaster(mod) && staffAllowedKeys.includes(mod.key)) {
            mod.permissions.read = true;
            mod.permissions.write = true;
            mod.permissions.update = true;
            mod.permissions.delete = false;
          } else {
            mod.permissions.read = false;
            mod.permissions.write = false;
            mod.permissions.update = false;
            mod.permissions.delete = false;
          }
        });
        this._snackbar.showSuccess('Staff Template applied: Inventory, Form Builder, Patient & Branch Tests');
        break;
      }

      case 'DOCTOR': {
        const doctorAllowedKeys = [
          // Doctor Commission
          'doctor_commission', 'doctor_commission_master', 'doctor_commission_transaction',
          // Patients(Doc)
          'patient_doc', 'patients_doc', 'patient_master_doc'
        ];

        this.accessModules.forEach(mod => {
          if (!this.isTitleMaster(mod) && doctorAllowedKeys.includes(mod.key)) {
            mod.permissions.read = true;
            mod.permissions.write = true;
            mod.permissions.update = true;
            mod.permissions.delete = false;
          } else {
            mod.permissions.read = false;
            mod.permissions.write = false;
            mod.permissions.update = false;
            mod.permissions.delete = false;
          }
        });
        this._snackbar.showSuccess('Doctor Template applied: Doctor Commission & Patients(Doc)');
        break;
      }

      case 'READ_ONLY':
        this.accessModules.forEach(mod => {
          if (this.isTitleMaster(mod)) {
            mod.permissions.read = false;
            mod.permissions.write = false;
            mod.permissions.update = false;
            mod.permissions.delete = false;
            return;
          }
          mod.permissions.read = true;
          mod.permissions.write = false;
          mod.permissions.update = false;
          mod.permissions.delete = false;
        });
        this._snackbar.showSuccess('Read-Only Access applied to all modules!');
        break;

      case 'CLEAR':
        this.accessModules.forEach(mod => {
          mod.permissions.read = false;
          mod.permissions.write = false;
          mod.permissions.update = false;
          mod.permissions.delete = false;
        });
        this._snackbar.showSuccess('All permissions cleared!');
        break;
    }

    this.accessModules = [...this.accessModules];
  }

  applySelectedUserRoleDefault(): void {
    if (!this.selectedUser) {
      this._snackbar.showError('Please select a user first.');
      return;
    }
    const role = (this.selectedUser.roleName || this.selectedUser.role || '').toUpperCase();
    if (role.includes('DOCTOR')) {
      this.applyPreset('DOCTOR');
    } else if (role.includes('BRANCH') || role.includes('HEAD') || role.includes('MANAGER')) {
      this.applyPreset('BRANCH_HEAD');
    } else if (role.includes('ADMIN')) {
      this.applyPreset('ADMIN');
    } else {
      this.applyPreset('STAFF');
    }
  }

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private http: HttpClient,
    private masterService: MasterServiceService,
    private commonService: CommonService,
    private permissionService: PermissionServiceService,
    private _snackbar: SnackbarMessageService
  ) { }

  ngOnInit(): void {
    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    const roles = (this.currentUser?.roles || [this.currentUser?.role || '']).map((r: any) => String(r).toUpperCase());
    this.isSupAdmin = roles.some((r: string) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
    this.isAdmin = roles.some((r: string) => ['ADMIN'].includes(r));

    this.commonService.startLoader();
    this.getOrganizationList();
    this.form = this.fb.group({
      organizationId: ["", [Validators.required]],
      branchId: [this.isSupAdmin ? "ALL" : "", [Validators.required]],
      selectedUserId: ["", Validators.required]
    });

    if (this.currentUser?.organizationId) {
      this.form.get('organizationId')?.setValue(this.currentUser?.organizationId);
      if (!this.isSupAdmin) {
        this.form.get('organizationId')?.disable(); // 🔒 disable the field
      }
    }

    if (this.isSupAdmin) {
      this.form.get('branchId')?.setValue('ALL');
    } else if (this.currentUser?.branchId) {
      this.form.get('branchId')?.setValue(this.currentUser?.branchId);
      if (!this.isAdmin) {
        this.form.get('branchId')?.disable(); // 🔒 disable the field
      }
    }

    this.getBranchList(() => {
      this.fetchUserList();
    });
    this.getAllActiveModules();
  }

  getAllActiveModules() {
    this.masterService.getModulesByActiveFlag().pipe(
      finalize(() => {
        this.commonService.stopLoader();
      })
    ).subscribe({
      next: (data: any) => {
        if (data && Array.isArray(data['content'])) {
          this.accessModules = this.mapBackendModules(data['content']);
        } else if (Array.isArray(data)) {
          this.accessModules = this.mapBackendModules(data);
        } else {
          this.accessModules = [];
        }
      },
      error: (error) => {
        console.error('Error fetching modules', error);
        this.accessModules = [];
      }
    });

    // Safety timeout: Ensure loader is stopped in case of slow or hanging network
    setTimeout(() => {
      this.commonService.stopLoader();
    }, 1500);
  }

  mapBackendModules(data: BackendModule[]): AccessModule[] {
    return (data || []).map(module => ({
      id: null,
      staffId: null,
      moduleId: module.id,
      key: module.moduleKey,
      label: module.moduleName,
      permissions: {
        read: false,
        write: false,
        update: false,
        delete: false
      },
    }));
  }

  userSearch: string = '';
  filteredUserList: any[] = [];
  filterUserList() {
    const search = (this.userSearch || '').toLowerCase();
    this.filteredUserList = this.userList.filter(user =>
      (`${user.fullName || ''} ${user.firstName || ''} ${user.middleName || ''} ${user.lastName || ''} ${user.roleName || ''}`)
        .toLowerCase()
        .includes(search)
    );
  }

  onOrganizationChange() {
    if (this.isSupAdmin) {
      this.form.get('branchId')?.setValue('ALL');
    } else {
      this.form.get('branchId')?.setValue('');
    }
    this.form.get('selectedUserId')?.setValue('');
    this.selectedUser = null;
    this.hasSavedPermissions = false;
    this.userList = [];
    this.filteredUserList = [];
    this.getBranchList(() => {
      this.fetchUserList();
    });
  }

  onBranchChange() {
    this.form.get('selectedUserId')?.setValue('');
    this.selectedUser = null;
    this.hasSavedPermissions = false;
    this.userList = [];
    this.filteredUserList = [];
    this.fetchUserList();
  }

  fetchUserList(): void {
    const rawBranchId = this.form.get('branchId')?.value;
    const organizationId = this.form.get('organizationId')?.value;

    if (!organizationId) {
      this.userList = [];
      this.filteredUserList = [];
      return;
    }

    const orgIdNum = Number(organizationId);
    const isOrgAdminMode = this.isSupAdmin && (!rawBranchId || rawBranchId === 'ALL');
    const isAllBranches = !rawBranchId || rawBranchId === 'ALL';
    const branchIdNum = isAllBranches ? null : Number(rawBranchId);

    if (this.userFetchSub) {
      this.userFetchSub.unsubscribe();
    }

    this.isLoadingUsers = true;

    // Single unified API call to get all access control users (Doctors, Staff, Branch Heads, Admins)
    this.userFetchSub = this.masterService.getAccessControlUsers(organizationId, branchIdNum).subscribe({
      next: (data: any[]) => {
        this.isLoadingUsers = false;
        let users = Array.isArray(data) ? data : [];

        // Role & permission filtering:
        // 1. SUP-ADMIN in "ALL" branches mode: Show Admins
        if (isOrgAdminMode) {
          users = users.filter((u: any) => {
            const role = (u.roleName || u.role || '').toUpperCase();
            return role.includes('ADMIN');
          });
        } else if (!this.isSupAdmin) {
          // 2. Non-SUP-ADMIN (regular Admin): exclude self and other Admins
          const myId = Number(this.currentUser?.id || this.currentUser?.userId);
          users = users.filter((u: any) => {
            const uId = Number(u.userId || u.id);
            if (myId && uId === myId) return false;
            const role = (u.roleName || u.role || '').toUpperCase();
            return !role.includes('ADMIN');
          });
        }

        this.userList = users.map((u: any) => ({
          ...u,
          id: Number(u.userId || u.id),
          userId: Number(u.userId || u.id),
          fullName: u.fullName || (`${u.firstName || ''} ${u.lastName || ''}`).trim() || ('User #' + (u.userId || u.id)),
          roleName: u.roleName || 'Staff',
          isOrgLevelAdmin: (u.roleName === 'Admin')
        })).sort((a: any, b: any) => (a.fullName || '').localeCompare(b.fullName || ''));

        this.filteredUserList = [...this.userList];

        // Auto-select if only 1 admin exists in org admin mode
        if (isOrgAdminMode && this.userList.length === 1) {
          this.form.get('selectedUserId')?.setValue(this.userList[0].id);
          this.userChange();
        }
      },
      error: (err) => {
        this.isLoadingUsers = false;
        console.error('Failed to fetch access control users:', err);
        this.userList = [];
        this.filteredUserList = [];
      }
    });
  }

  userChange() {
    const selectedUserId = this.form.get('selectedUserId')?.value;
    if (!selectedUserId) {
      this.selectedUser = null;
      this.hasSavedPermissions = false;
      return;
    }

    this.selectedUser = this.userList.find(u => Number(u.id) === Number(selectedUserId)) || null;

    this.commonService.startLoader();
    const safetyTimer = setTimeout(() => {
      this.commonService.stopLoader();
    }, 2500);

    this.masterService.getStaffPermissionByUserId(selectedUserId).pipe(
      finalize(() => {
        clearTimeout(safetyTimer);
        this.commonService.stopLoader();
      })
    ).subscribe({
      next: (data) => {
        const res = data?.[0];
        const permissionsArray = res ? Object.values(res) : [];
        const anyY = permissionsArray.some((p: any) => p.read === 'Y' || p.write === 'Y' || p.update === 'Y' || p.delete === 'Y');
        this.hasSavedPermissions = anyY;

        if (!res || !anyY) {
          // Reset permissions if none found
          this.accessModules = this.accessModules.map(module => ({
            ...module,
            id: null,
            staffId: selectedUserId,
            permissions: { read: false, write: false, update: false, delete: false }
          }));

          const rName = (this.selectedUser?.roleName || '').toUpperCase();
          if (rName.includes('DOCTOR')) {
            this.applyPreset('DOCTOR');
          } else if (rName.includes('BRANCH') || rName.includes('HEAD') || rName.includes('MANAGER')) {
            this.applyPreset('BRANCH_HEAD');
          } else if (rName.includes('ADMIN')) {
            this.applyPreset('ADMIN');
          } else if (rName.includes('STAFF')) {
            this.applyPreset('STAFF');
          } else {
            this.accessModules = [...this.accessModules];
          }
          return;
        }

        this.accessModules = this.accessModules.map(module => {
          let matched = permissionsArray.find(
            (p: any) => p.moduleId === module.moduleId
          ) as any;

          if (!matched && !this.isTitleMaster(module) && res && (res[module.key] || res[module.key?.toLowerCase()])) {
            matched = res[module.key] || res[module.key?.toLowerCase()];
          } 

          if (!matched) {
            return {
              ...module,
              id: null,
              staffId: selectedUserId,
              permissions: { read: false, write: false, update: false, delete: false }
            };
          }

          return {
            ...module,
            id: matched.id,
            staffId: matched.staffId,
            permissions: {
              read: matched.read === 'Y',
              write: matched.write === 'Y',
              update: matched.update === 'Y',
              delete: matched.delete === 'Y'
            }
          };
        });

        this.accessModules = [...this.accessModules];
      },
      error: (err) => {
        this.commonService.stopLoader();
        console.error('Error fetching user permissions:', err);
      }
    });
  }

  onPermissionChange(module: AccessModule, type: 'read' | 'write' | 'update' | 'delete') {
    if (type === 'read' && !module.permissions.read) {
      module.permissions.write = false;
      module.permissions.update = false;
      module.permissions.delete = false;
    } else if (['write', 'update', 'delete'].includes(type) && module.permissions[type]) {
      module.permissions.read = true;
    }
  }

  savePermissions(): void {
    if (this.form.get('selectedUserId')?.value) {
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed: any) => {
        if (confirmed) {
          this.commonService.startLoader();
          const permissions: any[] = [];
          this.accessModules.forEach(module => {
            // For non-SUP-ADMIN users (e.g. ADMIN), do NOT grant/modify modules the user doesn't have access to
            if (!this.isSupAdmin) {
              const supAdminOnlyKeys = ['super_admin_master', 'admin_master', 'module_master', 'organization', 'organization_dashboard'];
              const isMsgTemplate = module.key === 'message_template_master' || module.key === 'message_templates';
              if (supAdminOnlyKeys.includes(module.key) || (!isMsgTemplate && !this.permissionService.hasPermission(module.key, 'read'))) {
                if (module.id) {
                  permissions.push({
                    id: module.id,
                    staffId: this.form.get('selectedUserId')?.value,
                    moduleId: module.moduleId,
                    read: 'N',
                    write: 'N',
                    update: 'N',
                    delete: 'N',
                    activeFlag: 'Y'
                  });
                }
                return;
              }
            }

            permissions.push({
              id: module.id,
              staffId: this.form.get('selectedUserId')?.value,
              moduleId: module.moduleId,
              read: module.permissions.read ? 'Y' : 'N',
              write: module.permissions.write ? 'Y' : 'N',
              update: module.permissions.update ? 'Y' : 'N',
              delete: module.permissions.delete ? 'Y' : 'N',
              activeFlag: 'Y'
            });
          });

          this.masterService.saveStaffPermission(permissions).subscribe({
            next: (res) => {
              this.commonService.stopLoader();
              if (res && res['status'] && res['status'].toUpperCase() == 'SUCCESS') {
                this._snackbar.showSuccess("Permissions Saved Successfully");
              } else {
                this._snackbar.showError(res?.['message'] || "Operation failed");
              }
            },
            error: (err) => {
              this.commonService.stopLoader();
              this._snackbar.showError(err?.error?.message || "Error while saving permissions");
            }
          });
        }
      });
    } else {
      this._snackbar.showError("Please Select a User");
    }
  }

  saveAccess(): void {
    this.savePermissions();
  }

  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  orgSearch: string = '';
  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res && res['content']) {
          this.organizationList = res['content'] || [];
          this.filteredOrganizationList = [...this.organizationList];
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const search = (this.orgSearch || '').toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName || ''}`)
        .toLowerCase()
        .includes(search)
    );
  }

  filteredBranchList: any[] = [];
  BranchList: any[] = [];
  branchSearch: string = '';
  getBranchList(callback?: () => void) {
    const organizationId = this.form?.get('organizationId')?.value;
    if (!organizationId) {
      this.BranchList = [];
      this.filteredBranchList = [];
      this.masterService.getAllBranch({ dropdown: true, activeFlag: 'Y' }).subscribe({
        next: (res) => {
          if (res && res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
          }
          if (callback) callback();
        },
        error: (err) => {
          console.error('Error fetching branch list:', err);
          if (callback) callback();
        }
      });
    } else {
      this.masterService.getBranchByOrganizationId({ dropdown: true, activeFlag: 'Y', organizationId: organizationId }).subscribe({
        next: (res) => {
          if (res && res['content']) {
            this.BranchList = res['content'] || [];
            this.filteredBranchList = [...this.BranchList];
            if (!this.isSupAdmin && this.BranchList.length > 0 && !this.form.get('branchId')?.value) {
              this.form.get('branchId')?.setValue(this.BranchList[0].id);
            }
          }
          if (callback) callback();
        },
        error: (err) => {
          console.error('Error fetching branch list:', err);
          if (callback) callback();
        }
      });
    }
  }

  filterBranchList() {
    const search = (this.branchSearch || '').toLowerCase();
    this.filteredBranchList = this.BranchList.filter(user =>
      (`${user.branchName || ''}`)
        .toLowerCase()
        .includes(search)
    );
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }

  ngOnDestroy(): void {
    if (this.userFetchSub) {
      this.userFetchSub.unsubscribe();
    }
    this.commonService.stopLoader();
  }
}
