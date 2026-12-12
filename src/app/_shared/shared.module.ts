import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MaterialModule } from './material.module';
import { FeatherIconsModule } from './components/feather-icons/feather-icons.module';
import { SharedLoaderComponent } from './components/shared-loader/shared-loader.component';
import { MY_DATE_FORMATS } from './utils/com-function-utils';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MomentDateAdapter } from '@angular/material-moment-adapter';
import { GoogleDropdownComponent } from './components/google-dropdown/google-dropdown.component';
import { LivehealthDatePickerComponent } from './components/livehealth-date-picker/livehealth-date-picker.component';
import { ColumnFilterComponent } from './components/column-filter/column-filter.component';
import { SelectAlwaysBelowDirective } from './directives/select-always-below.directive';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    FeatherIconsModule,
    GoogleDropdownComponent,
    LivehealthDatePickerComponent,
    ColumnFilterComponent,
    SelectAlwaysBelowDirective,
    // PdfViewerModule
  ],
  exports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    MaterialModule,
    FeatherIconsModule,
    GoogleDropdownComponent,
    LivehealthDatePickerComponent,
    ColumnFilterComponent,
    SelectAlwaysBelowDirective,
  ],
   providers: [
    { provide: DateAdapter, useClass: MomentDateAdapter, deps: [MAT_DATE_LOCALE] },
    { provide: MAT_DATE_FORMATS, useValue: MY_DATE_FORMATS }
  ]

})
export class SharedModule { }
