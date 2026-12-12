import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BottomDialogComponent } from './bottom-dialog.component';

describe('BottomDialogComponent', () => {
  let component: BottomDialogComponent;
  let fixture: ComponentFixture<BottomDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [BottomDialogComponent]
    });
    fixture = TestBed.createComponent(BottomDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
