import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';

@Component({
  selector: 'app-leave-type-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './leave-type-form.component.html',
  styleUrl: './leave-type-form.component.scss'
})
export class LeaveTypeFormComponent implements OnInit {
  form!: FormGroup;
  isEditMode = false;
  
  designationsList: { value: number; label: string }[] = [];

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<LeaveTypeFormComponent>,
    private masterService: MasterServiceService,
    private commonService: CommonService,
    private snackbarService: SnackbarMessageService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.isEditMode = !!data;
  }

  ngOnInit(): void {
    this.loadDesignations();

    this.form = this.fb.group({
      id: [null],
      leaveTypeName: ['', [Validators.required, Validators.pattern(/^[A-Za-z\s]+$/)]],
      leaveTypeNameMr: ['', [Validators.required]],
      shortCode: ['', [Validators.required]],
      creditable: ['', [Validators.required]],
      creditLeaves: [0, [Validators.required, Validators.min(0)]],
      carryForward: ['', [Validators.required]],
      applicableDesignationId: [[], [Validators.required]],
      leaveCreditType: ['', [Validators.required]],
      activeFlag: ['Y']
    });

    if (this.isEditMode && this.data) {
      this.form.patchValue({
        id: this.data.id,
        leaveTypeName: this.data.leaveTypeName,
        leaveTypeNameMr: this.data.leaveTypeNameMr,
        shortCode: this.data.shortCode,
        creditable: this.data.creditable,
        creditLeaves: this.data.creditLeaves,
        carryForward: this.data.carryForward,
        applicableDesignationId: this.data.applicableDesignationId || [],
        leaveCreditType: this.data.leaveCreditType,
        activeFlag: this.data.activeFlag || 'Y'
      });
    }
  }

  loadDesignations(): void {
    this.masterService.getAllDesignation({ pageNo: 0, pageSize: 1000, activeFlag: 'Y' }).subscribe({
      next: (res: any) => {
        const list = res?.content || (Array.isArray(res) ? res : []);
        this.designationsList = list.map((d: any) => ({
          value: d.id,
          label: d.designation || d.designationName || `Designation ${d.id}`
        }));
      },
      error: (err) => console.error('Failed to load designations:', err)
    });
  }


  onSave(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const payload = this.form.getRawValue();

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.commonService.startLoader();
        this.masterService.saveLeaveType(payload).subscribe({
          next: (resp: any) => {
            this.commonService.stopLoader();
            this.snackbarService.showSuccess("Leave Type saved successfully");
            this.dialogRef.close(true);
          },
          error: (err: any) => {
            this.commonService.stopLoader();
            console.error(err);
            this.snackbarService.showError("Failed to save Leave Type");
          }
        });
      }
    });
  }

  onClose(): void {
    this.dialogRef.close(false);
  }
}
