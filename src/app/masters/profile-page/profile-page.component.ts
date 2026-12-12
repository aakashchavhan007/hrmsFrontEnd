import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MasterServiceService } from '../_service/master-service.service';
import { SharedModule } from 'app/_shared/shared.module';
import { AuthService } from '@core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'environments/environment';
import { CommonService } from 'app/_services/common.service';
import { catchError, of } from 'rxjs';
import { SubSink } from 'subsink';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.scss'
})
export class ProfilePageComponent implements OnInit, OnDestroy {
  userData: any;
  userRole: any;
  private subs = new SubSink();

  constructor(
    public masterService: MasterServiceService,
    public authenticationService: AuthService,
    private http: HttpClient,
    private commonService: CommonService
  ) { }

  ngOnInit() {
    console.log('[ProfilePage] Initializing component...');

    // 1. Initial load from localStorage for fast UI
    const stored = localStorage.getItem('currentUser');
    if (stored) {
      this.userData = JSON.parse(stored);
      this.userRole = this.userData?.['roles']?.[0];
      this.fetchPhotoIfNeeded();
    }

    // 2. FORCE REFRESH FROM SERVER on every init
    this.refreshUserDataFromServer();

    // 3. Subscribe to AuthService updates
    this.subs.sink = this.authenticationService.currentUser
      .subscribe((user: any) => {
        console.log('[ProfilePage] AuthService update:', user);
        if (user && Object.keys(user).length > 0) {
          this.userData = { ...user };
          this.userRole = this.userData?.['roles']?.[0];
          this.fetchPhotoIfNeeded();
        }
      });
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  refreshUserDataFromServer() {
    const stored = localStorage.getItem('currentUser');
    if (!stored) return;
    const user = JSON.parse(stored);
    const userId = user.id;
    const role = user.roles?.[0];

    if (!userId || !role) return;

    console.log(`[ProfilePage] Refreshing user data from server for ID: ${userId}, Role: ${role}`);

    let obs$;
    if (role === 'STAFF') obs$ = this.masterService.getStaffById(userId);
    else if (role === 'ADMIN') obs$ = this.masterService.getAdminById(userId);
    else if (role === 'SUP-ADMIN') obs$ = this.masterService.getSuperAdminById(userId);
    else if (role === 'Doctor') obs$ = this.masterService.getByDoctorId(userId);
    else if (role === 'BRANCH-MANAGER') obs$ = this.masterService.getBranchHeadById(userId);

    if (obs$) {
      obs$.pipe(catchError(err => {
        console.error('[ProfilePage] Failed to refresh user data from server', err);
        return of(null);
      })).subscribe((res: any) => {
        if (res) {
          console.log('[ProfilePage] Server-side user data refreshed:', res);
          // Sync back to local storage and subject
          const updatedUser = { ...this.userData, ...res };
          this.userData = updatedUser;
          localStorage.setItem('currentUser', JSON.stringify(updatedUser));
          this.authenticationService.currentUserSubject.next(updatedUser);
          this.fetchPhotoIfNeeded();
        }
      });
    }
  }

  fetchPhotoIfNeeded() {
    if (!this.userData) return;

    // Use userProfilePath from login response if available
    const path = this.userData.userProfilePath || this.userData.profilePath || this.userData.profilePhotoPath;
    console.log('[ProfilePage] Checking path:', path);

    if (path && (!this.userData.profilePhotoUrl || this.userData.profilePhotoUrl === 'assets/images/user/usrbig3.jpg')) {
      this.getProfilePreview(path);
    }
  }

  getProfilePreview(filePath: string) {
    if (!filePath) return;
    console.log('[ProfilePage] Requesting Preview API for:', filePath);
    this.commonService.getDocPreview(filePath).subscribe({
      next: (resp: any) => {
        if (resp && resp.uri) {
          const byteCharacters = atob(resp.uri);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: resp.mimeType || 'image/png' });
          this.userData.profilePhotoUrl = URL.createObjectURL(blob);
        }
      },
      error: (err: any) => console.error('[ProfilePage] Preview fetch error:', err)
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.masterService.showConfirmation('Upload Photo', 'Do you want to save this as your new profile photo?', 'Save').then((result: any) => {
        if (result.isConfirmed) {
          this.proceedWithUpload(file);
        }
      });
    }
  }

  private proceedWithUpload(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('appName', 'WT');
    formData.append('serviceName', 'profile_photos');

    this.http.post(`${environment.apiUrl}/api/file/upload`, formData).subscribe({
      next: (res: any) => {
        if (res && res.filePath) {
          this.userData.profilePath = res.filePath;
          this.userData.profilePhotoPath = res.filePath;
          this.userData.userProfilePath = res.filePath; // Sync with new field
          this.updateProfile();
        }
      },
      error: (err: any) => console.error('[ProfilePage] Upload failed', err)
    });

    const reader = new FileReader();
    reader.onload = () => this.userData.profilePhotoUrl = reader.result as string;
    reader.readAsDataURL(file);
  }

  updateProfile() {
    let saveObs;
    const role = this.userData.roles[0];

    // 1. User Master Save (Directly update the user's profilePath)
    if (role === 'STAFF') saveObs = this.masterService.saveStaff(this.userData);
    else if (role === 'ADMIN') saveObs = this.masterService.saveAdmin(this.userData);
    else if (role === 'SUP-ADMIN') saveObs = this.masterService.saveSuperAdmin(this.userData);
    else if (role === 'Doctor') saveObs = this.masterService.saveDoctor(this.userData);
    else if (role === 'BRANCH-MANAGER' || role === 'BRANCH-HEAD') saveObs = this.masterService.saveBranchManager(this.userData);

    if (saveObs) {
      saveObs.subscribe({
        next: (res: any) => {
          if (res.status === 'SUCCESS') {
            this.handleSuccessfulSave();
          }
        },
        error: (err: any) => console.error('[ProfilePage] User Save failed', err)
      });
    }

    // 2. Organization Document Sync (Add to organization_documents table)
    if (this.userData.organizationId) {
      this.masterService.getByOrganizationId(this.userData.organizationId).subscribe(orgRes => {
        if (orgRes) {
          // Ensure uploadedDocumentList exists
          if (!orgRes.uploadedDocumentList) orgRes.uploadedDocumentList = [];

          // Create the new document entry as requested (OrganizationDocument entity)
          const newDoc = {
            fileName: this.userData.fullName + '_profile_photo',
            filePath: this.userData.profilePath,
            documentType: 'PROFILE_PHOTO',
            organizationId: this.userData.organizationId,
            userId: this.userData.id,
            activeFlag: 'Y'
          };

          // Check if a profile photo entry already exists for this user and update it, or add new
          const existingIdx = orgRes.uploadedDocumentList.findIndex((d: any) => d.documentType === 'PROFILE_PHOTO' && d.userId === this.userData.id);
          if (existingIdx > -1) {
            orgRes.uploadedDocumentList[existingIdx] = { ...orgRes.uploadedDocumentList[existingIdx], ...newDoc };
          } else {
            orgRes.uploadedDocumentList.push(newDoc);
          }

          // Save via organizationMaster/save (which HeadBranch uses)
          this.masterService.saveHeadBranch(orgRes).subscribe(saveRes => {
            console.log('[ProfilePage] Org Document List Updated:', saveRes);
            this.handleSuccessfulSave();
          });
        }
      });
    }
  }

  private handleSuccessfulSave() {
    localStorage.setItem('currentUser', JSON.stringify(this.userData));
    this.authenticationService.currentUserSubject.next(this.userData);
    if (this.userData.profilePath) {
      this.getProfilePreview(this.userData.profilePath);
    }
    this.masterService.showSuccess('Profile photo updated successfully!');
  }

  getByIdStaff(id: any) {
    if (!id) return;
    this.masterService.getStaffById(id).subscribe((res: any) => {
      if (res) {
        this.userData = { ...this.userData, ...res };
        localStorage.setItem('currentUser', JSON.stringify(this.userData));
        this.fetchPhotoIfNeeded();
      }
    });
  }

  logout() {
    this.authenticationService.logout();
    location.reload();
  }
}

