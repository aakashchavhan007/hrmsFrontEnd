import { Observable } from 'rxjs';

// export interface DropdownConfig {
//   api: (search:string) => Observable<any>;
//   bindLabel: string;
//   bindValue: string;
//   placeholder: string;
//   multiple?: boolean;
// }
export interface DropdownConfig{
  api:(search:string)=>Observable<any>;
  bindLabel:string;
  bindValue:string;
  bindLabelName:string;
  placeholder:string;
  multiple?:boolean;
   labelFormatter?: (item:any)=>string; 
  allowHtml?:boolean;
   // ⭐ NEW
  cache?: boolean;        // should cache?
  cacheTTL?: number;     // cache expiry
}
