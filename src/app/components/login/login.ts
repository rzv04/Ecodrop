import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: '../../pages/auth/auth.css',
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);
  protected readonly reportPoint = inject(ActivatedRoute).snapshot.queryParamMap.get('point');

  email = '';
  password = '';
  errorMessage = signal('');

  async onLogin() {
    this.errorMessage.set('');
    try {
      await this.authService.login(this.email, this.password);
      await this.router.navigate(this.reportPoint ? ['/reports'] : ['/harta'], {
        queryParams: this.reportPoint ? { point: this.reportPoint } : undefined,
      });
    } catch (err: any) {
      this.errorMessage.set('Email sau parolă incorectă.');
    }
  }

  async onGoogleLogin() {
    this.errorMessage.set('');
    try {
      await this.authService.loginWithGoogle();
      await this.router.navigate(this.reportPoint ? ['/reports'] : ['/harta'], {
        queryParams: this.reportPoint ? { point: this.reportPoint } : undefined,
      });
    } catch (err: any) {
      this.errorMessage.set('Eroare la autentificarea cu Google.');
    }
  }
}
