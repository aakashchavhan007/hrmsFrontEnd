import {
  Component,
  Input,
  forwardRef,
  OnInit,
  ViewChild,
  ElementRef,
  ViewChildren,
  QueryList,
  Injector,
  HostBinding,
  SimpleChanges
} from '@angular/core';

import {
  AbstractControl,
  ControlValueAccessor,
  FormControl,
  FormsModule,
  NG_VALUE_ACCESSOR,
  NgControl,
  ReactiveFormsModule
} from '@angular/forms';

import { MatOption } from '@angular/material/core';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { SharedModule } from 'app/_shared/shared.module';

import {
  Subject,
  debounceTime,
  distinctUntilChanged,
  switchMap,
  tap,
  finalize,
  Observable
} from 'rxjs';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DropdownType } from 'app/_shared/utils/global_statics';
import { DropdownRegistry } from 'app/_shared/utils/dropdown-registry.service';
import { DropdownConfig } from 'app/_shared/utils/dropdown.interface';
// export interface DropdownConfig{
//   api:(search:string)=>Observable<any>;
//   bindLabel:string;
//   bindValue:string;
//   placeholder:string;
//   bindLabelName:string;
//   labelFormatter:(item:any)=>string;
//   multiple?:boolean;
// }

@Component({
  selector: 'app-google-dropdown',
  templateUrl: './google-dropdown.component.html',
  styleUrls: ['./google-dropdown.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => GoogleDropdownComponent),
      multi: true
    }
  ],
  standalone: true,
  imports: [
    SharedModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    ReactiveFormsModule,
    FormsModule
  ]
})
export class GoogleDropdownComponent
  implements ControlValueAccessor, OnInit {

  @Input() api!: (search: string) => any;
  @Input() multiple = false;
  @Input() allowHtml = false;
  @Input() showSearch = true;
  @Input() dependency$: Observable<any> | null = null;
@Input() config!: DropdownConfig;
@Input() type!: DropdownType;
@Input() params?: any;

  @Input() bindLabel: string = 'name';
  @Input() bindValue: string = 'id';
  @Input() placeholder: string = 'Select';
  @Input() bindLabelName: string = 'Select';
  @Input() labelFormatter: any = (item: any) => item?.name || '';

  @ViewChildren(MatOption) options!: QueryList<MatOption>;
  @ViewChild(MatSelect) matSelect!: MatSelect;
  @ViewChild('searchInput') searchInput!: ElementRef;

  searchText: any = '';
  activeOptionIndex = -1;

  search$ = new Subject<string>();
expanded = false;
  list: any[] = [];
  loading = false;

  value: any;

  // ⭐ CRITICAL — stores selected objects permanently
  selectedMap = new Map<any, any>();

  private ngControl: NgControl | null = null;

  constructor(private injector: Injector, private dropdownRegistry: DropdownRegistry ) {}

  // ===============================
  // FORM STATE
  // ===============================

  @HostBinding('class.ng-invalid')
  get invalid() {
    return this.control?.invalid && this.control?.touched;
  }

  @HostBinding('class.ng-touched')
  get touched() {
    return this.control?.touched;
  }

  get control(): FormControl | null {
    return this.ngControl?.control as FormControl | null;
  }

  // ===============================
  // INIT
  // ===============================

  ngOnInit() {
     // ⭐ If type is provided → get config automatically
  if(this.type){
    this.config = this.dropdownRegistry.get(this.type, this.params);
  }

  if(this.config){
    this.api = this.config.api;
    this.bindLabel = this.config.bindLabel;
    this.bindValue = this.config.bindValue;
    this.placeholder =  this.config.placeholder;
    this.bindLabelName = this.config.bindLabelName;
    this.labelFormatter = this.config.labelFormatter;
    this.multiple = this.config.multiple ?? false;
    this.allowHtml = this.config.allowHtml ?? false;
  }

//      if(this.config){
//    this.api = this.config.api;
//    this.bindLabel = this.config.bindLabel;
//    this.bindValue = this.config.bindValue;
//    this.placeholder = this.config.placeholder;
//    this.multiple = this.config.multiple ?? false;
//  }

    this.fetchData('');

    // 🔥 SERVER SEARCH
    this.search$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap(() => this.loading = true),

        switchMap(search =>
          this.api(search).pipe(
            finalize(() => this.loading = false)
          )
        )
      )
      .subscribe((res:any) => {

        const apiList = res?.content || [];

        this.list = this.mergeSelectedWithApi(apiList);

      });

    // 🔥 DEPENDENCY CHANGE
    this.dependency$?.subscribe(() => {

      this.value = this.multiple ? [] : null;
      this.selectedMap.clear();
      this.list = [];

      this.fetchData('');

    });
  }

  

summaryParts:any = null;

// toggleExpanded(event: MouseEvent){
//   event.stopPropagation();
//   event.preventDefault();   // ⭐ ADD THIS
//   this.expanded = !this.expanded;
// }
toggleExpanded(event: MouseEvent){
  event.stopPropagation();
  event.preventDefault();

  this.expanded = !this.expanded;

  // 🔥 Recalculate summary
  this.summaryParts = this.buildSummaryParts();
}

private buildSummaryParts(){

 if(!this.value?.length) return null;

 const labels = this.value
   .map((v:any) => this.getSelectedItem(v)?.[this.bindLabel])
   .filter(Boolean);

 if(this.expanded){
   return {
     text: labels.join(', ')
   };
 }

 if(labels.length <= 1){
   return {
     text: labels.join(', ')
   };
 }

 return {
   text: `${labels[0]}`,
   count: labels.length - 1
 };
}


  // ngOnChanges(changes: SimpleChanges) {
  //   if (changes['api']) {
  //     this.fetchData('');
  //   }
  // }

  // ===============================
  // API
  // ===============================

  fetchData(search: string) {

    this.loading = true;

    this.api(search)
      .pipe(finalize(() => this.loading = false))
      .subscribe((res:any) => {

        const apiList = res?.content || [];

        this.list = this.mergeSelectedWithApi(apiList);

      });
  }

  private mergeSelectedWithApi(apiList:any[]) {

    const merged = [...this.selectedMap.values(), ...apiList];

    return Array.from(
      new Map(
        merged.map(item => [item[this.bindValue], item])
      ).values()
    );
  }

  // ===============================
  // SEARCH
  // ===============================
onSearch(val:string, event?: KeyboardEvent){

  const ignoreKeys = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Enter',
    'Tab'
  ];

  if(event && ignoreKeys.includes(event.key)){
    return;
  }

  this.activeOptionIndex = -1;

  // ✅ EMPTY → LOAD CACHE / DEFAULT
  if(val.length === 0){
    this.fetchData('');
    return;
  }

  // ⭐ LOCAL FILTER (SUPER FAST)
  if(val.length < 3){

    const lower = val.toLowerCase();

    this.list = this.list.filter(item =>
      (item[this.bindLabel] || '')
        .toLowerCase()
        .includes(lower)
    );

    return;
  }

  // ✅ SERVER SEARCH
  this.search$.next(val);
}

//   onSearch(val:string,event?: KeyboardEvent){
//  // ✅ BLOCK navigation keys
//   const ignoreKeys = [
//     'ArrowUp',
//     'ArrowDown',
//     'ArrowLeft',
//     'ArrowRight',
//     'Enter',
//     // 'Escape',
//     'Tab'
//   ];

//   if(event && ignoreKeys.includes(event.key)){
//     return;
//   }

//   this.activeOptionIndex = -1; // ⭐ RESET
//     if(val.length === 0){
//       this.fetchData('');
//       return;
//     }

//     // ⭐ INDUSTRY STANDARD
//     if(val.length < 1) return;

//     this.search$.next(val);
//   }

  clearSearch(event: MouseEvent){
    event.stopPropagation();

    this.searchText = '';
    this.fetchData('');

    setTimeout(()=>{
      this.searchInput?.nativeElement.focus();
    });

    this.activeOptionIndex = -1;
  }

  // ===============================
  // CONTROL VALUE ACCESSOR
  // ===============================

  onChange = (val:any)=>{};
  onTouched = ()=>{};

  writeValue(val: any): void {

    this.value = val ?? (this.multiple ? [] : null);

    if(this.multiple && val?.length){

      val.forEach((id:any)=>{

        if(!this.selectedMap.has(id)){

          this.selectedMap.set(id, {
            [this.bindValue]: id,
            [this.bindLabel]: 'Loading...'
          });

        }

      });

    }
  }

  registerOnChange(fn:any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn:any): void {
    this.onTouched = fn;
  }

  setValue(val:any){

  this.value = val;

  if(this.multiple){
 // ⭐ CLEAR OLD
  this.selectedMap.clear();
    val?.forEach((id:any)=>{

      const found = this.list.find(
        x => x[this.bindValue] === id
      );

      if(found){
        this.selectedMap.set(id, found);
      }

    });

  }else{
this.selectedMap.clear();
    const found = this.list.find(
      x => x[this.bindValue] === val
    );

    if(found){
      this.selectedMap.set(val, found);
    }
  }

  this.onChange(this.value);
  this.onTouched();
  this.summaryParts = this.buildSummaryParts();
}


  // setValue(val:any){

  //   this.value = val;

  //   if(this.multiple){

  //     val?.forEach((id:any)=>{

  //       const found = this.list.find(
  //         x => x[this.bindValue] === id
  //       );

  //       if(found){
  //         this.selectedMap.set(id, found);
  //       }

  //     });

  //   }else{

  //     const found = this.list.find(
  //       x => x[this.bindValue] === val
  //     );

  //     if(found){
  //       this.selectedMap.set(val, found);
  //     }
  //   }

  //   this.onChange(this.value);
  //   this.onTouched();
  //   this.summaryParts = this.buildSummaryParts();

  // }

  // ===============================
  // MATERIAL FIX
  // ===============================

  compareByValue = (a:any,b:any) => a === b;

  getSelectedItem(val:any){
    return this.selectedMap.get(val);
  }

  // ===============================
  // UI EVENTS
  // ===============================

  handleDropdown(isOpen: boolean){

    if(!isOpen){
      this.control?.markAsTouched();
    }

    if(isOpen){
        this.activeOptionIndex = -1; // ⭐ RESET
      setTimeout(()=>{
        this.searchInput?.nativeElement.focus();
      },150);

    //  this.fetchData('');
    }
    else{
      this.searchText = '';
      this.fetchData('');
    }
  }

  ngAfterViewInit(){

    this.ngControl = this.injector.get(NgControl, null);

    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

//  getSummary(){

//   if(!this.value?.length) return '';

//   const labels = this.value
//     .map((v:any) => this.getSelectedItem(v)?.[this.bindLabel])
//     .filter(Boolean);

//   // ⭐ WHEN EXPANDED → show ALL
//   if(this.expanded){
//     return labels.join(', ');
//   }

//   // ⭐ COLLAPSED → summary
//   if(labels.length <= 2){
//     return labels.join(', ');
//   }

//   return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
// }
getSummaryParts(){

 if(!this.value?.length) return null;

 const labels = this.value
   .map((v:any) => this.getSelectedItem(v)?.[this.bindLabel])
   .filter(Boolean);

 if(labels.length <= 1){
   return { text: labels.join(', ') };
 }

 return {
   text: `${labels[0]}, ${labels[1]}`,
   count: labels.length - 1
 };
}

private lastParamsJson = '';

// ngOnChanges(changes: SimpleChanges){

//   if(changes['params'] && this.type){

//     const newParamsJson = JSON.stringify(this.params);

//     // ⭐ Prevent duplicate calls
//     if(this.lastParamsJson === newParamsJson){
//       return;
//     }

//     this.lastParamsJson = newParamsJson;

//     this.config = this.dropdownRegistry.get(
//       this.type,
//       this.params
//     );

//     this.api = this.config.api;

//     this.fetchData('');
//   }
// }

ngOnChanges(changes: SimpleChanges){

  if(changes['params'] && this.type){

    const newParamsJson = JSON.stringify(this.params);

    if(this.lastParamsJson === newParamsJson){
      return;
    }

    this.lastParamsJson = newParamsJson;

    // ⭐⭐⭐⭐⭐ CLEAR HERE ONLY
    this.selectedMap.clear();
    this.value = this.multiple ? [] : null;
    this.list = [];

    this.onChange(this.value); // VERY IMPORTANT

    this.config = this.dropdownRegistry.get(
      this.type,
      this.params
    );

    this.api = this.config.api;

    this.fetchData('');
  }
}

get isPanelOpen(): boolean {
  return this.matSelect?.panelOpen ?? false;
}

handleKeydown(event: KeyboardEvent){

  const optionsArray = this.options?.toArray();

  if(!optionsArray?.length) return;

  const key = event.key;

  // ✅ NEVER block typing keys
  const typingKeys = [
    ' ',
    'Spacebar', // old browsers
    'Backspace',
    'Delete'
  ];

  if(typingKeys.includes(key)){
    return; // ⭐ allow normal typing
  }

  // ✅ ARROW DOWN
  // if(key === 'ArrowDown'){
  //   event.preventDefault();

  //   this.activeOptionIndex =
  //     (this.activeOptionIndex + 1) % optionsArray.length;

  //   optionsArray[this.activeOptionIndex]._getHostElement().scrollIntoView({
  //     block:'nearest'
  //   });

  //   optionsArray[this.activeOptionIndex].focus();
  // }

  // // ✅ ARROW UP
  // if(key === 'ArrowUp'){
  //   event.preventDefault();

  //   this.activeOptionIndex =
  //     (this.activeOptionIndex - 1 + optionsArray.length) % optionsArray.length;

  //   optionsArray[this.activeOptionIndex]._getHostElement().scrollIntoView({
  //     block:'nearest'
  //   });

  //   optionsArray[this.activeOptionIndex].focus();
  // }

  // ✅ ENTER → SELECT
  if(key === 'Enter'){
    event.preventDefault();
    event.stopPropagation();

    if(this.activeOptionIndex >= 0){

      const option = optionsArray[this.activeOptionIndex];

      option._getHostElement().click();

      if(!this.multiple){
        this.matSelect?.close();
      }

      this.activeOptionIndex = -1;
    }
  }

  // ✅ ESC → CLEAR
  if(key === 'Escape'){
    this.clearSearch(event as any);
  }
}

getLabel(item:any): string{

  if(this.config?.labelFormatter){
    return this.config.labelFormatter(item);
  }

  return item?.[this.bindLabel];
}

isHtml(){
  return !!this.config?.allowHtml;
}


}
