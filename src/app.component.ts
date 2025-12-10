
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { StudentBulkImportComponent } from './components/student-bulk-import/student-bulk-import.component';

@Component({
  selector: 'app-root',
  template: `
    <main class="container mx-auto p-4 sm:p-6 lg:p-8">
      <app-student-bulk-import></app-student-bulk-import>
    </main>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StudentBulkImportComponent],
})
export class AppComponent {}
