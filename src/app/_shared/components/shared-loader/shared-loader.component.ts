import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-shared-loader',
  templateUrl: './shared-loader.component.html',
  styleUrls: ['./shared-loader.component.scss']
})
export class SharedLoaderComponent {
  @Input() isLoading: boolean = false;
  dots: number[] = [1, 2, 3, 4];
}
