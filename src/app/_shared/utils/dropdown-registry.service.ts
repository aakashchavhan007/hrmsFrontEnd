import { MasterServiceService } from "app/masters/_service/master-service.service";
import { DropdownConfig } from "./dropdown.interface";
import { DropdownType, STATUS_LIST } from "./global_statics";
import { Injectable } from "@angular/core";
import { Observable, of, shareReplay } from "rxjs";

@Injectable({ providedIn:'root' })
export class DropdownRegistry {

private cache = new Map<string, CacheEntry>();
  constructor(
    private masterService: MasterServiceService
  ){}

 private dropdownMap: Record<
  DropdownType,
  (params?:any)=>DropdownConfig
> = {

  organization: () => ({

  api:(s:string)=> this.cachedApi(
    `org-${s}`,
    ()=>this.masterService.getAllOrganization({
      searchParam:s,
      dropdown:false,
      activeFlag:'Y',
      page:0,
      size:10
    }),
    5*60*100 // ⭐ 5 minutes
  ),

  bindLabel:'organizationName',
  bindValue:'id',

  placeholder:'Organization',
  bindLabelName:'Select Organization',

  labelFormatter:(item:any)=>`${item.organizationName}`,

  multiple:false,
  allowHtml:false,

  cache:false
}),
// organization: () => ({

//   api:(s:string)=>
//     this.masterService.getAllOrganization({
//       searchParam:s,
//       dropdown:false,
//       activeFlag:'Y',
//       page:0,
//       size:10
//     }),

//   bindLabel:'organizationName',
//   bindValue:'id',
//   placeholder:'Organization',
// bindLabelName:'Select Organization',
//       labelFormatter:(item:any)=>`${item.organizationName}`,
//   multiple:false,
//   allowHtml:false,
//   cache:false,
// }),

status: () => ({
    api: this.staticApi(STATUS_LIST),
    bindLabel:'name',
    bindValue:'value',
    placeholder:'Status',
    bindLabelName:'Select Status',
      labelFormatter:(item:any)=>`${item.name}`,
    multiple:true,
     allowHtml:false,
     cache:false,
}),

    plan: () => ({
      api:(s:string)=>
        this.masterService.getAllPlan({
          searchParam:s,
          dropdown:false,
          page:0,
          size:10
        }),
      bindLabel:'planName',
      bindValue:'id',
      placeholder:'Plan Name',
      bindLabelName:'Select Plan',
      labelFormatter:(item:any)=>`${item.planName}`,
      multiple:false,
      allowHtml:false,
      cache:false,
    }),
  
    referedBy: () => ({
      api:(s:string)=>
        this.masterService.getAllReferedBy({
          searchParam:s,
          dropdown:false,
          page:0,
          size:10
        }),
      bindLabel:'fullName',
      bindValue:'id',
      placeholder:'Refered By',
      bindLabelName:'Select Refered By',
      labelFormatter:(item:any)=>`${item.fullName}`,
      multiple:false,
      allowHtml:false,
      cache:false,
    }),
   
    reminder: () => ({
      api:(s:string)=>
        this.masterService.getAllReminder({
          searchParam:s,
          dropdown:false,
          page:0,
          size:10
        }),
      bindLabel:'name',
      bindValue:'id',
      placeholder:'Reminder',
      bindLabelName:'Select Reminder',
   labelFormatter:(item:any)=>`
  <span class="text-primary">
    ${item?.name ?? ''}
  </span>,
  <span class="text-warning">
    ${item?.type ?? ''}
  </span>`,


      multiple:false,
      allowHtml:true,
      cache:true,          // ⭐ YES
  cacheTTL: 60*60*1000 // 1 hour
    }),

 branch: (params:any) => ({
  api:(s:string)=>{

    // 🚨 HARD STOP — NO API
    if(!params?.organizationId){
      return of({ content: [] });
    }

    return this.masterService.getBranchByOrganizationId({
      searchParam:s,
      organizationId: params.organizationId,
      page:0,
      size:10
    });

  },

  bindLabel:'branchName',
  bindValue:'id',
  placeholder:'Branch',
  bindLabelName:'Select Branch',
      labelFormatter:(item:any)=>`${item.branchName}`,
      allowHtml:false,
      cache:false, 
}),



  };


//   get(type: DropdownType, params?: any){
//   return this.dropdownMap[type](params);
// }

get(
  type: DropdownType,
  params?: any,
  overrides?: Partial<DropdownConfig>
){
  return {
    ...this.dropdownMap[type](params),
    ...overrides
  };
}



private staticApi(list:any[]) {

  return (search:string) => {

    const filtered = !search
      ? list
      : list.filter(x =>
          Object.values(x)
            .join(' ')
            .toLowerCase()
            .includes(search.toLowerCase())
        );

    return of({
      content: filtered
    });

  };

}


//////////////////////////////////////////////////////
// ✅ GLOBAL CACHE WRAPPER
//////////////////////////////////////////////////////

private cachedApi(
  key:string,
  apiCall:()=>Observable<any>,
  ttl:number = 10*60*1000
):Observable<any>{

  const now = Date.now();
  const cached = this.cache.get(key);

  if(cached && cached.expiry > now){
    return cached.observable;
  }

  const request$ = apiCall().pipe(
    shareReplay(1) // ⭐ prevents duplicate HTTP calls
  );

  this.cache.set(key,{
    observable:request$,
    expiry: now + ttl
  });

  return request$;
}

clearCache(type:DropdownType){

  Array.from(this.cache.keys())
    .filter(key => key.startsWith(type))
    .forEach(key => this.cache.delete(key));
}

}

















interface CacheEntry{
  expiry:number;
  observable:Observable<any>;
}