import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavLink {
  path: string;
  label: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  protected readonly links: NavLink[] = [
    { path: '/harta', label: 'Hartă' },
    { path: '/despre', label: 'Despre' },
    { path: '/admin', label: 'Administrare' },
  ];
}
