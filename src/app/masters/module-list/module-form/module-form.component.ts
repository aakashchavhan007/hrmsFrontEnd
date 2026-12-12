import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';

@Component({
  selector: 'app-module-form',
  templateUrl: './module-form.component.html',
  styleUrls: ['./module-form.component.scss'],
  imports: [
    SharedModule
  ]
})
export class ModuleFormComponent implements OnInit {
  @Input() id?: string; // Optional for edit mode
  moduleForm: UntypedFormGroup;

  constructor(private fb: UntypedFormBuilder, private commonService: CommonService, private masterService: MasterServiceService, private router: Router, private _service: SnackbarMessageService) {
    this.moduleForm = this.fb.group({
      moduleName: ['', Validators.required],
      moduleKey: ['', Validators.required],
      activeFlag:['Y']
    });
  }

  ngOnInit(): void {
    // if (this.id) {
    // If editing, fetch module by id and patch values (mock here)
    // Example:
    // this.moduleService.getById(this.id).subscribe(data => {
    //   this.moduleForm.patchValue(data);
    // });
    const data = history.state;
    if (data.row) {
      this.id = data.row.id;
      this.moduleForm.patchValue({
        moduleName: data.row.moduleName,
        moduleKey: data.row.moduleKey
      });
    }

    // }
  }

  
  goBack(action: any): void {
    this.commonService.goBack(action);
  }

  get f() {
    return this.moduleForm.controls;
  }
  errorMessage: any;
  onSubmit() {
    if (this.moduleForm.valid) {
      this.errorMessage = '';
      // this.dailog.open(confirmatio)
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          const formData = {
            id: this.id,
            ...this.moduleForm.value
          };
          this.masterService.saveMOdule(formData).subscribe({
            next: (res) => {
              if (res['status'] === 'SUCCESS') {
                this._service.showSuccess('Module saved successfully!');
                // Optionally navigate back or reset form
                this.moduleForm.reset();
                this.router.navigate(['/masters/module-list']);
              } else {
                this.errorMessage = res.message;
                this._service.showError('Failed to save module: ' + res['message']);
              }
            },
            error: (err) => {
              this._service.showError('Error saving module: ' + err);
            }
          });

        } else {

        }
      })
    } else {
      this.moduleForm.markAllAsTouched();
    }
  }
}
