import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-bank-master-form',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './bank-master-form.component.html',
  styleUrl: './bank-master-form.component.scss'
})
export class BankMasterFormComponent implements OnInit {
  form!: FormGroup;
  state: any = {};
  errorMessage = '';

  constructor(
    private fb: FormBuilder, 
    private commonService: CommonService, 
    private masterService: MasterServiceService
  ) { }

  ngOnInit(): void {
    this.state = history.state || { action: 'add', title: 'Add', row: {} };

    this.form = this.fb.group({
      id: [null],
      bankName: ['', Validators.required],
      activeFlag: ['Y']
    });

    if (this.state.action === 'edit' && this.state.row?.id) {
      this.masterService.getBankById(this.state.row.id).subscribe({
        next: (res) => {
          if (res) this.form.patchValue(res);
        },
        error: (err) => {
          console.error(err);
          // Fallback
          this.form.patchValue(this.state.row);
        }
      });
    }
  }

  saveState() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
      if (confirmed) {
        this.errorMessage = '';
        this.masterService.saveBank(this.form.getRawValue()).subscribe({
          next: (resp: any) => {
            this.masterService.showSuccess('Bank saved successfully!');
            history.back();
          },
          error: (err) => {
            console.error(err);
            this.errorMessage = err.error?.message || 'Failed to save bank.';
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
