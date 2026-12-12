import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstDocumentTypeComponent } from './mst-document-type.component';

describe('MstDocumentTypeComponent', () => {
  let component: MstDocumentTypeComponent;
  let fixture: ComponentFixture<MstDocumentTypeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstDocumentTypeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstDocumentTypeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
