import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-department-master-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './department-master-form.component.html',
  styleUrl: './department-master-form.component.scss'
})
export class DepartmentMasterFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  errorMessage = '';

  organizationList: any[] = [];
  filteredOrganizationList: any[] = [];
  orgSearch = '';
  isSuperAdmin = false;

  constructor(
    private fb: FormBuilder, 
    private commonService: CommonService, 
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    const currentUserStr = localStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const roles: string[] = (currentUser?.roles || []).map((r: any) => String(r).toUpperCase());
    this.isSuperAdmin = roles.some((r) => ['SUP-ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r));
    const defaultOrgId = currentUser?.organizationId || null;

    this.form = this.fb.group({
      id: [null],
      organizationId: [defaultOrgId, Validators.required],
      department: ['', Validators.required],
      departmentMr: [''],
      description: [''],
      activeFlag: ['Y']
    });

    if (this.isSuperAdmin) {
      this.getOrganizationList();
    } else {
      if (defaultOrgId) {
        this.organizationList = [{ id: defaultOrgId, organizationName: currentUser?.organizationName || 'My Organization' }];
        this.filteredOrganizationList = [...this.organizationList];
      }
      this.form.get('organizationId')?.disable();
    }

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.masterService.getDepartmentById(this.state.row.id).subscribe({
        next: (res) => {
          if (res) {
            this.form.patchValue(res);
            if (!this.isSuperAdmin && defaultOrgId) {
              this.form.get('organizationId')?.setValue(defaultOrgId);
            }
          }
        },
        error: (err) => {
          console.error(err);
          this.form.patchValue(this.state.row);
        }
      });
    }
  }

  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        this.organizationList = res?.content || (Array.isArray(res) ? res : []);
        this.filteredOrganizationList = [...this.organizationList];

        if (!this.form.get('organizationId')?.value && this.organizationList.length === 1) {
          this.form.get('organizationId')?.setValue(this.organizationList[0].id);
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const term = (this.orgSearch || '').toLowerCase().trim();
    this.filteredOrganizationList = this.organizationList.filter(org =>
      org.organizationName?.toLowerCase().includes(term)
    );
  }

  saveState() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveDepartment(this.form.getRawValue()).subscribe({
          next: () => {
            this.masterService.showSuccess('Department saved successfully!');
            history.back();
          },
          error: (err) => {
            console.error(err);
            this.errorMessage = err.error?.message || 'Failed to save department.';
            this.masterService.showError(this.errorMessage);
          }
        });
      }
    });
  }

  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}
