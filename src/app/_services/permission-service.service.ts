import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PermissionServiceService {
  private roles: any = '';

  constructor() {

  }

  ngOnInit(): void {

  }


  hasPermission(module: string, action: string): boolean {
    const storedPermissions = localStorage.getItem('permissions');
    if (!storedPermissions) return false;

    try {
      const permission = JSON.parse(storedPermissions || "{}");
      if (!permission || typeof permission !== 'object') return false;

      const act = (action || 'read').toLowerCase();
      const isGranted = (val: any) =>
        val === true ||
        val === 'Y' ||
        val === 'y' ||
        (typeof val === 'string' && val.trim().toUpperCase() === 'Y');

      const isDenied = (val: any) =>
        val === false ||
        val === 'N' ||
        val === 'n' ||
        (typeof val === 'string' && val.trim().toUpperCase() === 'N');

      // 1. Direct match
      if (permission[module] && (isGranted(permission[module][action]) || isGranted(permission[module][act]))) {
        return true;
      }

      // 2. Normalized match (case-insensitive, separator-insensitive & trimmed)
      const normalizeKey = (val: string) => (val || '').trim().toLowerCase().replace(/[-_\s]+/g, '_');
      const targetKey = (module || '').trim().toLowerCase();
      const targetNormalized = normalizeKey(module);
      for (const key of Object.keys(permission)) {
        const lowerKey = key.trim().toLowerCase();
        if (lowerKey === targetKey || (targetNormalized && normalizeKey(key) === targetNormalized)) {
          if (isGranted(permission[key]?.[action]) || isGranted(permission[key]?.[act])) {
            return true;
          }
          if (isDenied(permission[key]?.[action]) || isDenied(permission[key]?.[act])) {
            return false;
          }
        }
      }

      // 3. Known Aliases
      const aliases: { [key: string]: string[] } = {
        department_master: ['department_master', 'department', 'departments'],
        department: ['department_master', 'department', 'departments'],
        designation_master: ['designation_master', 'designation', 'designations'],
        designation: ['designation_master', 'designation', 'designations'],
        employee_master: ['employee_master', 'employee', 'employees', 'mst_employee'],
        employee: ['employee_master', 'employee', 'employees', 'mst_employee'],
        mst_employee: ['employee_master', 'employee', 'employees', 'mst_employee'],
        bank_branch_master: ['bank branch master', 'bank_branch_master', 'bank_branch'],
        'bank branch master': ['bank branch master', 'bank_branch_master', 'bank_branch'],
        patient_master: ['patient', 'patient_master'],
        patient: ['patient_master', 'patient'],
        patientDashboard: ['patient_dashboard', 'patientDashboard'],
        patient_dashboard: ['patientDashboard', 'patient_dashboard'],
        patient_doc: ['patient_doc', 'patient_master_doc', 'patients_doc'],
        patient_master_doc: ['patient_master_doc', 'patient_doc', 'patients_doc'],
        patients_doc: ['patients_doc', 'patient_doc', 'patient_master_doc'],
        doctor_commission: ['doctor_commission', 'doctor_commission_master', 'doctor_commission_transaction'],
        doctor_commission_master: ['doctor_commission_master', 'doctor_commission', 'doctor_commission_transaction'],
        doctor_commission_transaction: ['doctor_commission_transaction', 'doctor_commission', 'doctor_commission_master'],
        doctor_settlement_master: ['doctor_settlement_master', 'doctor_settlement', 'doctor_commission_settlement'],
        doctor_settlement: ['doctor_settlement', 'doctor_settlement_master', 'doctor_commission_settlement'],
        doctor_commission_settlement: ['doctor_commission_settlement', 'doctor_settlement_master', 'doctor_settlement'],
        outsource_lab_master: ['outsource_lab_master', 'outsource_lab'],
        outsource_lab: ['outsource_lab_master', 'outsource_lab'],
        outsource_lab_test_master: ['outsource_lab_test_master', 'outsource_lab_test'],
        outsource_lab_test: ['outsource_lab_test_master', 'outsource_lab_test'],
        outsource_lab_ledger: ['outsource_lab_ledger', 'outsource_lab_ledger_and_settlement', 'outsource_ledger'],
        outsource_lab_ledger_and_settlement: ['outsource_lab_ledger', 'outsource_lab_ledger_and_settlement', 'outsource_ledger'],
        message_template_master: ['message_template_master', 'message_templates', 'message_template'],
        message_templates: ['message_template_master', 'message_templates', 'message_template'],
        leave_type: ['leave_type', 'leave_types', 'leave-type', 'leave-types'],
        leave_allocation: ['leave_allocation', 'leave_allocations', 'leave-allocation', 'leave-allocations'],
        leave_application: ['leave_application', 'leave_applications', 'leave-application', 'leave-applications', 'leave_application_list'],
        leave_applications: ['leave_application', 'leave_applications', 'leave-application', 'leave-applications', 'leave_application_list'],
        leave_application_list: ['leave_application', 'leave_applications', 'leave-application', 'leave-applications', 'leave_application_list'],
        advance_salary: ['advance_salary', 'advance-salary', 'employee_advance', 'salary_advance'],
        salary_dashboard: ['salary_dashboard', 'salary-dashboard'],
        salary_structure: ['salary_structure', 'salary-structure', 'salary_structures'],
        holiday_master: ['holiday_master', 'holiday', 'holidays', 'mst_holiday'],
        holiday: ['holiday_master', 'holiday', 'holidays', 'mst_holiday'],
        shift_master: ['shift_master', 'shift', 'shifts', 'mst_shift'],
        shift: ['shift_master', 'shift', 'shifts', 'mst_shift'],
        shift_assignment: ['shift_assignment', 'employee_shift_assignment', 'shift_assignments', 'emp_shift_assignment'],
        employee_shift_assignment: ['shift_assignment', 'employee_shift_assignment', 'shift_assignments', 'emp_shift_assignment']
      };

      if (aliases[module]) {
        const hasMatched = aliases[module].some(alt => isGranted(permission?.[alt]?.[action]) || isGranted(permission?.[alt]?.[act]));
        if (hasMatched) return true;
        // If explicitly set to 'N', deny access
        const hasExplicitN = aliases[module].some(alt => isDenied(permission?.[alt]?.[action]) || isDenied(permission?.[alt]?.[act]));
        if (hasExplicitN) return false;
      }

      return false;
    } catch {
      return false;
    }
  }

  setRole(roles: any): void {
    this.roles = roles;
  }

  // getModulePermissions(module: string): Record<string, boolean> {
  //   return this.permissions[module] || {};
  // }

  getRoleId(): any {
    const storedRole = localStorage.getItem('roles');
    this.setRole(storedRole ? JSON.parse(storedRole) : '');

    // let resultRoles: any = [];
    // if (this.roles) {
    //   this.roles.forEach((role: any) => {
    //     if (role['id']) {
    //       resultRoles.push(role['id']);
    //     }
    //   });

    // }
    return this.roles;
  }

}
