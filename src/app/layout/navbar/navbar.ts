import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../services/auth.service';

interface NavLink {
  path: string;
  label: string;
}

@Component({
  selector: 'app-navbar',
  imports: [AsyncPipe, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user$ = this.auth.currentUser$;

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigate(['/harta']);
  }

  protected readonly links: NavLink[] = [
    { path: '/harta', label: 'Hartă' },
    { path: '/reports', label: 'Raportări SGR' },
    { path: '/despre', label: 'Despre' },
    { path: '/admin', label: 'Administrare' },
  ];
}
