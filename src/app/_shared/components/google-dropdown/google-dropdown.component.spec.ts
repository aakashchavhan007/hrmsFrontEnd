import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GoogleDropdownComponent } from './google-dropdown.component';

describe('GoogleDropdownComponent', () => {
  let component: GoogleDropdownComponent;
  let fixture: ComponentFixture<GoogleDropdownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GoogleDropdownComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GoogleDropdownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
