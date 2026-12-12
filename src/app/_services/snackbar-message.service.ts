import { Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class SnackbarMessageService {

  constructor(private snackbar: MatSnackBar) {}

  showSuccess(message: string): void {
    this.showMessage(message, ['snackbar-success']);
  }

  showError(message: string): void {
    this.showMessage(message, ['snackbar-error']);
  }

  showWarning(message: string): void {
    this.showMessage(message, ['snackbar-warning']);
  }

  showInfo(message: string): void {
    this.showMessage(message, ['snackbar-info']);
  }

  private showMessage(message: string, panelClass: string[]): void {
    const config: MatSnackBarConfig = {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: panelClass,
    };
    this.snackbar.open(message, 'Close', config);
  }
}

