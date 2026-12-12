import { Component, Input, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { SnackbarMessageService } from 'app/_services/snackbar-message.service';
import { SharedModule } from 'app/_shared/shared.module';
import { DropdownRegistry } from 'app/_shared/utils/dropdown-registry.service';
import { DropdownConfig } from 'app/_shared/utils/dropdown.interface';
import { FieldRegistry } from 'app/_shared/utils/field-registry.service';
import { STATUS_LIST } from 'app/_shared/utils/global_statics';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { distinctUntilChanged, map, Observable, of, startWith, tap } from 'rxjs';
import { DynamicFieldComponent } from "app/_shared/components/dynamic-field/dynamic-field.component";
import { FieldConfig } from 'app/_shared/utils/field.interface';
@Component({
  selector: 'app-branch-subscription-form',
  imports: [SharedModule, DynamicFieldComponent],
  templateUrl: './branch-subscription-form.component.html',
  styleUrl: './branch-subscription-form.component.scss'
})
export class BranchSubscriptionFormComponent {
  // @Input() control!: FormControl;
  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

  organization$!: Observable<any>;
  planDropdown!: DropdownConfig;
  statusDropdown!: DropdownConfig;
  organizationDropdown!: DropdownConfig;
  referedByDropdown!: DropdownConfig;
  planReminderDropdown!: DropdownConfig;
  paymentReminderDropdown!: DropdownConfig;
  branchDropdown$!: Observable<DropdownConfig>;

  minStartDateDate = new Date().toISOString().slice(0, 10); // yyyy-MM-dd
  branchParams!: { organizationId: number | null };
  constructor(private dropdownRegistry: DropdownRegistry, private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService, private snackbarMessageService: SnackbarMessageService,private fieldRegistry: FieldRegistry) { }

  ngOnInit(): void {
    this.state = history.state;
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      organizationId: [null, Validators.required],
      branchId: ['', Validators.required],
      activationDateTime: ['', Validators.required],
      expiryDateTime: ['', Validators.required],
      planId: ['', Validators.required],
      purchaseAmount: ['', Validators.required],
      totalDiscount: ['', Validators.required],
      couponAmount: [0, Validators.required],
      planExpiryReminder: ['', Validators.required],
      remaingPaymentReminder: ['', Validators.required],
      serviceIds: ['', Validators.required],
      referedBy: ['', Validators.required],
      couponCodeId: [null, Validators.required],
      cCode: ['', Validators.required],
      status: ['', Validators.required],
      fullName: ['', this.fields.fullName.validations.map(v => v.validator)],
      activeFlag: ['Y']
    });


    this.form.get('organizationId')!.valueChanges
      .pipe(startWith(this.form.get('organizationId')!.value))
      .subscribe(id => {

        // ✅ CLEAR OLD BRANCH CACHE
        // this.dropdownRegistry.clearCache('branch');

        // ✅ Reset branch selection (VERY IMPORTANT)
        this.form.get('branchId')?.reset();

        // ✅ Update params for dropdown
        this.branchParams = {
          organizationId: id
        };

      });

    this.planDropdown = this.dropdownRegistry.get('plan');
    this.statusDropdown = this.dropdownRegistry.get('status');
    this.organizationDropdown = this.dropdownRegistry.get('organization');
    this.referedByDropdown = this.dropdownRegistry.get('referedBy');
    this.planReminderDropdown = this.dropdownRegistry.get('reminder',null, {placeholder:'Plan Expiry Reminder'});
    this.paymentReminderDropdown =this.dropdownRegistry.get('reminder', null,{placeholder:'Remaining Payment Reminder'});




    this.form.get('activationDateTime')?.valueChanges.subscribe(date => {
      const expiry = this.form.get('expiryDateTime');

      if (expiry?.value && date > expiry.value) {
        expiry.setValue(null);
      }
    });

    if (this.state.action === 'edit') {
      this.form.patchValue(this.state.row);
    }

  }
fields = {

  fullName: this.fieldRegistry.get('date',{
    label:'From Date',
    placeholder:'Select Date',
    validations:[
      this.fieldRegistry.required(),
      this.fieldRegistry.minDate(new Date(), 'Date cannot be in the past')
    ]
  }),

  price: this.fieldRegistry.get('number',{
    label:'Price',
    placeholder:'Enter price',
    validations:[
      this.fieldRegistry.required(),
      this.fieldRegistry.min(1)
    ]
  }),

  email: this.fieldRegistry.get('email',{
    label:'Company Email',
    placeholder:'Enter email',
    validations:[
      this.fieldRegistry.required(),
      this.fieldRegistry.email()
    ]
  })

};


control(name:string): FormControl {
  return this.form.get(name) as FormControl;
}

createControl(field: FieldConfig){

  const validators = field.validations?.map(v => v.validator) ?? [];

  return new FormControl(null, validators);
}


  patchData(data: any) {
    this.form.patchValue(data);
  }



  errorMessage: any;
  saveState() {

    this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {

      console.log(this.form.getRawValue());
      if (confirmed) {
        if (this.form.invalid) {
          this.form.markAllAsTouched();
          return;
        }
        this.errorMessage = '';
        this.masterService.saveBranchSubscription(this.form.getRawValue()).subscribe((resp: any) => {
          if (resp.status === 'SUCCESS') {
            history.back();
          } else {
            this.errorMessage = resp.message;
          }
        });
      }
    });
  }



  checkCouponCode(event: any) {
    const value = event.value;
    if (value.length > 12) {
      this.form.patchValue({ couponAmount: 0 })
      this.snackbarMessageService.showError("Invalid coupon code.");
    }
    if (value.length >= 8 && value.length <= 12) {
      this.masterService.getByCouponCode(value).subscribe((res) => {
        console.log(res);
        this.form.patchValue({ couponAmount: res.couponAmount, couponCodeId: res.id })
      });
    }


  }



  planExpiryReminderApi = (search: string) => this.masterService.getAllReminder({ searchParam: search, dropdown: false, page: 0, size: 10 });



  get organizationControl(): FormControl {
    return this.form.get('organizationId') as FormControl;
  }

  discountGreaterValidator(): ValidatorFn {
    return (group: AbstractControl) => {

      const purchase = group.get('purchaseAmount')?.value;
      const discount = group.get('totalDiscount')?.value;
      const type = group.get('discountType')?.value;

      if (!purchase || !discount) return null;

      if (type === 'amount' && discount > purchase) {
        return { discountTooHigh: true };
      }

      if (type === 'percent' && discount > 100) {
        return { percentTooHigh: true };
      }

      return null;
    };
  }


  goBack(action: any): void {
    this.commonService.goBack(action);
  }
}

