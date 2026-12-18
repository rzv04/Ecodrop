import { AsyncPipe, DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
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
  private readonly document = inject(DOCUMENT);
  protected readonly menuOpen = signal(false);
  protected readonly darkTheme = signal(false);

  constructor() {
    const browser = this.document.defaultView;
    let preference: string | null = null;
    try {
      preference = browser?.localStorage.getItem('ecodrop.theme') ?? null;
    } catch {
      // The theme can still be changed for the current page.
    }
    this.applyTheme(
      preference
        ? preference === 'dark'
        : !!browser?.matchMedia?.('(prefers-color-scheme: dark)').matches,
    );
  }

  protected toggleTheme(): void {
    this.applyTheme(!this.darkTheme());
    try {
      this.document.defaultView?.localStorage.setItem(
        'ecodrop.theme',
        this.darkTheme() ? 'dark' : 'light',
      );
    } catch {
      // Storage is optional.
    }
  }

  private applyTheme(dark: boolean): void {
    this.darkTheme.set(dark);
    const root = this.document.documentElement;
    root.dataset['theme'] = dark ? 'dark' : 'light';
    root.classList.toggle('calcite-mode-dark', dark);
    const mapTheme = this.document.querySelector<HTMLLinkElement>('#arcgis-theme');
    if (mapTheme) mapTheme.href = dark ? 'arcgis-theme-dark.css' : 'arcgis-theme.css';
  }

  protected readonly user$ = this.auth.currentUser$;

  protected async logout(): Promise<void> {
    this.menuOpen.set(false);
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
