import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MstDocumentTypeFormComponent } from './mst-document-type-form.component';

describe('MstDocumentTypeFormComponent', () => {
  let component: MstDocumentTypeFormComponent;
  let fixture: ComponentFixture<MstDocumentTypeFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MstDocumentTypeFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MstDocumentTypeFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
