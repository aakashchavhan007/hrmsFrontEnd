import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { SharedModule } from '../shared.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { BottomSheetData } from 'app/_services/commons/bottom-sheet-data';

@Component({
  selector: 'app-bottom-dialog',
  templateUrl: './bottom-dialog.component.html',
  styleUrls: ['./bottom-dialog.component.scss'],
  imports: [
    SharedModule  
]

})
export class BottomDialogComponent implements OnInit {
  isChecked = false;

  // Define the options for the dialog
  options: any[] = [];

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: any,
    private _bottomSheetRef: MatBottomSheetRef<BottomDialogComponent>
  ) {
    this.options = BottomSheetData.allListData[this.data.index].list;
    // Access static property without creating an instance

  }

  ngOnInit(): void {
    // this.options = this.data.list;
    // this.options = BottomSheetData.allListData[this.data.index].list;
  }

  actionTaken(button: any): void {
    this.closeSheet(false, button);
  }

  openLink(event: MouseEvent): void {
    this._bottomSheetRef.dismiss();
    event.preventDefault();
  }

  onClose(): void {
    this.closeSheet(true, {});
  }

  closeSheet(status: boolean, button: any): void {
    // Pass data back when closing the bottom sheet
    this._bottomSheetRef.dismiss({ status: status, data: button });
  }
}
