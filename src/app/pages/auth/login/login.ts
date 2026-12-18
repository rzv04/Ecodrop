import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Login page (structure only).
 * TODO (T13): form validation and messages. TODO (T07): Firebase sign-in.
 */
@Component({
  selector: 'app-login',
  imports: [RouterLink],
  templateUrl: './login.html',
  styleUrl: '../auth.css',
})
export class Login {
  protected submit(event: Event): void {
    event.preventDefault();
  }
}
