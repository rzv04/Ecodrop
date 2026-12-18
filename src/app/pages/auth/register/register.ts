import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Registration page (structure only).
 * TODO (T13): form validation and messages. TODO (T07): Firebase account creation.
 */
@Component({
  selector: 'app-register',
  imports: [RouterLink],
  templateUrl: './register.html',
  styleUrl: '../auth.css',
})
export class Register {
  protected submit(event: Event): void {
    event.preventDefault();
  }
}
