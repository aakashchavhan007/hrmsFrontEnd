import { ValidatorFn } from "@angular/forms";

export interface ValidationConfig {

  validator: ValidatorFn;

  key:
     | 'required'
  | 'minlength'
  | 'maxlength'
  | 'email'
  | 'min'
  | 'max'
  | 'pattern'

  // 🇮🇳 Indian Validators
  | 'aadhaar'
  | 'pan'
  | 'mobile'
  | 'accountNumber'
  | 'ifsc'
  | 'pinCode'
  | 'gst'

  // 🔥 Text Safety
  | 'noStartSpace'
  | 'notOnlySpaces'
  | 'noStartDigit'
  | 'noDigits'
  | 'onlyDigits'
  | 'noSpecialChars'
  | 'onlyLetters'

  // 🔐 Security
  | 'strongPassword'
  // Date Validators
  | 'pastDate'
  | 'futureDate'
  | 'maxDate'
  | 'minDate'
  | 'dateRange';

  message: string;
}

export interface FieldConfig {

  type: 'text' | 'number' | 'email' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'date' | 'time' | 'datetime-local';

  label: string;

  placeholder: string;

  inputType: string;

// ⭐ ADD THESE (OPTIONAL!)
  minDate?: Date | null;
  maxDate?: Date | null;
  validations: ValidationConfig[];
}
