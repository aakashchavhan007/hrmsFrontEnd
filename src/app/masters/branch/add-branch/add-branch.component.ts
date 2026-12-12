import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { FileUploadComponent } from '@shared/components/file-upload/file-upload.component';
import { CommonService } from 'app/_services/common.service';
import { ALERT_MESSAGES } from 'app/_services/commons/common-static';
import { DocPreviewComponent } from 'app/_shared/components/doc-preview/doc-preview.component';
import { SharedModule } from 'app/_shared/shared.module';
import { MasterServiceService } from 'app/masters/_service/master-service.service';
import { LocationPickerDialogComponent, LocationPickerResult } from './location-picker-dialog.component';

interface DocumentItem {
  id: any;
  fileName?: string;
  filePath?: string;
  documentType?: string;
  serviceName?: string;
  isDefault?: boolean;
  activeFlag?: string;
  documentName?: string;
  name?: string;
  [key: string]: any;
}

interface GroupedDocuments {
  [key: string]: DocumentItem[];
}
@Component({
  selector: 'app-add-branch',
  imports: [SharedModule,
    // FileUploadComponent
  ],
  templateUrl: './add-branch.component.html',
  styleUrl: './add-branch.component.scss'
})
export class AddBranchComponent {

  form!: FormGroup;
  state: any = {};
  localStorageData: any = null;
  uploadedFiles: { [key: string]: File | null } = {};

  constructor(private fb: FormBuilder, private commonService: CommonService, private masterService: MasterServiceService, private dialog: MatDialog) { }
  currentUser: any = null;
  // 1. Original List
  uploadedDocumentList: DocumentItem[] = [];
  // 2. Grouped documents map
  groupedDocumentList: GroupedDocuments = this.initEmptyGroupedDocuments();
  // 3. Default letter documents
  defaultLetterList: DocumentItem[] = [];
  isLoadingDocuments = false;

  initEmptyGroupedDocuments(): GroupedDocuments {
    return {
      'AUTHORITY_SIGN': [],
      'HEADER': [],
      'FOOTER': [],
      'WATER_MARK': [],
      'PAYMENT_RECEIPT_SIGN': [],
      'PAYMENT_RECIEPT_SIGN': [],
      'LOGO': [],
      'DEFAULT_LETTER': [],
      'LETTER_HEAD': []
    };
  }

  ngOnInit(): void {
    this.state = history.state;
    this.fetchDistrict(null);
    this.fetchTaluka(null);
    this.fetchState();
    this.getOrganizationList();
    this.localStorageData = this.commonService.getLocalStorageData();

    this.form = this.fb.group({
      id: [null],
      branchName: ['', Validators.required],
      organizationId: [null, Validators.required],
      branchNumber: ['', Validators.required],
      reportHeader: [null],
      reportFooter: [null],
      waterMark: [null],
      paymentRecieptSign: [null],
      authoritySign: [''],
      authorityOne: [null],
      authorityTwo: [null],
      authorityThree: [null],
      authorityFour: [null],
      location: [''],
      address: [''],
      mobileNumber: ['', Validators.required],
      email: ['', Validators.email],
      areaName: [''],
      pincode: [''],
      taluka: [''],
      district: [''],
      state: [''],
      passKey: ['', Validators.required],
      talukaSearch: [''],
      districtSearch: [''],
      stateSearch: [''],
      openTime: [''],
      closeTime: [''],
      weekEnd: [''],
      source: [''],
      defaultSign: [[]],
      defaultLeter: [[]],
      qrAlignment: ['LEFT'],
      authoritySignCount: ['3'],
      activeFlag: ['Y'],
    });

    const currentUserStr = localStorage.getItem('currentUser');
    this.currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    let targetOrgId: any = null;

    if (this.currentUser?.organizationId) {
      targetOrgId = this.currentUser.organizationId;
      this.form.get('organizationId')?.setValue(targetOrgId);
      if (!this.currentUser?.roles?.includes('SUP-ADMIN')) {
        this.form.get('organizationId')?.disable(); // 🔒 disable the field
      }
    }

    if (this.state && this.state.action === 'edit' && this.state.row) {
      this.patchData(this.state.row);
      if (this.state.row.organizationId) {
        targetOrgId = this.state.row.organizationId;
      }
    }

    if (targetOrgId) {
      this.getByOrganizationId(targetOrgId);
    }
  }

  // Time formatting helpers
  formatTimeToHHMM(timeVal: any): string {
    if (!timeVal) return '';
    timeVal = String(timeVal).trim();

    // If format like "09:00:00" or "09:00" or "9:00"
    const match24 = timeVal.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (match24) {
      const hh = match24[1].padStart(2, '0');
      const mm = match24[2];
      return `${hh}:${mm}`;
    }

    // If 12-hour format like "9:00 AM", "09:30 PM", "9:00pm"
    const match12 = timeVal.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/i);
    if (match12) {
      let hours = parseInt(match12[1], 10);
      const mins = match12[2];
      const modifier = match12[3].toUpperCase();
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      return `${String(hours).padStart(2, '0')}:${mins}`;
    }

    return timeVal;
  }

  format12HourPreview(time24: string): string {
    if (!time24) return '';
    const parts = time24.split(':');
    if (parts.length < 2) return '';
    let h = parseInt(parts[0], 10);
    const m = parts[1].substring(0, 2);
    if (isNaN(h)) return '';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
  }

  setTimeValue(controlName: string, time24: string) {
    this.form.get(controlName)?.setValue(time24);
    this.form.get(controlName)?.markAsDirty();
  }

  openPicker(inputElem: HTMLInputElement) {
    if (inputElem && typeof inputElem.showPicker === 'function') {
      try {
        inputElem.showPicker();
      } catch (e) {
        inputElem.focus();
      }
    } else if (inputElem) {
      inputElem.focus();
    }
  }

  // Location Handling
  isFetchingLocation: boolean = false;
  locationStatusMessage: string = '';
  locationStatusError: boolean = false;

  getCurrentLocation() {
    if (!navigator.geolocation) {
      this.locationStatusError = true;
      this.locationStatusMessage = 'Geolocation is not supported by your browser.';
      return;
    }

    this.isFetchingLocation = true;
    this.locationStatusError = false;
    this.locationStatusMessage = 'Fetching current live GPS location...';

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.isFetchingLocation = false;
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = Math.round(position.coords.accuracy);
        const mapUrl = `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;

        this.form.patchValue({ location: mapUrl });
        this.locationStatusError = false;
        this.locationStatusMessage = `✓ Live location captured: ${lat.toFixed(4)}, ${lng.toFixed(4)} (±${accuracy}m)`;

        this.reverseGeocode(lat, lng);
      },
      (error) => {
        this.isFetchingLocation = false;
        this.locationStatusError = true;
        switch (error.code) {
          case error.PERMISSION_DENIED:
            this.locationStatusMessage = 'Location permission was denied in your browser settings.';
            break;
          case error.POSITION_UNAVAILABLE:
            this.locationStatusMessage = 'GPS position information is unavailable.';
            break;
          case error.TIMEOUT:
            this.locationStatusMessage = 'Location request timed out. Please try again.';
            break;
          default:
            this.locationStatusMessage = 'Could not get live location.';
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  openMapPickerDialog() {
    const dialogRef = this.dialog.open(LocationPickerDialogComponent, {
      width: '90vw',
      maxWidth: '850px',
      data: {
        initialLocation: this.form.get('location')?.value,
        initialAddress: this.form.get('address')?.value
      }
    });

    dialogRef.afterClosed().subscribe((result: LocationPickerResult | null) => {
      if (result && result.locationUrl) {
        this.form.patchValue({ location: result.locationUrl });
        this.locationStatusError = false;
        this.locationStatusMessage = `✓ Location selected: ${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}`;

        if (!this.form.get('pincode')?.value && result.pincode) {
          this.form.patchValue({ pincode: result.pincode });
        }
        if (!this.form.get('areaName')?.value && result.areaName) {
          this.form.patchValue({ areaName: result.areaName });
        }
        if (!this.form.get('address')?.value && result.address) {
          this.form.patchValue({ address: result.address });
        }
      }
    });
  }

  openInGoogleMaps() {
    const loc = this.form.get('location')?.value;
    if (!loc) return;
    let url = loc;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      const match = url.match(/^[-+]?[0-9]*\.?[0-9]+,\s*[-+]?[0-9]*\.?[0-9]+$/);
      if (match) {
        url = `https://www.google.com/maps?q=${url.replace(/\s+/g, '')}`;
      } else {
        url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(url)}`;
      }
    }
    window.open(url, '_blank');
  }

  reverseGeocode(lat: number, lng: number) {
    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.address) {
          const addr = data.address;
          if (!this.form.get('pincode')?.value && addr.postcode) {
            this.form.patchValue({ pincode: addr.postcode });
          }
          if (!this.form.get('areaName')?.value && (addr.suburb || addr.neighbourhood || addr.city_district || addr.locality)) {
            this.form.patchValue({ areaName: addr.suburb || addr.neighbourhood || addr.city_district || addr.locality });
          }
          if (!this.form.get('address')?.value && data.display_name) {
            this.form.patchValue({ address: data.display_name });
          }
        }
      })
      .catch(err => {
        console.warn('Reverse geocode note:', err);
      });
  }

  patchData(data: any) {
    if (!data) return;
    this.form.patchValue(data);

    const toNumericOrNull = (val: any) => {
      if (val === null || val === undefined || val === '') return null;
      const num = Number(val);
      return isNaN(num) ? val : num;
    };

    const toNumericArray = (val: any) => {
      if (!val) return [];
      if (Array.isArray(val)) return val.map(toNumericOrNull).filter(x => x !== null);
      return String(val).split(',').map(s => toNumericOrNull(s.trim())).filter(x => x !== null);
    };

    this.form.patchValue({
      authorityOne: toNumericOrNull(data.authorityOne),
      authorityTwo: toNumericOrNull(data.authorityTwo),
      authorityThree: toNumericOrNull(data.authorityThree),
      authorityFour: toNumericOrNull(data.authorityFour),
      reportHeader: toNumericOrNull(data.reportHeader),
      reportFooter: toNumericOrNull(data.reportFooter),
      waterMark: toNumericOrNull(data.waterMark),
      paymentRecieptSign: toNumericOrNull(data.paymentRecieptSign),
      openTime: this.formatTimeToHHMM(data.openTime),
      closeTime: this.formatTimeToHHMM(data.closeTime),
      defaultSign: toNumericArray(data.defaultSign),
      defaultLeter: toNumericArray(data.defaultLeter)
    });
  }

  getByOrganizationId(organizationId?: any) {
    if (!organizationId) {
      this.uploadedDocumentList = [];
      this.defaultLetterList = [];
      this.groupedDocumentList = this.initEmptyGroupedDocuments();
      return;
    }
    this.isLoadingDocuments = true;
    this.masterService.getByOrganizationId(organizationId).subscribe({
      next: (resp: any) => {
        this.isLoadingDocuments = false;
        const docs = resp?.uploadedDocumentList || resp?.data?.uploadedDocumentList || (Array.isArray(resp) ? resp : []);
        this.uploadedDocumentList = docs || [];
        this.groupedDocumentList = this.groupByDocumentType(this.uploadedDocumentList);
        this.buildDefaultLetterList();
      },
      error: (err: any) => {
        this.isLoadingDocuments = false;
        console.error('Error fetching documents for organization:', err);
      }
    });
  }

  orgnizationSelectionEvent(organizationId: any) {
    if (organizationId) {
      this.getByOrganizationId(organizationId);
    } else {
      this.uploadedDocumentList = [];
      this.defaultLetterList = [];
      this.groupedDocumentList = this.initEmptyGroupedDocuments();
    }
  }

  fetchTaluka(districtId: any) {
    this.talukaList = [];
    this.filteredTalukatList = [];
    // const stateId = this.form.get('stateId')?.value?.toLowerCase() || '';
    if (districtId) {
      this.masterService.getAllTalukaByDistrictId(districtId).subscribe((data: any) => {
        if (data) {
          this.talukaList = data;
          this.filteredTalukatList = data
        }
      })
    } else {

      this.masterService.getAllActiveTaluka().subscribe((data: any) => {

        if (data['content']) {
          this.talukaList = data['content'];
          this.filteredTalukatList = data['content']
        }
      })
    }
  }
  filteredTalukatList: any[] = [];
  talukaList: any = [];
  filterTalukaList() {
    const search = this.form.get('talukaSearch')?.value?.toLowerCase() || '';
    this.filteredTalukatList = this.talukaList.filter((dist: any) =>
      (`${dist.talukaName}`)
        .toLowerCase()
        .includes(search)
    );
  }



  authoritySignCount(count: any) {


  }
  qrAlignment(alignment: any) {


  }
  fetchDistrict(stateId: any) {
    this.districtList = [];
    this.filteredDistrictList = [];
    // const stateId = this.form.get('stateId')?.value?.toLowerCase() || '';
    if (stateId) {
      this.masterService.getAllDistrictByStateId(stateId).subscribe((data: any) => {
        if (data) {
          this.districtList = data;
          this.filteredDistrictList = data;
        }
      });
    } else {

      this.masterService.getAllActiveDistrict().subscribe((data: any) => {

        if (data['content']) {
          this.districtList = data['content'];
          this.filteredDistrictList = data['content'];
        }
      });
    }
  }
  filteredDistrictList: any[] = [];
  districtList: any = [];
  filterDistrictList() {
    const search = this.form.get('districtSearch')?.value?.toLowerCase() || '';
    this.filteredDistrictList = this.districtList.filter((dist: any) =>
      (`${dist.districtName}`)
        .toLowerCase()
        .includes(search)
    );
  }


  fetchState() {
    this.masterService.getAllActiveState().subscribe((data: any) => {

      if (data['content']) {
        this.stateList = data['content'];
        this.filteredStateList = data['content']
      }
    })
  }
  filteredStateList: any[] = [];
  stateList: any = [];
  filterStateList() {
    const search = this.form.get('stateSearch')?.value?.toLowerCase() || '';
    this.filteredStateList = this.stateList.filter((state: any) =>
      (`${state.state}`)
        .toLowerCase()
        .includes(search)
    );
  }


  // Helper function to group the array safely
  groupByDocumentType(documents: DocumentItem[]): GroupedDocuments {
    const acc: GroupedDocuments = this.initEmptyGroupedDocuments();
    if (!Array.isArray(documents)) {
      return acc;
    }
    documents.forEach((currentDoc: any) => {
      if (!currentDoc) return;
      const rawType = (currentDoc.documentType || currentDoc.key || currentDoc.documentTypeName || '').toString().trim().toUpperCase();
      if (!rawType) return;
      if (!acc[rawType]) {
        acc[rawType] = [];
      }
      acc[rawType].push(currentDoc);

      // Handle synonymous spelling for PAYMENT_RECEIPT_SIGN / PAYMENT_RECIEPT_SIGN
      if (rawType === 'PAYMENT_RECEIPT_SIGN') {
        acc['PAYMENT_RECIEPT_SIGN'].push(currentDoc);
      } else if (rawType === 'PAYMENT_RECIEPT_SIGN') {
        acc['PAYMENT_RECEIPT_SIGN'].push(currentDoc);
      }
    });
    return acc;
  }

  buildDefaultLetterList() {
    if (!Array.isArray(this.uploadedDocumentList)) {
      this.defaultLetterList = [];
      return;
    }
    const filtered = this.uploadedDocumentList.filter((doc: any) => {
      if (!doc) return false;
      const type = (doc.documentType || doc.key || doc.documentTypeName || '').toString().trim().toUpperCase();
      return ['FOOTER', 'WATER_MARK', 'HEADER', 'DEFAULT_LETTER', 'LETTER_HEAD'].includes(type);
    });
    this.defaultLetterList = filtered.length > 0 ? filtered : [...this.uploadedDocumentList];
  }

  // Helper function to convert the object keys (document types) into an array for *ngFor
  getGroupKeys(groupedDocs: GroupedDocuments): string[] {
    return Object.keys(groupedDocs || {});
  }

  errorMessage: any;
  saveBranch() {

    if (this.form.valid) {
      this.errorMessage = null;
      this.commonService.passParameter(ALERT_MESSAGES.SAVE_CONFIRM).then((confirmed) => {
        if (confirmed) {
          const defaultSignVal = this.form.value.defaultSign ? (Array.isArray(this.form.value.defaultSign) ? this.form.value.defaultSign.join(',') : this.form.value.defaultSign) : '';
          const defaultLeterVal = this.form.value.defaultLeter ? (Array.isArray(this.form.value.defaultLeter) ? this.form.value.defaultLeter.join(',') : this.form.value.defaultLeter) : '';

          this.masterService.saveBranch({
            ...this.form.getRawValue(),
            openTime: this.formatTimeToHHMM(this.form.get('openTime')?.value),
            closeTime: this.formatTimeToHHMM(this.form.get('closeTime')?.value),
            defaultSign: defaultSignVal,
            defaultLeter: defaultLeterVal
          }).subscribe((resp: any) => {
            if (resp.status === 'SUCCESS' || resp.status === 'success' || resp.statusCode === 200) {
              history.back();
            } else {
              this.errorMessage = resp.message || 'Error saving branch';
            }
          });
        }
      });
    } else {
      console.log('Form is invalid', this.form.value);
      this.form.markAllAsTouched();
    }
  }
  onMobileInput(event: any) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
  }


  goBack(action: any): void {
    this.commonService.goBack(action);
  }


  filteredOrganizationList: any[] = [];
  organizationList: any[] = [];
  userSearch: string = '';
  getOrganizationList() {
    this.masterService.getAllOrganization({ dropdown: true, activeFlag: 'Y' }).subscribe({
      next: (res) => {
        if (res['content']) {
          this.organizationList = res['content'] || [];
          this.filteredOrganizationList = [...this.organizationList];

          const currentOrgId = this.form.get('organizationId')?.value || this.currentUser?.organizationId;
          if (currentOrgId) {
            if (!this.uploadedDocumentList || this.uploadedDocumentList.length === 0) {
              this.getByOrganizationId(currentOrgId);
            }
          } else if (this.organizationList.length === 1 && !this.currentUser?.roles?.includes('SUP-ADMIN')) {
            this.form.get('organizationId')?.setValue(this.organizationList[0].id);
            this.getByOrganizationId(this.organizationList[0].id);
          }
        }
      },
      error: (err) => {
        console.error('Error fetching organization list:', err);
      }
    });
  }

  filterOrganizationList() {
    const search = this.userSearch.toLowerCase();
    this.filteredOrganizationList = this.organizationList.filter(user =>
      (`${user.organizationName}`)
        .toLowerCase()
        .includes(search)
    );
  }

  viewDocument(id: any) {
    if (!id) {
      console.warn('No document selected to preview.');
      return;
    }
    const doc = this.uploadedDocumentList.find(d => d.id === id || String(d.id) === String(id) || d.fileName === id);
    if (!doc || !doc.filePath) {
      console.warn('Document details or file path not found.');
      return;
    }

    if (this.commonService.previewDocument) {
      this.commonService.previewDocument(doc.filePath);
    }
  }

  viewSelectedDocuments() {
    const selectedIds: any[] = this.form.get('defaultSign')?.value || [];

    if (!selectedIds.length) {
      this.errorMessage = 'Please select at least one document to view.';
      return;
    }

    selectedIds.forEach(id => {
      this.viewDocument(id);
    });
  }

}
