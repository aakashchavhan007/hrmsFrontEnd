import { SweetAlertIcon } from "sweetalert2";

export interface ConfirmationModel {
    title: string;
    text: string;
    icon: SweetAlertIcon;
    showCancelButton: any;
    confirmButtonText: string,
    cancelButtonText: string,
    reverseButtons: any,
  }
  